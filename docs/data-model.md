# Data model

SQLite schema for the tender portal, version 6.1 (16 tables). Decisions: `DECISIONS.md`, D5 to D12, A1, A2 and T5.
Interactive diagram in the style of the Power BI model view: open `docs/data-model.html` in a browser
(drag tables, hover to highlight relationships).

## Concept

- **One RFx record per tender ID** (e.g. `RFX-2026-001`) holds all fields of all stages. The Tender Owner
  opens it from a view (list of tenders and vendors) and sees the form and the documents.
- **Stages** RFI, RFS, RFP and RFQ are configured per tender in `RFxStage`; `FieldConfig` decides which
  fields the form shows and requires per stage.
- **General fields are columns; domain fields** of the demo scenario (solar park) live in `spec_json`.
- **Questions per stage** (`StageQuestion`) are answered by each vendor (`Answer`). Claude drafts the
  questions from the project description and checks every answer against its acceptance criterion.
- **Three roles** on the user: Tender Owner, Client, Vendor. Access follows from the organization.

## Diagram

```mermaid
erDiagram
    Organization ||--o{ User : "employs"
    Organization ||--o{ RFx : "is client of"
    Organization ||--o{ VendorParticipation : "takes part"
    Organization ||--o{ VendorResponse : "submits"
    Organization ||--o{ VendorDocument : "owns"
    User ||--o{ PasswordSetup : "sets password"
    User ||--o{ RFx : "owns"
    User ||--o{ ParticipationConsent : "confirms"
    RFx ||--o{ VendorParticipation : "rfx_id"
    VendorParticipation ||--o{ ParticipationConsent : "participation_id"
    RFx ||--o{ RFxStage : "rfx_id"
    RFx ||--o{ EvaluationCriterion : "rfx_id"
    RFx ||--o{ StageQuestion : "rfx_id"
    RFx ||--o{ VendorResponse : "rfx_id"
    RFxStage ||--o{ EvaluationCriterion : "stage_id"
    RFxStage ||--o{ StageQuestion : "stage_id"
    RFxStage ||--o{ VendorResponse : "stage_id"
    EvaluationCriterion ||--o{ StageQuestion : "criterion_id"
    EvaluationCriterion ||--o{ CriterionScore : "criterion_id"
    VendorResponse ||--o{ Answer : "response_id"
    StageQuestion ||--o{ Answer : "question_id"
    VendorDocument ||--o{ Answer : "document_id"
    VendorResponse ||--o{ ResponseAttachment : "response_id"
    VendorDocument ||--o{ ResponseAttachment : "document_id"
    VendorResponse ||--o{ CriterionScore : "response_id"
    Answer ||--o{ AIAssessment : "answer_id"
    Organization {
        int org_id PK
        text name
        enum org_type "CLIENT | VENDOR | CONSULTANCY"
        int created_by_user_id FK
        datetime created_at
    }
    User {
        int user_id PK
        int org_id FK
        enum role "TENDER_OWNER | CLIENT | VENDOR"
        text name
        text email
        text password_hash
        bool is_active
        int created_by_user_id FK
        datetime last_login_at
        int failed_login_count
        datetime locked_until
    }
    PasswordSetup {
        int setup_id PK
        int user_id FK
        text token_hash
        datetime expires_at
        datetime used_at
    }
    VendorParticipation {
        int participation_id PK
        text rfx_id FK
        int vendor_org_id FK
        enum status "INVITED | CONFIRMED | DECLINED"
        int responded_by_user_id FK
        datetime responded_at
    }
    ParticipationConsent {
        int consent_id PK
        int participation_id FK
        int user_id FK
        enum consent_type "NDA | NO_CONFLICT_OF_INTEREST"
        text document_version
        datetime accepted_at
    }
    FieldConfig {
        int field_config_id PK
        text field_name
        text label
        text field_group
        enum storage "COLUMN | JSON"
        enum field_type "TEXT | NUMBER | DATE | BOOL | CHOICE"
        text unit
        text options
        text visible_in_stages
        text required_in_stages
        int sort_order
    }
    RFx {
        text rfx_id PK
        text title
        int client_org_id FK
        int owner_user_id FK
        enum status
        int current_stage_id FK
        text project_description
        text location
        enum work_package "EPC | MODULES | INVERTERS | MOUNTING | GRID | STORAGE | O_AND_M"
        text currency
        text language
        datetime ai_filled_at
        datetime created_at
        text scope_summary
        text min_references
        int shortlist_size
        text technical_specification
        enum contract_type "EPC_LUMP_SUM | O_AND_M | FRAMEWORK"
        text contract_term
        date planned_start
        date commissioning_date
        text required_guarantees
        int min_warranty_years
        text penalty_rules
        text evaluation_method
        decimal quantity
        text unit
        enum pricing_model
        decimal budget
        text payment_terms
        text delivery_terms
        int price_validity_days
        json spec_json
        bool requires_approvals
        bool requires_certificates
        bool requires_supporting_docs
        bool sealed_until_deadline
        bool lock_at_deadline
        bool require_nda
        bool allow_joint_bids
        enum funding_status "TO_CLARIFY | NOT_REQUIRED | APPROVED"
        text funding_programme
        int awarded_org_id FK
        text award_reason
        int standstill_days
        datetime awarded_at
    }
    RFxStage {
        int stage_id PK
        text rfx_id FK
        enum stage_type "RFI | RFS | RFP | RFQ | CUSTOM"
        text custom_name
        int sequence
        bool enabled
        datetime deadline
        enum status "DRAFT | OPEN | CLOSED"
    }
    EvaluationCriterion {
        int criterion_id PK
        text rfx_id FK
        int stage_id FK
        text name
        decimal weight
        int sort_order
    }
    StageQuestion {
        int question_id PK
        text rfx_id FK
        int stage_id FK
        int criterion_id FK
        text question_text
        enum answer_type "TEXT | NUMBER | PRICE | DATE | YES_NO | DOCUMENT"
        text acceptance_criterion
        enum priority "MUST | SHOULD"
        enum source "AI | MANUAL"
        int sort_order
    }
    VendorResponse {
        int response_id PK
        text rfx_id FK
        int stage_id FK
        int vendor_org_id FK
        int submitted_by_user_id FK
        enum status "DRAFT | SUBMITTED | EVALUATED"
        datetime submitted_at
        decimal ai_total_score
        datetime ai_evaluated_at
    }
    Answer {
        int answer_id PK
        int response_id FK
        int question_id FK
        text answer_text
        decimal answer_number
        date answer_date
        int document_id FK
        datetime answered_at
    }
    ResponseAttachment {
        int attachment_id PK
        int response_id FK
        int document_id FK
        datetime attached_at
    }
    VendorDocument {
        int document_id PK
        int org_id FK
        enum doc_type "OFFER | CERTIFICATE | APPROVAL | SUPPORTING_DOC"
        text title
        text file_name
        text file_path
        text extracted_text
        date valid_until
        int uploaded_by_user_id FK
        datetime uploaded_at
    }
    AIAssessment {
        int assessment_id PK
        int answer_id FK
        enum result "MET | PARTIAL | NOT_MET | UNCLEAR"
        text rationale
        text evidence_quote
        text ai_model
        datetime created_at
    }
    CriterionScore {
        int score_id PK
        int response_id FK
        int criterion_id FK
        decimal ai_score
        text ai_rationale
        decimal final_score
        int scored_by_user_id FK
        datetime scored_at
    }
```

