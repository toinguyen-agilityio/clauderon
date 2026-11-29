# Organizations are the tenant boundary

The app served one team: anyone on the allowlist saw every Project, Flow, Run and the app's one GitHub token, and the Operator, named in the configuration, was the only one who managed Projects, the token and the allowlist. Several teams now want to use one deployment without seeing each other's work, and a team wants its own people, not whoever runs the app, to manage it.

**Decision:** an **Organization** is the tenant. Every piece of a team's work belongs to exactly one, and Roles inside it replace the Operator for that work.

- **What belongs to an Organization**: Projects (and through them Tickets), Flows and their history, Nodes, Batches and Runs (with Attempts, Outputs, logs, attachments and human requests), the GitHub token (ADR 0010, now one per Organization), Invitations and audit entries. `org_id` is on `project`, `node`, `flow`, `flow_version`, `batch`, `run`, `audit_entry` and is the key of `github_access`; `flow_version` carries its own because the history outlives its Flow and has no foreign key to it.
- **What does not**: sample Flows and Nodes belong to none (`org_id` null, checked by `is_sample = (org_id is null)`); every Organization can read, place, start and clone them, none can change or delete them. A Machine stays its Member's (ADR 0006), shared by all their Organizations and their Slots; Pairing and Machine audit entries stay app-level.
- **Isolation**: every web-facing query takes the Organization and never returns or changes another's rows: a read of another Organization's id finds nothing and a change is refused as not found. A save, import or restore never places a Node the Organization cannot read, and a Start refuses another Organization's Ticket, Project or Flow. The Gateway, which serves every Machine, keeps unscoped reads by id.
- **Roles**: `owner` may do everything, and only Owners change Roles, rename or delete the Organization; `admin` invites and removes Members (not Admins or Owners), enables and removes Projects and sets the GitHub token; `member` builds Flows and Nodes and starts, answers and cancels Runs. An Organization keeps at least one Owner. The rules are one table in `@clauderon/core` (`can(role, action)`).
- **The same repository** may be a Project in several Organizations, once in each; each reads GitHub with its own token.
- **Operators** stay an app-level role from the configuration with no Organization powers: inside an Organization they have only their Role there.
- **Existing data** moves into one Organization named Agility (`agility`). Allowlisted Members become its Members; Operators, who live in the configuration and cannot be read by SQL, join as Owners at their next request. A fresh database gets no Organization from the migrations.
- **URLs and sign-in** come next: `/o/<slug>/…` with a switcher and the last-used Organization at `/`; open Google sign-in with a default Organization for someone without an Invitation; Invitations by email, not sent by the app, valid only for that Google account, with no expiry, revocable; and managing an Organization (Roles, removing Members and leaving, both refused while that person has Active Runs there, renaming, deleting).

## Rollout

Web and Gateway restart separately, so the schema expands first and contracts later:

1. **Tenancy foundation**: migrations 0020 (tables, nullable `org_id`), 0021 (backfill into Agility), 0022 (token per Organization, repository unique per Organization, samples without an Organization) and 0023 (`flow_version.org_id`); queries scoped by Organization; the web app works in the Member's first Organization. Saving the GitHub token can fail while web instances of both versions run.
2. **Routes and switcher**: `/o/[slug]`, browser sockets and notices per Organization, `org_id` made `NOT NULL`.
3. **Open sign-in and Invitations**: the allowlist goes, its entries become Invitations.
4. **Managing an Organization**.

## Considered Options

- **Organizations as groups only**, sharing all data: little work, but no team could keep its work to itself, which is the point.
- **One deployment per team**: full isolation with no code change, but every team needs someone to run the app, its database and Gateway, and a Member of two teams needs two Machines and two Agents.
- **Row-level security in Postgres**: isolation enforced by the database, but the Gateway reads across Organizations by design and every connection would need the Organization set; the query modules already take every filter explicitly.
- **A Machine per Organization**: keeps each team's Runs on separate Slots, at the cost of pairing and running several Agents on one computer.
- **Editable samples per Organization** (a copy seeded into each): each team could tune them, but they would drift and the seed could no longer update them; cloning a sample gives the same freedom.
