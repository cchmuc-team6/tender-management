# Data model

SQLite schema for the tender portal (see `DECISIONS.md`, D3 to D6 and T2).
Interactive diagram in the style of the Power BI model view: open `docs/data-model.html` in a browser
(drag tables, hover to highlight relationships).

## Concept

- **One RFx record per tender ID** (e.g. `RFX-2026-001`). It holds all fields of all phases.
- **Phases RFI, RFS, RFP and RFQ** are not separate tables. `FieldConfig` decides which RFx fields
  the portal form shows and requires in which phase, like form rules in Dynamics / Power Pages.
- **Claude fills the RFx** (and its requirements with acceptance criteria) from the project description.
- **Vendors** get access through an invitation link and answer the RFx with a `VendorResponse` and documents.
- **Claude assesses every vendor response** against each requirement and its acceptance criterion
  (`AIAssessment`). This gives the Tender Owner a comparable matrix: requirements as rows, vendors as columns.

## Diagram

```mermaid
erDiagram
    Organization ||--o{ User : employs
    Organization ||--o{ Invitation : "invited firm"
    Organization ||--o{ VendorResponse : "offers as vendor"
    User ||--o{ Invitation : invites
    User ||--o{ RFxMember : "member of"
    User ||--o{ VendorResponse : "submits / approves"
    Role ||--o{ RFxMember : grants
    Role ||--o{ Invitation : grants
    RFx ||--o{ RFxMember : has
    RFx ||--o{ Invitation : "invites to"
    RFx ||--o{ Requirement : contains
    RFx ||--o{ VendorResponse : receives
    VendorResponse ||--o{ VendorDocument : uploads
    VendorResponse ||--o{ AIAssessment : "assessed by"
    Requirement ||--o{ AIAssessment : "checked in"
    VendorDocument ||--o{ AIAssessment : "cited in"

    Organization {
        int org_id PK
        text name
        text org_type "CLIENT | VENDOR | CONSULTANCY"
        datetime created_at
    }
    User {
        int user_id PK
        int org_id FK
        text name
        text email
        text password_hash "salted scrypt"
        bool is_active
        int created_by_user_id FK "self-reference"
        datetime last_login_at
        int failed_login_count
        datetime locked_until
    }
    Role {
        int role_id PK
        text name "CLIENT | TENDER_OWNER | VENDOR"
        text description
    }
    RFxMember {
        int member_id PK
        text rfx_id FK
        int user_id FK
        int role_id FK
        datetime added_at
    }
    Invitation {
        int invitation_id PK
        text rfx_id FK
        int org_id FK
        int role_id FK
        int invited_by_user_id FK
        text email
        text token_hash "one-time token, hashed"
        datetime expires_at
        text status "OPEN | ACCEPTED | EXPIRED | REVOKED"
        datetime accepted_at
    }
    FieldConfig {
        int field_config_id PK
        text field_name
        text label
        text field_group "GENERAL | RFI | RFS | RFP | RFQ"
        text visible_in_phases
        text required_in_phases
        int sort_order
    }
    RFx {
        text rfx_id PK "e.g. RFX-2026-001"
        text title
        text status
        text current_phase "RFI | RFS | RFP | RFQ"
        text project_description
        datetime ai_filled_at
        datetime created_at
        text scope_summary "RFI"
        text market_questions "RFI"
        date rfi_deadline "RFI"
        text technical_specification "RFS"
        text required_evidence "RFS"
        date rfs_deadline "RFS"
        text evaluation_method "RFP"
        text contract_term "RFP"
        date delivery_date "RFP"
        date rfp_deadline "RFP"
        decimal quantity "RFQ"
        text pricing_model "RFQ"
        decimal budget "RFQ"
        text currency "RFQ"
        text payment_terms "RFQ"
        date rfq_deadline "RFQ"
    }
    Requirement {
        int requirement_id PK
        text rfx_id FK
        text phase "RFI | RFS | RFP | RFQ"
        text category
        text text
        text acceptance_criterion
        text priority "MUST | SHOULD"
        decimal weight
        text source "AI | MANUAL"
    }
    VendorResponse {
        int response_id PK
        text rfx_id FK
        int vendor_org_id FK
        int submitted_by_user_id FK
        text phase
        text status "DRAFT | SUBMITTED | EVALUATED"
        datetime submitted_at
        text offer_summary
        decimal total_price
        text delivery_time
        decimal ai_total_score
        datetime ai_evaluated_at
        int approved_by_user_id FK
    }
    VendorDocument {
        int document_id PK
        int response_id FK
        text doc_type "OFFER | CERTIFICATE | APPROVAL | SUPPORTING_DOC"
        text file_name
        text file_path
        text extracted_text
        datetime uploaded_at
    }
    AIAssessment {
        int assessment_id PK
        int response_id FK
        int requirement_id FK
        int document_id FK
        text result "MET | PARTIAL | NOT_MET | UNCLEAR"
        decimal score
        text rationale
        text evidence_quote
        text ai_model
        datetime created_at
    }
```

## Notes

- **RFx fields per phase** are a first draft. The UI mockups are the reference; field names are aligned
  with them once they are available.
- **Roles are per RFx** (`RFxMember`): one user can be Tender Owner in one tender and Client in another.
- **Passwords and invitation tokens** are stored only as salted hashes (`scrypt` from `node:crypto`).
- **Not in scope for the demo:** password reset and an audit log. Both are listed as next steps.
