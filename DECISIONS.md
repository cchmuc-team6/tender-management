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

### D3: Meaning of the four tender request types

- **Decision:** The tool supports the four request types from the workshop, with these meanings:
  - **RfI (Request for Information):** non-binding market survey; who are the vendors and what can
    they do. Usually without prices; used to shortlist vendors.
  - **RfS (Request for Specification):** clarify and fix the requirements / specification of the
    service. We follow the workshop card ("Specification"), not the other common reading
    "Request for Solution".
  - **RfP (Request for Proposal):** formal proposal against defined requirements (solution,
    approach, team, references, price); evaluated on several criteria.
  - **RfQ (Request for Quotation):** price quote for a fully specified scope; price is the main
    criterion.
- **Decided by:** Assumption (based on the workshop cards in `docs/tender-building-blocks.md`);
  to be confirmed by the team.
- **Consequence:** Each type can get its own template, fields and evaluation criteria in the tool.
  Still open: whether the types run as a fixed sequence (e.g. RfI → RfS → RfP → RfQ) or are
  chosen per tender, and which evidence (approvals, supporting documents, certificates) each type
  requires.

## Technical

_None yet._
