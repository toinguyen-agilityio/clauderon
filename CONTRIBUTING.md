# Contributing

Thanks for helping. Read [CONTEXT.md](CONTEXT.md) first and use its terms exactly in code, UI, tests and commit messages (`Member`, not *user*; `Node`, not *step*). Setup and commands are in the [README](README.md#quick-start); how the repo is built is in [CLAUDE.md](CLAUDE.md).

## Workflow

1. Pick or file an issue. Issues use the labels in [docs/agents/triage-labels.md](docs/agents/triage-labels.md); milestone work follows the [specs](docs/specs/README.md).
2. Branch from `staging` (the default branch). One focused change per pull request.
3. Open the pull request **into `staging`**.
4. Before opening it, run `pnpm lint`, `pnpm typecheck` and `pnpm test`.

## Branches

`<type>/<issue>-<short-kebab-summary>`, for example `fix/85-markdown-node-text`. Use the same types as commits. Leave out the issue number only when there is no ticket.

| Branch | Purpose |
| --- | --- |
| `staging` | Default branch. All feature and fix pull requests merge here. Never deleted. |
| `release/v<version>` | Cut from `staging` to ship, for example `release/v0.2.0`. Merged into `main`, then deleted. |
| `main` | What has been released. Every merge into `main` is a release and gets a version tag. |

## Commits

[Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/): `type(scope): subject`.

- Types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`, `revert`.
- Scope is optional: the package or app (`web`, `gateway`, `host-agent`, `db`, `core`, `protocol`, `testing`, `deploy`) or a feature area that spans packages (`flows`, `runs`, `machines`). Write `host-agent`, not `agent`.
- Subject: imperative, lower case, no full stop, about 72 characters at most.
- Breaking change: `!` after the type or scope (`feat(db)!: …`) and a `BREAKING CHANGE:` footer.
- The body says why, when it is not obvious. Every commit stays in history (merge commits), so each one must follow this.

## Pull requests

The title is a Conventional Commit line. The body follows [the template](.github/pull_request_template.md):

- **Why**: the main reason for the change, 10 to 30 words.
- **Change**: what changed.
- **Notes**: optional; trade-offs, follow-ups.
- **Test plan**: how you checked it.
- `Closes #N` when the pull request meets the ticket's Acceptance Criteria, `Refs #N` when only part of it does ([after a merge](docs/agents/ticket-status-after-merge.md)).

## Versions

[Semantic Versioning 2.0.0](https://semver.org/): `vMAJOR.MINOR.PATCH`, tagged on `main` (for example `v0.2.1`).

- **While the version is `0.y.z`** (MVP, before the first stable release `v1.0.0`): a breaking change or a new feature bumps MINOR, anything else bumps PATCH. Going to `v1.0.0` is a decision the team makes, never automatic.
- **From `v1.0.0`:** a breaking change bumps MAJOR, a new feature bumps MINOR, fixes and everything else bump PATCH.
- The bump comes from the Conventional Commits merged since the last tag: `!` or a `BREAKING CHANGE:` footer is breaking, `feat` is a feature, the rest (`fix`, `perf`, `docs`, `refactor`, `test`, `build`, `ci`, `chore`) is PATCH. Take the highest one.
- The first release is `v0.1.0`. Every merge into `main` is a release, so a release with only docs or chores is still a PATCH.

## Releases

1. Work out the next version (see Versions) and cut `release/v<version>` from `staging`.
2. Sign the Agent on that branch: run the workflow *Sign the Agent* (Actions, or `gh workflow run agent-sign.yml --ref release/v<version>`), have a reviewer of the `agent-signing` environment approve it, and pull the commit it adds. The pull request into `main` fails its *Signed Agent* check without it (ADR 0014).
3. Refresh the repo graph on that branch (see [.claude/rules/release.md](.claude/rules/release.md)): `graphify update .`, then commit `graphify-out/graph.json` and `GRAPH_REPORT.md` as `chore(graph): refresh repo graph` if they changed.
4. Open a pull request from the release branch into `main`, titled `chore(release): v<version>`, and merge it. The branch is deleted by the merge; `staging` is not.
5. Tag the merge commit on `main` and publish the release: `gh release create v<version> --target <merge commit sha> --title v<version> --generate-notes --notes "<summary>"`. This creates the tag and the GitHub Release (see Release notes).
6. Update the plain-language landing page (the Artifact linked at the top of the README; source [docs/landing-page.html](docs/landing-page.html)): add the release to "What's new" in everyday words (English and Vietnamese), update the feature statuses and the "Next" block, and republish it to the same Artifact URL. Details in [.claude/rules/release.md](.claude/rules/release.md). The release is not finished until this is done.
7. Merge `main` back into `staging` (`chore: sync main into staging`) so the next release does not diverge.

## Release notes

The notes of a GitHub Release have three parts:

1. **Summary** (written by hand, passed with `--notes`): two or three lines on what this release brings and why it matters to a Member. Say so when it is only fixes or docs.
2. **Breaking changes** (only if there are any, part of the summary): each commit marked `!` or with a `BREAKING CHANGE:` footer, and what a Member must do about it (for example run the installer again).
3. **What's Changed** (generated by `--generate-notes`): the merged pull requests since the last tag, grouped by label as set in [.github/release.yml](.github/release.yml): `enhancement` is Features and improvements, `bug` is Fixes, `documentation` is Documentation, anything else is Other changes. A pull request with no label lands in Other changes, so label every pull request.

## Repo graph for Claude

`graphify-out/graph.json` and `GRAPH_REPORT.md` are a committed map of the code that Claude reads instead of many files. Do not edit them by hand and do not commit them in feature pull requests; they are refreshed only on release branches. To build one locally: `pip install graphifyy` (or `uv tool install graphifyy`), then `graphify update .`.

## Configuration and secrets

Document new configuration in [.env.example](.env.example). Never commit secrets or `.env` files. Keep [packages/protocol](packages/protocol) and the database schema backward compatible: web and Gateway restart separately.
