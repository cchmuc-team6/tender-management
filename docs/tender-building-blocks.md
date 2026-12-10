# Tender process: building blocks

Overview of the building blocks from the workshop (card sorting), grouped into stakeholders, roles
and artifacts.

```mermaid
flowchart TB
    BF["Consulting firm XY"]:::sh
    TO["Tender Owner<br/>(role)"]:::sh
    PB["Project description"]:::af
    AG["Client (AG)"]:::sh
    CA["Company ABC"]:::sh

    TO <--> PB <--> AG

    TP["Tender Portal<br/>Role · Workflow"]:::r

    BF <--> TP
    TO <--> TP
    AG <--> TP
    CA <--> TP

    subgraph ART["Tender artifacts"]
        direction TB
        AI["Tender AI"]:::af
        RFI["RfI · Information"]:::af
        RFP["RfP · Proposal"]:::af
        RFS["RfS · Specification"]:::af
        RFQ["RfQ · Quotation"]:::af
    end

    subgraph VEN["Vendors"]
        direction LR
        VA["Vendor A"]:::sh
        VB["Vendor B?"]:::sh
        VC["Vendor C"]:::sh
    end

    subgraph NACH["Evidence"]
        direction TB
        ZUL["Approvals"]:::af
        SUP["Supporting documents"]:::af
        ZER["Certificates"]:::af
    end

    TP <--> ART
    TP <--> VEN
    VEN --- NACH

    FOE["Funding ? (open)"]:::offen

    classDef sh fill:#e9e4f7,stroke:#6b4fbb,color:#2b1d5c
    classDef af fill:#d9f1ec,stroke:#1f8a70,color:#0b3d31
    classDef r fill:#fbe3d9,stroke:#c4552b,color:#5c2410
    classDef offen fill:#eeeeee,stroke:#888888,stroke-dasharray: 4 4,color:#333333
```

## Legend

| Code | Meaning | Colour in diagram |
|------|---------|-------------------|
| SH | Stakeholder | Purple |
| AF | Artifact | Teal |
| R | Role | Orange |

AG (Auftraggeber) is the client who commissions the project.

## Open points

- Funding: assignment unclear (card without a code)
- Vendor B: marked with a question mark on the card
- Project description: not yet connected to the Tender Portal
- Tender Owner and AG: possibly mark as role (R) instead of stakeholder
