# The Agent bundle is signed on CI with a key the web server never has

Extends the **Updates** part of [ADR 0007](0007-the-agent-ships-as-one-bundle-with-its-own-node.md). Found in the spike #262 (risk R2); the research is spike #271, the work is #281.

Every Machine's Agent updates itself from the web app: it reads `/agent/agent.json` (version and SHA-256), downloads `/agent/agent.mjs`, checks the hash and replaces its own file. The manifest and the bundle come from the same server, so the hash only proves that the download matches the manifest. Whoever controls what that server serves (the Render account, a push to `main`, a bad dependency in the build) could serve their own code with a matching hash, and every Agent would install and run it under its Member's Claude, `gh` and git logins, with no Run started and nothing in the Run history. The check was also "version differs", so an older bundle with a known bug was accepted too.

- **A signature, not just a hash.** Each release's bundle is signed with an ed25519 key. The signed text is the domain `clauderon-agent-bundle-v1`, the version, the build number `seq`, the bundle's SHA-256 and its size (`agentSignedText` in `packages/protocol`). `agent.json` carries `seq` and the base64 `signature`.
- **The key is not on the web server.** The private key is the secret `AGENT_SIGNING_KEY` of the GitHub environment `agent-signing`, which asks a reviewer before a job starts. The public key is committed as `apps/host-agent/signing/agent-signing.pub` and built into every release bundle (`__AGENT_PUBLIC_KEY__`, only when `AGENT_REQUIRE_PUBLIC_KEY=1`, as CI does) and into the install scripts.
- **Signed on CI, served as a file.** The workflow *Sign the Agent* (`.github/workflows/agent-sign.yml`) is run by hand on a `release/*` branch, in two jobs so that the key never meets code from the dependency tree. *build* has no secret and read-only access: it installs dependencies, builds the Agent with the public key built in and uploads `dist/`. *sign* runs in the `agent-signing` environment and installs and runs nothing but `apps/host-agent/scripts/sign.mjs`, which uses only Node's own modules; the key is in the environment of the step that signs, the token that pushes in the environment of the step that pushes. It signs, checks what it wrote and commits `apps/host-agent/signed/{agent.mjs,agent.json}` to the branch. The third-party action *build* uses is pinned to a commit. `release-signing.mjs` repeats the few lines that make the signed text, since it cannot import `packages/protocol`; a test checks that what it signs verifies with protocol and the other way round. The web image no longer builds the Agent: it copies `signed/` in with the repository and serves it (`signed/` first, then a local `dist/`). `.gitattributes` keeps `signed/` byte for byte, since its hash and signature cover the bytes. The workflow *Signed Agent* checks, on every pull request into `main`, that `signed/` exists, matches its manifest, carries the committed key and is signed by it.
- **The Agent checks before it downloads.** `updateAgent` verifies the manifest's signature against the key it was built with, then that `seq` is greater than its own (no downgrade), then downloads and checks the SHA-256, and replaces itself only if all three hold. An unsigned manifest, a signature by another key, a genuine signature reused with other code and a genuine older bundle are all refused with a reason in the Agent's log. An Agent built without a key (a dev build) refuses every signed update.
- **The installers check the same signature**, with the Agent's own Node, before they put the bundle in place (`AGENT_VERIFY_JS` in `apps/web/src/server/agent-install.ts`, run by `install.sh` and `install.ps1`). They print the fingerprint of the key that signed it. Without a signature, or with one that does not verify, nothing is installed. A Member who has the fingerprint from the release notes can set `CLAUDERON_AGENT_KEY_FINGERPRINT` before the command: the installer then takes only a bundle signed by that key, and never an unsigned one. That is the one check a compromised web server cannot answer for itself, because the script and its key come from that server.
- **Development.** A bundle built locally (`pnpm --filter @clauderon/host-agent build`) has no signature and carries no key. Such a dev build takes an unsigned bundle, and only from a web app on `localhost`, `127.0.0.1` or `::1` (`isLocalWebUrl`). An Agent that carries the team's key never does, whatever address it has: the address comes from the Gateway, so a loopback one must not weaken a release Agent. The installers accept an unsigned bundle only from such an address, and never when a fingerprint is pinned. A bad signature is refused everywhere, and a production web app can never fall back to unsigned.
- **`seq` is the build's time in seconds** (`AGENT_BUILD_SEQ` overrides it), so it only grows. A bundle's version is still `<AGENT_VERSION>+<hash>`, now of code that includes `seq`, so the same source built twice has two versions.

