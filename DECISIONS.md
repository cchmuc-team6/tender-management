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

### D4: Demo scenario is a solar power plant (PV) procurement

- **Decision:** The demo uses the procurement of a ground-mounted solar power plant as its example
  tender. The client (AG) is the project developer / plant owner buying the plant and its
  services; the state support auction (EEG tender by the Bundesnetzagentur) is out of scope.
- **Why:** A PV plant has several parallel work packages (EPC, modules, inverters, mounting
  structure / trackers, grid connection, battery storage, O&M), clear comparable numbers
  (price per Wp, yield forecast P50/P90, performance ratio, degradation, warranties) and well
  defined evidence (e.g. IEC 61215 / IEC 61730 for modules, IEC 62446 for commissioning, unit
  and plant certificates under VDE-AR-N 4110 / 4120 for grid connection). This fits the
  "Evidence" box of the workshop building blocks and lets the demo show all four request types:
  - **RfI:** which EPC contractors or module makers have capacity and references.
  - **RfS:** the specification (size in MWp/MWac, layout, component classes, grid connection,
    required performance ratio).
  - **RfP:** full EPC or O&M proposals with concept, schedule, guarantees and price.
  - **RfQ:** price quotes for fully specified components (e.g. modules in EUR/Wp).
- **Decided by:** Team.
- **Consequence:** Demo data, templates and Claude prompts are written for this scenario first
  (e.g. "20 MWp ground-mounted PV in Bavaria, 20 kV grid connection"). Claude features to show:
  draft an RfS from a short project description, compare incoming offers, and check required
  certificates for gaps. Demo data is fictional; no real company data. Other domains are
  possible later but not built for the demo.

## Technical

_None yet._
