import { createHash } from "node:crypto";
import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { generateAgentSigningKey, signAgentManifest } from "@clauderon/protocol";
import { describe, expect, it } from "vitest";
import { fixFor, runDoctor, type DoctorInput } from "../src/doctor";
import { checkGateway } from "../src/gateway-check";
import { mergePaths, parsePathOutput, printPathCommand, shellPath } from "../src/tool-path";
import { updateAgent } from "../src/update";
import { FakeSystem } from "./fakes";

describe("tool PATH from the Member's login shell (ADR 0007)", () => {
  it("asks zsh or bash for $PATH, and fish for its list joined", () => {
    expect(printPathCommand("/bin/zsh")).toEqual(["/bin/zsh", "-l", "-i", "-c", expect.stringContaining('"$PATH"')]);
    expect(printPathCommand("/opt/homebrew/bin/fish")[4]).toContain("(string join : $PATH)");
  });

  it("reads the PATH between the markers, ignoring what the shell prints around them", () => {
    expect(parsePathOutput("Welcome!\n__CLAUDERON_PATH_START__/a:/b__CLAUDERON_PATH_END__\nbye")).toBe("/a:/b");
    expect(parsePathOutput("no markers")).toBeNull();
    expect(parsePathOutput("__CLAUDERON_PATH_START____CLAUDERON_PATH_END__")).toBeNull();
  });

  it("merges PATHs, earlier first, without duplicates", () => {
    expect(mergePaths(["/home/ann/.local/bin", "/usr/bin"].join(delimiter), null, ["/usr/bin", "/bin", ""].join(delimiter))).toBe(
      ["/home/ann/.local/bin", "/usr/bin", "/bin"].join(delimiter),
    );
  });

  it.skipIf(process.platform === "win32")("gets a real login shell's PATH", async () => {
    expect(await shellPath("/bin/sh")).toMatch(/\/bin/);
  });
});

describe("doctor (ADR 0007)", () => {
  const loggedIn = { claude: true, claudeAccount: "ann@example.com", claudePlan: "pro", gh: true, ghAccount: "ann" };
  const input = (system: FakeSystem, over: Partial<DoctorInput> = {}): DoctorInput => ({
    system,
    platform: "darwin",
    home: "/Users/ann/.clauderon",
    logins: loggedIn,
    gateway: { state: "paired", webUrl: "https://app.test", skewMs: 1000 },
    serviceInstalled: true,
    version: "0.4.0+abc",
    now: () => new Date("2026-11-19T10:00:00Z"),
    freeDiskGb: async () => 50,
    ...over,
  });
  const withTools = () =>
    new FakeSystem().script(({ argv }) => {
      const line = argv.join(" ");
      if (line === "git --version") return { stdout: "git version 2.50.1\n" };
      if (line === "gh --version") return { stdout: "gh version 2.102.0\n" };
      if (line === "claude --version") return { stdout: "2.1.0 (Claude Code)\n" };
      if (line === "git config --global user.name") return { stdout: "Ann\n" };
      if (line === "git config --global user.email") return { stdout: "ann@example.com\n" };
      if (argv[0] === "bash" && argv[3] === "claude") return { stdout: "/Users/ann/.local/bin/claude\n" };
      return undefined;
    });

  it("passes a Machine that has everything, and shows where each tool is", async () => {
    const report = await runDoctor(input(withTools()));
    expect(report.checks.filter((c) => c.status !== "ok")).toEqual([]);
    expect(report.checks.find((c) => c.id === "tool.claude")?.detail).toBe("2.1.0 (Claude Code) · /Users/ann/.local/bin/claude");
    expect(report.checkedAt).toBe("2026-11-19T10:00:00.000Z");
    // bash itself is only listed on Windows (Git Bash) or when it is missing.
    expect(report.checks.some((c) => c.id === "tool.bash")).toBe(false);
  });

  it("fails a missing tool or login with this OS's fix; only warns for git identity, clock, service and disk", async () => {
    const system = withTools().script(({ argv }) => {
      const line = argv.join(" ");
      if (line === "gh --version") return { exitCode: 127 };
      if (line.startsWith("git config")) return { exitCode: 1 };
      return undefined;
    });
    const report = await runDoctor(
      input(system, {
        platform: "win32",
        logins: { ...loggedIn, claude: false, claudeAccount: null, claudePlan: null },
        gateway: { state: "paired", webUrl: null, skewMs: 600_000 },
        serviceInstalled: false,
        freeDiskGb: async () => 2,
      }),
    );
    const byId = Object.fromEntries(report.checks.map((c) => [c.id, c]));
    expect(byId["tool.gh"]).toMatchObject({ status: "fail", fix: "winget install --id GitHub.cli -e" });
    expect(byId["login.claude"]).toMatchObject({ status: "fail", fix: "claude auth login" });
    expect(byId["tool.bash"]).toMatchObject({ status: "ok", title: "Git Bash" });
    for (const id of ["git.identity", "gateway.clock", "service", "disk"]) expect(byId[id]?.status).toBe("warn");
  });

  it("fails the pairing when the Gateway refuses the token, is unreachable, or there is none", async () => {
    const unpaired = await runDoctor(input(withTools(), { gateway: { state: "unpaired" } }));
    expect(unpaired.checks.find((c) => c.id === "gateway.paired")).toMatchObject({ status: "fail" });
    const down = await runDoctor(input(withTools(), { gateway: { state: "unreachable", error: "ECONNREFUSED" } }));
    expect(down.checks.find((c) => c.id === "gateway.reachable")).toMatchObject({ status: "fail", detail: "ECONNREFUSED" });
    const none = await runDoctor(input(withTools(), { gateway: null }));
    expect(none.checks.find((c) => c.id === "gateway.paired")?.detail).toContain("not paired yet");
  });

  it("without bash, says so instead of reporting every tool missing for the wrong reason", async () => {
    const system = new FakeSystem().script(() => ({ exitCode: -1 }));
    const report = await runDoctor(input(system, { platform: "linux" }));
    expect(report.checks[0]).toMatchObject({ id: "tool.bash", status: "fail" });
  });

  it("gives install steps per OS", () => {
    expect(fixFor("tool.gh", "darwin")).toBe("brew install gh");
    expect(fixFor("tool.claude", "linux")).toContain("claude.ai/install.sh");
    expect(fixFor("tool.git", "win32")).toContain("Git.Git");
  });
});