## First setup (once)

1. `pnpm --filter @clauderon/host-agent keygen <a file outside the repository>` writes the private key (mode 600; it refuses a path inside the repository) and `signing/agent-signing.pub`. Commit the public key.
2. In the repository's Settings > Environments, create `agent-signing`, add the Owners who approve a release as required reviewers, restrict it to `release/*` branches, and add the private key's text as the secret `AGENT_SIGNING_KEY`. Delete the file, or keep it offline.
3. Write the key's fingerprint (`pnpm --filter @clauderon/host-agent sign --verify` prints it) in the release notes of the first signed release.

## Releasing

After cutting `release/v<version>`: run *Sign the Agent* on it, approve the job, pull the commit it adds (`chore(host-agent): sign the Agent bundle`), then open the release pull request. It is signed from the branch as it is then; a commit added afterwards is not in the signed bundle (the web and Gateway code still deploys from `main`, the Agent changes only on the next signing).

## Rotating the key

Agents trust only the key they were built with, and a release that changes it must still be accepted by the Agents that have the old one. So the release that carries the new key is signed with the old key:

1. `keygen <new file> --rotate` moves the current public key to `signing/agent-signing.previous.pub` and writes the new `agent-signing.pub`. Commit both.
2. Cut a release and run *Sign the Agent* with `AGENT_SIGNING_KEY` still the **old** private key. `sign` accepts the previous key's pair and checks that the bundle carries the **new** public key; the installers and the check workflow accept either key while the previous file exists.
3. Keep that release served until every Machine has updated (the Machines page shows each Agent's version). An Agent that was offline across the whole window trusts only the old key and cannot take a bundle signed by the new one: its Member runs the install command again.
4. Replace the secret with the new private key. In the next release delete `agent-signing.previous.pub` and sign with the new key.

If the private key leaks, do this at once and treat bundles signed since the leak as untrusted. If it leaks and the repository is also compromised, the old key cannot be told apart from the attacker's: every Machine must run the install command again.

## Considered Options

- **Sign on Render, in the image build**: the key would be on the server this exists to distrust.
- **Fetch the signed bundle from a GitHub Release at image build**: no binary in the repository, but the build needs a token and the tag, and Render's Blueprint has no way to pass it. Committing `signed/` costs about 1 MB of history per release.
- **minisign, cosign or Sigstore keyless**: more tooling for the Agent to carry or reach; ed25519 over four lines is in `node:crypto`, which the Agent already has.
- **Reproducible builds and provenance attestations**: they prove what the bundle was built from, not who may ship it. Out of scope here; they can follow.
- **Trust on the first install only (pin a hash)**: Agents would never take an update.

## Consequences

- Taking over the web server, or the Render account, no longer lets anyone push code to Machines through the update path. They can still stop updates, or serve an old signed bundle to an Agent on an older build, which the build number refuses for any Agent already on a newer one.
- The signature says the team's CI built the bundle from a release branch, not that every dependency in it is clean: that is the lockfile and review's job.
- It does not protect against an attacker who can also run the signing job (a push to a release branch plus the reviewer's approval) or who steals the key. Protect `main` and the release branches, and give the environment few approvers.
- A first install trusts the install script, which comes from the same web server as the bundle: a fully compromised web server could serve a script with its own key. Installers still catch a bundle changed on its own (a CDN, a cache), print the key's fingerprint, and with `CLAUDERON_AGENT_KEY_FINGERPRINT` set from the release notes they refuse any other key. Without the pin, a compromised server can still hand a new Member its own key. Agents that are already installed are protected completely.
- **Transition**: Agents before this release check only the hash. The first signed release reaches them the old way; from the next one on they check signatures. Until then a compromised web server could still reach them.
- Every release needs one more step and one approval, and moves the Agent's build off Render. The self-hosted Compose stack follows the same path: it serves whatever `signed/` its repository holds.
- Moving the Agent build to CI means a release no longer deploys an Agent unless its branch was signed: a web release without a signed bundle serves no Agent, and Agents keep the version they have.