## RFx field groups

- **General:** `rfx_id`, `title`, `client_org_id`, `owner_user_id`, `status`, `current_stage_id`, `project_description`, `location`, `work_package`, `currency`, `language`, `ai_filled_at`, `created_at`
- **RFI · Information:** `scope_summary`, `min_references`, `shortlist_size`
- **RFS · Specification:** `technical_specification`
- **RFP · Proposal:** `contract_type`, `contract_term`, `planned_start`, `commissioning_date`, `required_guarantees`, `min_warranty_years`, `penalty_rules`, `evaluation_method`
- **RFQ · Quotation:** `quantity`, `unit`, `pricing_model`, `budget`, `payment_terms`, `delivery_terms`, `price_validity_days`
- **Domain fields (JSON):** `spec_json`
- **Required attachments:** `requires_approvals`, `requires_certificates`, `requires_supporting_docs`
- **Rules:** `sealed_until_deadline`, `lock_at_deadline`, `require_nda`, `allow_joint_bids`
- **Funding:** `funding_status`, `funding_programme`
- **Award:** `awarded_org_id`, `award_reason`, `standstill_days`, `awarded_at`

## Notes

- **User:** Three roles: TENDER_OWNER sees RFx he owns; CLIENT sees RFx of his organization (read only); VENDOR sees RFx his organization takes part in, own responses only. `*_by_user_id` fields point to User (not drawn).
- **PasswordSetup:** Tender Owner creates the vendor organization and user; the link lets the vendor set the password. Token stored hashed.
- **ParticipationConsent:** NDA and no-conflict confirmation per user: who, when, which version. Write-once.
- **RFx:** One record per tender ID: the form the Tender Owner opens from the view. General fields are columns; domain fields (solar park) live in spec_json, e.g. capacity_mwp, grid_capacity_mwac, site_area_ha, layout, module_class, inverter_type, grid_voltage_kv, storage_mwh, required_pr_pct, max_degradation_pct, target_price_eur_wp, norms IEC 61215/61730, IEC 62446, VDE-AR-N 4110/4120.
- **FieldConfig:** Describes every form field: where it is stored (column or spec_json), type, unit, choices, and in which stages it is shown and required.
- **StageQuestion:** Questions to vendors per stage. Claude drafts them from the project description; the Tender Owner edits. acceptance_criterion is what Claude checks the answer against.
- **Answer:** One answer per vendor and question.
- **AIAssessment:** Claude checks each answer against the acceptance criterion: result, rationale, quote.
- **CriterionScore:** Claude proposes ai_score per criterion; the Tender Owner sets final_score.
- **Not in scope for the demo:** more roles (evaluator, finance, ...), password reset, audit log,
  clarification questions, versions of the project description.
