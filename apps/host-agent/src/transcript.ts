import { join } from "node:path";
import { mask, readTranscript, transcriptKeys } from "@clauderon/core";
import type { Payload } from "@clauderon/protocol";
import { errorText, type AgentLink, type Log } from "./link";
import type { System } from "./system";

export type TranscriptReaderOptions = {
  log: Log;
  knownSecrets: readonly string[];
  /** Claude Code's own directory: `$CLAUDE_CONFIG_DIR`, or `~/.claude`. */
  claudeDir: string;
};

const SESSION_ID = /^[A-Za-z0-9-]{1,128}$/;

/**
 * Where Claude Code keeps a session: `<claudeDir>/projects/<folder>/<id>.jsonl`, the folder named
 * after the directory it ran in. That directory, a Run's worktree, may be gone, so every folder is tried.
 */
export async function findSessionFile(system: System, claudeDir: string, sessionId: string): Promise<string | null> {
  if (!SESSION_ID.test(sessionId)) return null;
  const projects = join(claudeDir, "projects");
  for (const folder of await system.list(projects)) {
    const path = join(projects, folder, `${sessionId}.jsonl`);
    if (await system.exists(path)) return path;
  }
  return null;
}

/** `session.read` (ADR 0016): reads a Node's Claude session, masks it and answers once. Nothing is kept. */
export function registerTranscriptHandlers(link: AgentLink, system: System, options: TranscriptReaderOptions): void {
  link.on("session.read", (payload) => void answer(link, system, options, payload));
}

export async function answer(link: AgentLink, system: System, options: TranscriptReaderOptions, request: Payload<"session.read">): Promise<void> {
  const hide = (text: string) => mask(text, options.knownSecrets);
  try {
    const path = await findSessionFile(system, options.claudeDir, request.sessionId);
    const text = path ? await system.readFile(path) : null;
    if (text === null) {
      link.send("session.transcript", { requestId: request.requestId, found: false, messages: [], truncated: false, inherited: 0 });
      return;
    }
    const sourcePath = request.sourceSessionId ? await findSessionFile(system, options.claudeDir, request.sourceSessionId) : null;
    const sourceText = sourcePath ? await system.readFile(sourcePath) : null;
    const transcript = readTranscript(text, hide, sourceText ? transcriptKeys(sourceText) : undefined);
    link.send("session.transcript", { requestId: request.requestId, found: true, ...transcript });
  } catch (failure) {
    const error = hide(errorText(failure));
    options.log(`session ${request.requestId}: ${error}`);
    link.send("session.transcript", { requestId: request.requestId, found: false, messages: [], truncated: false, inherited: 0, error });
  }
}