const respond = (routes: Record<string, () => Response>) =>
  (async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    const route = routes[url];
    if (!route) throw new TypeError("fetch failed", { cause: new Error(`ECONNREFUSED ${url}`) });
    return route();
  }) as typeof fetch;

describe("Gateway token check (ADR 0007)", () => {
  it("reads paired, the web app and the clock skew; unpaired on 401; unreachable on a network error", async () => {
    const at = Date.parse("2026-11-19T10:00:00Z");
    const paired = respond({
      "https://gw.test/agent/check": () => Response.json({ paired: true, webUrl: "https://app.test" }, { headers: { date: new Date(at - 300_000).toUTCString() } }),
    });
    expect(await checkGateway("wss://gw.test", "tok", paired, () => at)).toEqual({ state: "paired", webUrl: "https://app.test", skewMs: 300_000 });
    const refused = respond({ "https://gw.test/agent/check": () => new Response(null, { status: 401 }) });
    expect(await checkGateway("wss://gw.test", "tok", refused)).toEqual({ state: "unpaired" });
    expect(await checkGateway("wss://gw.test", "tok", respond({}))).toEqual({ state: "unreachable", error: "ECONNREFUSED https://gw.test/agent/check" });
  });
});

describe("the Agent updating itself (ADR 0007, signed in ADR 0014)", () => {
  const bundle = "console.log('new');\n";
  const sha = createHash("sha256").update(bundle).digest("hex");
  const key = generateAgentSigningKey();
  const other = generateAgentSigningKey();
  // The bundle this Agent runs has build number 1000; the web app's is newer.
  const running = { current: "0.4.0+old", currentSeq: 1000, publicKey: key.publicKey as string | null };
  const signedNew = signAgentManifest(key.privateKey, { version: "0.4.0+new", seq: 2000, sha256: sha, size: 20 });
  const web = (manifest: object, body = bundle, base = "https://app.test") =>
    respond({
      [`${base}/agent/agent.json`]: () => Response.json(manifest),
      [`${base}/agent/agent.mjs`]: () => new Response(body),
    });
  const target = async () => {
    const dir = await mkdtemp(join(tmpdir(), "agent-update-"));
    const file = join(dir, "agent.mjs");
    await writeFile(file, "old");
    return file;
  };

  it("replaces its file with a newer bundle whose signature checks out", async () => {
    const file = await target();
    const result = await updateAgent({ ...running, webUrl: "https://app.test/", target: file, http: web(signedNew) });
    expect(result).toEqual({ updated: true, version: "0.4.0+new" });
    expect(await readFile(file, "utf8")).toBe(bundle);
  });

  it("keeps its file when up to date, when nothing is served, or when the download does not match", async () => {
    const file = await target();
    const opts = { ...running, current: "0.4.0+new", webUrl: "https://app.test", target: file };
    expect(await updateAgent({ ...opts, http: web(signedNew) })).toEqual({ updated: false, reason: "up to date" });
    expect((await updateAgent({ ...running, webUrl: "https://app.test", target: file, http: respond({}) })).updated).toBe(false);
    expect(await updateAgent({ ...running, webUrl: "https://app.test", target: file, http: web(signedNew, "tampered") })).toEqual({
      updated: false,
      reason: "the download does not match its SHA-256",
    });
    expect(await readFile(file, "utf8")).toBe("old");
  });

  it("refuses a bundle with a valid hash but no signature", async () => {
    const file = await target();
    const { signature: _signature, ...unsigned } = signedNew;
    expect(await updateAgent({ ...running, webUrl: "https://app.test", target: file, http: web(unsigned) })).toEqual({ updated: false, reason: "the update is not signed" });
    expect(await readFile(file, "utf8")).toBe("old");
  });

  it("refuses a bundle with a valid hash but a signature from another key", async () => {
    const file = await target();
    const forged = signAgentManifest(other.privateKey, { version: "0.4.0+new", seq: 2000, sha256: sha, size: 20 });
    expect(await updateAgent({ ...running, webUrl: "https://app.test", target: file, http: web(forged) })).toEqual({ updated: false, reason: "the update's signature is not valid" });
    expect(await readFile(file, "utf8")).toBe("old");
  });

  it("refuses a malicious bundle that reuses a genuine signature with its own hash", async () => {
    const file = await target();
    const evil = "console.log('evil');\n";
    const evilSha = createHash("sha256").update(evil).digest("hex");
    expect(await updateAgent({ ...running, webUrl: "https://app.test", target: file, http: web({ ...signedNew, sha256: evilSha }, evil) })).toEqual({
      updated: false,
      reason: "the update's signature is not valid",
    });
    expect(await readFile(file, "utf8")).toBe("old");
  });

  it("refuses a genuine older or same-age bundle: no downgrade", async () => {
    const file = await target();
    for (const seq of [1000, 999]) {
      const older = signAgentManifest(key.privateKey, { version: "0.3.0+genuine", seq, sha256: sha, size: 20 });
      expect(await updateAgent({ ...running, webUrl: "https://app.test", target: file, http: web(older) })).toEqual({ updated: false, reason: "the update is not newer than this Agent" });
    }
    expect(await readFile(file, "utf8")).toBe("old");
  });

  it("refuses every update when this Agent carries no signing key", async () => {
    const file = await target();
    expect(await updateAgent({ ...running, publicKey: null, webUrl: "https://app.test", target: file, http: web(signedNew) })).toEqual({
      updated: false,
      reason: "this Agent has no signing key to check an update with",
    });
  });

  it("takes an unsigned bundle only when it is a dev build (no key built in) and the web app is on localhost", async () => {
    const file = await target();
    const { signature: _signature, ...unsigned } = signedNew;
    const dev = { ...running, publicKey: null, target: file };
    expect(await updateAgent({ ...dev, webUrl: "http://localhost:3000", http: web(unsigned, bundle, "http://localhost:3000") })).toEqual({ updated: true, version: "0.4.0+new" });
    await writeFile(file, "old");
    // The same unsigned bundle from anywhere but localhost is refused, even by a dev build.
    for (const base of ["https://clauderon.localhost.evil.test", "https://app.test"]) {
      expect((await updateAgent({ ...dev, webUrl: base, http: web(unsigned, bundle, base) })).updated).toBe(false);
    }
    expect(await readFile(file, "utf8")).toBe("old");
  });

  it("never takes an unsigned bundle once it carries the team's key, not even from localhost", async () => {
    const file = await target();
    const { signature: _signature, ...unsigned } = signedNew;
    // webUrl comes from the Gateway at start, so a loopback address must not weaken a release Agent.
    for (const base of ["http://localhost:3000", "http://127.0.0.1:3000", "http://[::1]:3000"]) {
      expect(await updateAgent({ ...running, target: file, webUrl: base, http: web(unsigned, bundle, base) })).toEqual({ updated: false, reason: "the update is not signed" });
    }
    expect(await readFile(file, "utf8")).toBe("old");
  });

  it("does not take a bundle with a bad signature from localhost either", async () => {
    const file = await target();
    const forged = signAgentManifest(other.privateKey, { version: "0.4.0+new", seq: 2000, sha256: sha, size: 20 });
    for (const publicKey of [key.publicKey, null]) {
      expect((await updateAgent({ ...running, publicKey, target: file, webUrl: "http://127.0.0.1:3000", http: web(forged, bundle, "http://127.0.0.1:3000") })).updated).toBe(false);
    }
    expect(await readFile(file, "utf8")).toBe("old");
  });
});
