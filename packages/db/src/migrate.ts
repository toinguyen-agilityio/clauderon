import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { migrate as runMigrations } from "drizzle-orm/node-postgres/migrator";
import type { Db } from "./client";

// Kept out of the package entry so the web bundle never resolves the
// migrations folder; the migrate script and the test database use it.
const MIGRATIONS = join(dirname(fileURLToPath(import.meta.url)), "..", "drizzle");

export async function migrate(db: Db): Promise<void> {
  await runMigrations(db, { migrationsFolder: MIGRATIONS });
}

/** Tests only: applies the migrations up to and including `lastTag`, from a copy whose journal stops there. */
export async function migrateUpTo(db: Db, lastTag: string): Promise<void> {
  const folder = mkdtempSync(join(tmpdir(), "clauderon-migrations-"));
  try {
    cpSync(MIGRATIONS, folder, { recursive: true });
    const journalPath = join(folder, "meta", "_journal.json");
    const journal = JSON.parse(readFileSync(journalPath, "utf8")) as { entries: { tag: string }[] };
    const last = journal.entries.findIndex((e) => e.tag === lastTag);
    if (last < 0) throw new Error(`No migration tagged ${lastTag}`);
    journal.entries = journal.entries.slice(0, last + 1);
    writeFileSync(journalPath, JSON.stringify(journal));
    await runMigrations(db, { migrationsFolder: folder });
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}
