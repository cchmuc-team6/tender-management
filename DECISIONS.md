# Decisions

Each entry: what was decided, who decided it (team, organizer rule or assumption), and its consequence.

## Domain

### D1: Workshop building blocks are the starting scope

- **Decision:** The card sorting from the workshop (`docs/tender-building-blocks.md`) is the first
  context for *what* we build.
- **Decided by:** Team.
- **Consequence:** Scope questions start from these stakeholders, roles and artifacts; the open
  points listed there still need answers.

### D2: Pitch sentence

- **Decision:** "Simple, fast tender management for all players."
- **Decided by:** Team.
- **Consequence:** Tagline at the top of `README.md`; opens the demo.

### D3: One RFx record across all phases, portal like Power Pages

- **Decision:** One `RFx` record per tender ID holds all fields of all phases. RFI, RFS, RFP and RFQ
  are phases, not separate records; `FieldConfig` controls which fields the portal form shows per phase.
  The UI follows the portal concept of Power Pages, built as our own web app.
- **Decided by:** Team.
- **Consequence:** Simple schema and one AI call fills one object. Lists (requirements, vendor
  responses, documents, assessments) stay in child tables. See `docs/data-model.md`.

### D4: Claude fills the RFx and quality-checks every vendor response

- **Decision:** Claude fills the RFx, including requirements and acceptance criteria, from the project
  description. After a vendor submits, Claude assesses the response against each requirement and its
  acceptance criterion, with result, rationale and a quote from the vendor document.
- **Decided by:** Team.
- **Consequence:** `AIAssessment` per response and requirement; the Tender Owner sees vendors side by side.

### D5: Users, roles per RFx and organizations

- **Decision:** `User` belongs to an `Organization`; roles (Client, Tender Owner, Vendor) are assigned
  per RFx via `RFxMember`. Vendor responses belong to the vendor organization.
- **Decided by:** Team.
- **Consequence:** One person can hold different roles in different tenders; a vendor firm can have several users.

### D6: Vendor access by invitation link

- **Decision:** The Tender Owner invites a vendor to an RFx. The invitation link carries a one-time
  token; the vendor sets their own password. Passwords and tokens are stored only as salted hashes.
- **Decided by:** Team.
- **Consequence:** `Invitation` table; nobody but the vendor knows the password. For the demo the link
  is shown on screen instead of sending an email. Password reset and audit log are next steps.

### A1: Tender Owner approves the AI assessment (assumption)

- **Decision:** The AI assessment is a recommendation; the Tender Owner confirms it (`approved_by_user_id`).
- **Decided by:** Assumption, still to be confirmed by the team.
- **Consequence:** Human in the loop for tender decisions; traceable who approved what.

## Technical

### T1: Stack

- **Decision:** Next.js with TypeScript (App Router, Node 22); official `@anthropic-ai/sdk`,
  server-side only; SQLite via built-in `node:sqlite` in `data/app.db`; Fly.io behind Basic Auth.
- **Decided by:** Team (agreed verbally).
- **Consequence:** No extra database package or server; data is reset on Fly restarts and
  re-seeded, which is enough for the demo. Details in `CLAUDE.md`, section "Stack".

### T2: Data model

- **Decision:** SQLite schema as in `docs/data-model.md` (11 tables). Password and token hashes use
  `scrypt` from `node:crypto`.
- **Decided by:** Team.
- **Consequence:** `src/lib/db.ts` implements this schema; no extra package for hashing.
