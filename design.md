# Design — Lead Analysis (PlayClay)

<!--
SDD · Owner: Developer / Tech lead · Gate G3 (Tech lead)
Purpose: HOW the requirements will be met. Detailed enough for an agent to implement task by task;
not so detailed that it becomes the code.
Rules:
  - Only start after requirements.md is approved (G2).
  - Every component and interface maps to requirement IDs.
  - Follow .cursor/rules/project-principles.mdc; record any deviation as a decision (section 12).
  - Humans approve the design before any implementation task starts.
-->

| Field | Value |
|---|---|
| Spec ID | `SPEC-lead-analysis` |
| Requirements | `requirements.md` (v1.1) · `intent.md` (G1) · [Zoho Projects — FDE_Capstone (`FO-1`, `FD1-T1`–`FD1-T14`)](https://projects.zoho.in/portal/focalcxmfde#zp/projects/489504000000088811/tasks/custom-view/489504000000028003/list) |
| Author | FDE Capstone Engineering Team |
| Tech lead (approver) | Abdul Khadar |
| Status | Draft |
| Version | 1.0 |
| Last updated | 2026-12-16 |

## 1. Overview

Lead Analysis is a standalone, read-only web application built with an **Angular 20** frontend and a **Python 3.13** Backend-for-Frontend (BFF) API service (designed to be Lambda-compatible) that helps sales representatives prepare for first contact with a PlayClay lead. Reps authenticate with their PlayClay account through the BFF, browse permitted leads, inspect read-only Lead Details, and open `/leads/{id}/analysis`, where six independent sections load concurrently: three deterministic, code-computed sections (**Snapshot**, **ICP Fit**, **Activity**) driven by a versioned rules engine, and three grounded AI sections (**AI Summary**, **Risks and Gaps**, **Next Best Action**) served from precomputed cache. To comply with `.cursor/rules/project-principles.mdc` and `NFR4`, PlayClay tokens are held strictly server-side in session-scoped memory behind an `HttpOnly` session cookie, outbound AI requests pass through a PII redaction gate (`NFR3`), and all Real-Time demo data remains strictly in-memory for the active session with no persistent database or file writes. External PlayClay services (Authentication, Lead Information, Activities) and the AI runtime sit behind clean adapter interfaces so the application runs deterministically on `localhost` using session-scoped Real-Time data while remaining contract-ready for approved PlayClay endpoints and AI runtime integration.

## 2. Requirements covered

All 5 epics and 14 user stories in Zoho Projects (`FDE_Capstone`, view `489504000000028003`) are mapped below to requirements and design components.

| Requirement | Story ID | Zoho Task | Epic | Covered by (component / section) |
|---|---|---|---|---|
| **R9** (PlayClay sign-in) | `LA-08` | `FD1-T1` | E0 — Sign In, Leads, Details & Services | `SignInComponent`, `AuthController`, `PlayClayAuthAdapter`, `SessionStore` (§4, §6, §9) |
| **R10** (Failed/unavailable sign-in) | `LA-08` | `FD1-T1` | E0 — Sign In, Leads, Details & Services | `SignInComponent`, `AuthController` error mapping (§6, §8) |
| **R11** (Expired/unauthenticated redirect) | `LA-08` | `FD1-T1` | E0 — Sign In, Leads, Details & Services | `AuthGuard`, `AuthInterceptor`, `SessionMiddleware` (§4, §6, §8, §9) |
| **NFR4** (No password/token in code/browser/logs) | `LA-08` | `FD1-T1` | E0 — Sign In, Leads, Details & Services | Server-side `SessionStore` + `HttpOnly` cookie, `RedactingLogger`, CI SAST/secret checks (§9, §11) |
| **R12** (Permitted leads list & columns) | `LA-09` | `FD1-T2` | E0 — Sign In, Leads, Details & Services | `LeadsListComponent`, `LeadsController`, `PlayClayLeadAdapter` (§4, §6) |
| **R13** (Navigate to Lead Details) | `LA-09` | `FD1-T2` | E0 — Sign In, Leads, Details & Services | Angular Router (`/leads/:id`), `LeadsListComponent` (§6) |
| **R14** (Read-only Lead Details & history) | `LA-10` | `FD1-T3` | E0 — Sign In, Leads, Details & Services | `LeadDetailsComponent`, `LeadsController`, `ActivitiesController` (§4, §6) |
| **R15** (Lead not found / not permitted) | `LA-10` | `FD1-T3` | E0 — Sign In, Leads, Details & Services | `LeadDetailsComponent` error state, `LeadsController` 403/404 handling (§6, §8) |
| **R16** (Lead data from Lead Information API) | `LA-11` | `FD1-T4` | E0 — Sign In, Leads, Details & Services | `PlayClayLeadAdapter` (bearer token forwarding, 401 → R11 redirect) (§4, §6) |
| **R17** (Activity data from Activities API) | `LA-11` | `FD1-T4` | E0 — Sign In, Leads, Details & Services | `PlayClayActivityAdapter` (bearer token forwarding) (§4, §6) |
| **R18** (Service failure / timeout isolation) | `LA-11` | `FD1-T4` | E0 — Sign In, Leads, Details & Services | `HttpClientWrapper` timeouts, per-resource error envelopes, UI partial rendering (§6, §8) |
| **R1** (Open `/leads/{id}/analysis`, 6 sections) | `LA-01` | `FD1-T5` | E1 — Lead Analysis Access | `LeadAnalysisPageComponent` + 6 independent section components, `AnalysisController` (§4, §6) |
| **R2** (Fit & Activity by versioned rules, no AI) | `LA-02` | `FD1-T6` | E2 — Code-Based Assessment | `RulesEngine` (`rules/v1.0.0/`), `FitSectionComponent`, `ActivitySectionComponent` (§4, §5) |
| **R3a** ("No activity yet" indicator) | `LA-03` | `FD1-T7` | E2 — Code-Based Assessment | `ActivityRulesEvaluator`, `ActivitySectionComponent` (§4, §8) |
| **R3b** (Completeness <100% + named missing fields) | `LA-03` | `FD1-T7` | E2 — Code-Based Assessment | `SnapshotRulesEvaluator`, `SnapshotSectionComponent` (§4, §5, §8) |
| **Intent §8** (Sparse data checklist & unverified sources) | `LA-12` | `FD1-T8` | E2 — Code-Based Assessment | `SparseDataGate`, `ActivitySourceFilter`, `LimitedDataBannerComponent` (§4, §7, §8) |
| **R5 / R-AI1** (Grounded AI summary + source links) | `LA-04` | `FD1-T9` | E3 — AI Analysis | `AiOrchestrator`, `CitationValidator`, `AiSummarySectionComponent` (§4, §7) |
| **R6 / R-AI2** (NBA recommendation + Accept/Dismiss log) | `LA-05` | `FD1-T10` | E3 — AI Analysis | `AiOrchestrator` (approved action enum), `DecisionController`, `DecisionStore`, `NextBestActionSectionComponent` (§4, §6, §7) |
| **Intent §4 §5 & §8** (AI-grounded Risks and Gaps) | `LA-13` | `FD1-T11` | E3 — AI Analysis | `AiOrchestrator`, `CitationValidator`, `RisksGapsSectionComponent` (§4, §7) |
| **Intent §4 & §8** (Refresh, metadata, 1-click flag, audit/erasure) | `LA-14` | `FD1-T12` | E3 — AI Analysis | `RefreshController`, `FeedbackController`, `AuditLogStore`, `AnalysisHeaderComponent` (§4, §5, §6, §7) |
| **R4 / NFR3** (No PII outside approved environment) | `LA-06` | `FD1-T13` | E4 — Trust and Performance | `PiiRedactionGate`, outbound schema validator, CI automated PII test (§7, §9, §11) |
| **R7 / NFR2** (Refresh within 15 minutes of change) | `LA-07` | `FD1-T14` | E4 — Trust and Performance | `AnalysisCacheService` (15-min TTL + change-fingerprint check + background refresher) (§4, §10) |
| **R8 / NFR1** (Page load ≤3s from cached analysis) | `LA-07` | `FD1-T14` | E4 — Trust and Performance | `AnalysisCacheService` cache-first read, parallel independent section fetches (§4, §10) |

## 3. Architecture

# Lead Analysis – System Architecture

```mermaid
flowchart LR
  subgraph Browser["Browser (Localhost — Angular 20 SPA)"]
    direction TB
    UI_Auth[Sign In Page]
    UI_Leads[Leads List Page]
    UI_Detail[Lead Details Page]
    UI_Analysis[Lead Analysis Page<br/>6 Independent Sections]

    UI_Auth -->|Successful Login| UI_Leads
    UI_Leads -->|Select Lead| UI_Detail
    UI_Detail -->|View Analysis| UI_Analysis
  end

  subgraph BFF["Python 3.13 BFF & Analysis Service (FastAPI / Lambda-compatible)"]
    AuthSvc[Auth & Session Middleware<br/>HttpOnly Cookie]
    LeadSvc[Leads & Activities Service]
    Rules[Versioned Rules Engine<br/>Snapshot · Fit · Activity · Sparse Gate]
    Cache[(In-Memory Session Cache<br/>& Decision/Flag/Audit Store)]
    AIOrch[AI Orchestrator<br/>PII Redaction Gate + Citation Validator]
    Adapters[PlayClay / Real-Time<br/>Data Adapters]
  end

  subgraph External["External / Approved Services"]
    PC_Auth[PlayClay Auth Service]
    PC_Lead[PlayClay Lead Info API]
    PC_Act[PlayClay Activities API]
    OpenAI[OpenAI Platform API<br/>GPT Models]
  end

  UI_Auth -->|HTTPS / REST + HttpOnly Cookie| AuthSvc
  UI_Leads -->|HTTPS / REST + HttpOnly Cookie| AuthSvc
  UI_Detail -->|HTTPS / REST + HttpOnly Cookie| AuthSvc
  UI_Analysis -->|HTTPS / REST + HttpOnly Cookie| AuthSvc

  AuthSvc --> LeadSvc
  AuthSvc --> Rules
  AuthSvc --> Cache
  AuthSvc --> AIOrch

  LeadSvc --> Adapters
  Adapters -->|Bearer Token| PC_Auth
  Adapters -->|Bearer Token| PC_Lead
  Adapters -->|Bearer Token| PC_Act

  Rules --> Cache

  AIOrch -->|PII-Redacted Payload Only<br/>HTTPS API Request| OpenAI
  OpenAI -->|AI Analysis Response| AIOrch

  AIOrch --> Cache
```


**Key flows:**
1. **Sign-In & Session Validation (`LA-08` / `FD1-T1`):** Rep submits credentials to `POST /api/auth/login`. The BFF validates credentials against the PlayClay Authentication Service (or Real-Time auth adapter in demo mode), stores the PlayClay authorisation token in the server-side in-memory `SessionStore` keyed by a cryptographic session ID, and returns an `HttpOnly; SameSite=Lax` cookie. The rep's password is discarded immediately and never stored or logged. Every subsequent API call resolves the rep's token server-side; an expired/invalid session returns `401` and redirects the Angular SPA to `/login` with zero lead data rendered.
2. **Leads List & Read-Only Lead Details (`LA-09`–`LA-11` / `FD1-T2`–`FD1-T4`):** `GET /api/leads` and `GET /api/leads/{id}` + `GET /api/leads/{id}/activities` call the Lead Information API and Activities API independently using the rep's bearer token. If the Activities API fails or times out while lead fields succeed, the BFF returns lead fields intact alongside a scoped activity error banner (`R18.AC1`). No write/edit/convert/quote controls exist anywhere in the app (`R14.AC2`).
3. **Cached Lead Analysis & Independent Sections (`LA-01`–`LA-04`, `LA-07`, `LA-12`, `LA-13` / `FD1-T5`–`FD1-T9`, `FD1-T11`, `FD1-T14`):** Selecting **Analyse lead** opens `/leads/{id}/analysis`. The page loads each of the 6 sections independently against cache-backed BFF endpoints so one failing/empty section never blocks the other five (`R1.AC2`) and cached reads return well under 3 seconds (`NFR1`). Code-based sections (`Snapshot`, `Fit`, `Activity`) are computed deterministically by `RulesEngine` (`v1.0.0`). Before invoking AI, `SparseDataGate` checks key-field count and approved activity presence (`LA-12`), `ActivitySourceFilter` strips unapproved sources from AI inputs while retaining a UI contact warning (`LA-12`), `PiiRedactionGate` strips all personal data (`NFR3`), and `CitationValidator` drops any AI statement lacking a valid PlayClay `source_ref` (`R5.AC2`, `LA13.AC2`).
4. **Freshness Refresh, Rep Decisions & AI Governance (`LA-05`, `LA-07`, `LA-14` / `FD1-T10`, `FD1-T12`, `FD1-T14`):** Cached analyses are precomputed on lead load/change and refreshed automatically within 15 minutes (`NFR2`) via change-fingerprint polling / TTL invalidation, or immediately when the rep clicks **Refresh** (`LA-14`). Reps can **Accept** or **Dismiss** the Next Best Action (`POST /api/leads/{id}/next-best-action/decision`, `R6`) and **Flag** any inaccurate AI statement in one click (`POST /api/leads/{id}/ai-statements/flag`, `LA-14`). Every AI generation records an audit entry inside the approved boundary (in-memory for localhost demo; purged immediately on session end or lead deletion/erasure).

## 4. Components

### Agreed Repository Layout
```text
lead-analysis/
├── frontend/                  # Angular 20 SPA (standalone components, signals, typed models)
├── backend/                   # Python 3.13 FastAPI services (Lambda-compatible via Mangum)
│   ├── api/                   # Route handlers & middleware
│   ├── services/              # Rules engine, AI orchestrator, cache, session, audit
│   ├── adapters/              # PlayClay HTTP clients, Real-Time data provider, AI runtime client
│   └── models/                # Pydantic v2 domain & API schemas
├── rules/                     # Versioned deterministic rules configs (e.g. v1.0.0/rules.json)
├── prompts/                   # Versioned AI prompt templates & output schemas (e.g. v1.0.0/)
└── .github/workflows/         # GitHub Actions CI (lint, test, coverage >= 90%, security, build)
```

### Component Inventory

| Component | Responsibility | Inputs → Outputs | Requirements / Zoho Tasks | New / changed / existing |
|---|---|---|---|---|
| `SignInComponent` (Angular) | Render PlayClay sign-in form, validate non-empty inputs client-side (`R9.AC2`), display neutral error/unavailable messages (`R10`). | User credentials → `POST /api/auth/login` → Navigate `/leads` | `R9`, `R10`, `NFR4` (`FD1-T1`) | New |
| `AuthGuard` & `AuthInterceptor` (Angular) | Protect all app routes; intercept `401` responses, clear in-memory view state, and redirect to `/login` (`R11`). | Route navigation / HTTP response → Allow or redirect `/login` | `R11`, `R16.AC2` (`FD1-T1`, `FD1-T4`) | New |
| `LeadsListComponent` (Angular) | Render permitted leads table (`name`, `company`, `status`, `source`, `owner`, `created_date`), empty states, blank missing cells, row click to details. | `GET /api/leads` → Table rows / Navigate `/leads/:id` | `R12`, `R13`, `R18.AC2` (`FD1-T2`, `FD1-T4`) | New |
| `LeadDetailsComponent` (Angular) | Render strictly read-only lead fields, activity history, partial error notices, not-found/not-permitted state, and **Analyse lead** CTA. | `GET /api/leads/:id`, `GET /api/leads/:id/activities` → Read-only view / Navigate `/leads/:id/analysis` | `R14`, `R15`, `R18.AC1` (`FD1-T3`, `FD1-T4`) | New |
| `LeadAnalysisPageComponent` + 6 Section Components (Angular) | Host `/leads/:id/analysis` with metadata header (`last_generated_at`, `rules_version`, **Refresh**), `LimitedDataBanner`, unverified-source warning, and 6 isolated section cards (`Snapshot`, `Fit`, `Activity`, `AiSummary`, `RisksGaps`, `NextBestAction`). | Independent per-section HTTP calls → Section cards, Accept/Dismiss actions, 1-click Flag | `R1`–`R3`, `R5`, `R6`, `R8`, `LA-12`–`LA-14` (`FD1-T5`–`FD1-T12`, `FD1-T14`) | New |
| `AuthController` & `SessionStore` (Python) | Verify credentials via Auth Adapter, issue `HttpOnly` session cookie, hold bearer tokens in server memory only, enforce session expiry & logout. | Credentials / Cookie → Session context (`rep_id`, `token`, `expires_at`) | `R9`, `R10`, `R11`, `NFR4` (`FD1-T1`) | New |
| `PlayClayAdapter` & `Real-TimeDataAdapter` (Python) | Fetch leads and activities using rep's bearer token with strict timeouts and response validation; swap to in-memory Real-Time dataset when `DATA_SOURCE_MODE=Real-Time`. | `rep_token`, `lead_id` → Validated `LeadRecord` / `list[ActivityRecord]` or typed service error | `R12`, `R14`–`R18` (`FD1-T2`–`FD1-T4`) | New |
| `VersionedRulesEngine` (Python) | Deterministically compute Snapshot (status, source, owner, age, completeness % + missing field names), ICP Fit (field-by-field match or `"Not available"`), Activity (timeline, trend by channel, `"No activity yet"`), `SparseDataGate` ("limited data" + checklist), and `ActivitySourceFilter` (unverified warning). | `LeadRecord`, `list[ActivityRecord]`, `rules_version` → `SnapshotAssessment`, `FitAssessment`, `ActivityAssessment`, `DataSufficiencyResult` | `R2`, `R3a`, `R3b`, `LA-12` (`FD1-T6`, `FD1-T7`, `FD1-T8`) | New |
| `PiiRedactionGate` (Python) | Strip all lead personal data (`name`, `email`, `phone`, `ip_address`, `gender`, `job_title` paired with `company`) and enforce an explicit allowlist before any AI model call. | Raw `LeadRecord` + approved `ActivityRecord`s → `RedactedAiPayload` (verified zero PII) | `R4` / `NFR3` (`FD1-T13`) | New |
| `AiOrchestrator` & `CitationValidator` (Python) | Invoke approved AI runtime (or local deterministic stub when `AI_RUNTIME_MODE=stub`), validate strict JSON schema, enforce approved Next Best Action enum and no-drafting rules, verify every claim's `source_ref` against input records, and drop unlinked claims. | `RedactedAiPayload`, `DataSufficiencyResult` → `AiSummaryOutput`, `RisksAndGapsOutput`, `NextBestActionOutput` | `R5`, `R6`, `LA-12`, `LA-13` (`FD1-T8`–`FD1-T11`) | New |
| `AnalysisCacheService` & `RefreshWorker` (Python) | Serve cached section results within latency budget (`<=3s`), detect lead/activity fingerprint changes, refresh within 15 minutes (`NFR2`), and support on-demand Refresh (`LA-14`). | `lead_id`, `rep_scope`, change fingerprint → Cached `AnalysisBundle` + timestamps | `R7` / `NFR2`, `R8` / `NFR1`, `LA-14` (`FD1-T12`, `FD1-T14`) | New |
| `DecisionAndAuditStore` (Python) | Record rep Accept/Dismiss decisions (`R6`), 1-click rep statement flags (`LA-14`), and AI generation audit records (`input_record_ids`, `rules_version`, `model_version`, `timestamp`, `flags`) with lead-level erasure support. In-memory for localhost demo per principles. | Decision / Flag / Generation event → Persisted confirmation or explicit error (`R6.AC3`) | `R6`, `LA-14` (`FD1-T10`, `FD1-T12`) | New |

## 5. Data model

Per `.cursor/rules/project-principles.mdc` §3.6, **all Real-Time lead and activity data is session-scoped and stored exclusively in server RAM** (never written to MongoDB, local disk files, browser `localStorage`/`sessionStorage`, logs, or GitHub). All temporary runtime structures are purged when the session or demo ends, or immediately upon a lead deletion/erasure event (`LA14.AC4`).

| Entity | Field | Type | Required | Personal data? | Notes |
|---|---|---|---|---|---|
| `SessionState` | `session_id` | `string` (UUIDv4/CSPRNG) | Yes | No | Stored in `HttpOnly` cookie only; never logged |
| `SessionState` | `rep_id`, `playclay_token`, `expires_at` | `string`, `string`, `datetime` | Yes | Sensitive auth | Server RAM only; password never stored (`NFR4`) |
| `LeadRecord` | `lead_id` | `string` | Yes | No | PlayClay lead identifier |
| `LeadRecord` | `full_name`, `email`, `phone`, `ip_address`, `gender` | `string \| null` | No | **Yes (PII)** | Displayed in UI only if returned by PlayClay; **blocked by `PiiRedactionGate`** (`NFR3`) |
| `LeadRecord` | `job_title`, `company` | `string \| null` | No | **Yes when combined** | Never sent together outside approved boundary (`NFR3`) |
| `LeadRecord` | `status`, `source`, `owner`, `created_at`, `updated_at` | `string \| datetime \| null` | No | No | Used for Leads list (`R12`), Snapshot (`R3b`) |
| `LeadRecord` | `icp_attributes` (`industry`, `company_size`, `region`, `role`, `need`, `timeline`, `budget`, `decision_maker`) | `dict[string, string \| null]` | No | No | Training defaults (confirm via Q1, Q2, `LA-12`); missing left `null` |
| `ActivityRecord` | `activity_id`, `lead_id`, `channel` | `string`, enum (`email\|call\|meeting\|note`) | Yes | No | From Activities API (`R17`) |
| `ActivityRecord` | `occurred_at`, `summary_text`, `source_status` | `datetime`, `string`, enum (`approved\|unverified`) | Yes | Scan/redact PII | `unverified` shown in UI with warning, excluded from AI (`LA-12`) |
| `SnapshotAssessment` | `status`, `source`, `owner`, `lead_age_days`, `completeness_pct`, `missing_fields`, `rules_version` | primitives + `list[string]` | Yes | No | `completeness_pct < 100` whenever `missing_fields` is non-empty (`R3b`) |
| `FitAssessment` | `rules_version`, `overall_fit`, `criteria[]` (`name`, `status`: `match\|partial\|mismatch\|not_available`, `source_field`) | object | Yes | No | Unprovided PlayClay criteria return `"Not available"` (`R2.AC3`) |
| `ActivityAssessment` | `rules_version`, `has_activity`, `empty_label`, `has_unverified_contact`, `trend_by_channel`, `timeline[]` | object | Yes | No | `empty_label = "No activity yet"` when `has_activity == false` (`R3a`) |
| `GroundedStatement` | `statement_id`, `text`, `source_refs[]` (`type`: `lead_field\|activity`, `ref_id`, `label`) | object | Yes | No | Statements with empty `source_refs` are dropped before render (`R5.AC2`, `LA13.AC2`) |
| `NextBestActionOutput` | `action_code` (fixed enum), `action_label`, `reason_statements[]` (`GroundedStatement`), `decision_state` | object | Yes | No | Single step from approved enum (Q3); no email/script text |
| `AnalysisCacheEntry` | `lead_id`, `data_fingerprint`, `rules_version`, `model_version`, `generated_at`, `expires_at`, `limited_data`, `first_contact_checklist[]`, `sections` | object | Yes | No | TTL ≤15 min (`NFR2`); invalidated on fingerprint change or manual Refresh |
| `ActionDecisionRecord` | `decision_id`, `lead_id`, `rep_id`, `action_code`, `decision` (`Accepted\|Dismissed`), `recorded_at` | object | Yes | No | Logged on Accept/Dismiss (`R6.AC1`–`AC2`) |
| `StatementFlagRecord` | `flag_id`, `lead_id`, `rep_id`, `section`, `statement_id`, `flagged_at` | object | Yes | No | 1-click rep triage flag (`LA14.AC2`) |
| `AiAuditRecord` | `audit_id`, `lead_id`, `input_record_refs[]`, `rules_version`, `model_version`, `generated_at`, `flags[]` | object | Yes | No (IDs/redacted) | Session memory in demo; 12-month retention policy & erasure hook (`LA14.AC3`–`AC4`) |

**Migrations:** None required for the localhost FDE Capstone demo because all stores are session-scoped in-memory structures behind repository interfaces (`SessionStore`, `AnalysisCacheRepository`, `DecisionAuditRepository`). If promoted to a staging environment in a future phase, durable repositories (e.g., encrypted Redis for cache/sessions and PostgreSQL/DynamoDB with TTL = 12 months + cascade-delete on lead erasure) can be swapped in via dependency injection without changing domain logic.

## 6. Interfaces (APIs, events, UI)

### Backend BFF REST API (`/api/v1`)

| Interface | Method / event | Request | Response | Errors | Requirements / Tasks |
|---|---|---|---|---|---|
| Sign in | `POST /api/v1/auth/login` | `{ "username": "...", "password": "..." }` | `200 OK` + `Set-Cookie: la_session=...; HttpOnly; SameSite=Lax` + `{ "rep_display_name": "..." }` | `400` (empty input), `401` (neutral failure message), `503` (auth unavailable) | `R9`, `R10`, `NFR4` (`FD1-T1`) |
| Session check | `GET /api/v1/auth/session` | Session cookie | `200 OK { "authenticated": true, "rep_display_name": "..." }` | `401` (expired/missing) | `R11` (`FD1-T1`) |
| Sign out | `POST /api/v1/auth/logout` | Session cookie | `204 No Content` (clears cookie + server session + session Real-Time state) | `401` | `NFR4`, Principles §3.6 (`FD1-T1`) |
| Permitted leads | `GET /api/v1/leads` | Session cookie | `200 OK { "leads": [{ "id", "name", "company", "status", "source", "owner", "created_date" }], "data_mode": "playclay\|Real-Time" }` | `401` (→ R11), `502`, `504` | `R12`, `R16`, `R18.AC2` (`FD1-T2`, `FD1-T4`) |
| Lead record | `GET /api/v1/leads/{lead_id}` | Session cookie | `200 OK { "lead": { ...read-only fields... } }` | `401`, `403`, `404` ("Lead not available"), `502`, `504` | `R14`, `R15`, `R16`, `R18` (`FD1-T3`, `FD1-T4`) |
| Lead activities | `GET /api/v1/leads/{lead_id}/activities` | Session cookie | `200 OK { "activities": [...], "has_unverified_sources": bool }` | `401`, `403`, `404`, `502`, `504` | `R14`, `R17`, `R18.AC1`, `LA-12` (`FD1-T3`, `FD1-T4`, `FD1-T8`) |
| Analysis metadata | `GET /api/v1/leads/{lead_id}/analysis/meta` | Session cookie | `200 OK { "lead_id", "generated_at", "rules_version", "model_version", "limited_data", "first_contact_checklist", "has_unverified_contact", "cache_hit": bool }` | `401`, `403`, `404` | `R1`, `R2`, `R8`, `LA-12`, `LA-14` (`FD1-T5`, `FD1-T8`, `FD1-T12`, `FD1-T14`) |
| Independent section | `GET /api/v1/leads/{lead_id}/analysis/sections/{section}` | `section` ∈ `{snapshot, fit, activity, ai_summary, risks_gaps, next_best_action}` | `200 OK { "section", "status": "ok\|no_data\|limited_data\|error", "generated_at", "rules_version", "payload": {...}, "message": null }` | `401`, `403`, `404`, `502`, `504` | `R1`–`R5`, `R8`, `R18`, `LA-12`, `LA-13` (`FD1-T5`–`FD1-T9`, `FD1-T11`, `FD1-T14`) |
| On-demand refresh | `POST /api/v1/leads/{lead_id}/analysis/refresh` | Session cookie | `200 OK` (regenerated metadata + updated cache timestamp) | `401`, `403`, `404`, `429` (in-flight dedup), `502`, `504` | `R7`, `LA-14` (`FD1-T12`, `FD1-T14`) |
| Record NBA decision | `POST /api/v1/leads/{lead_id}/next-best-action/decision` | `{ "action_code": "...", "decision": "Accepted\|Dismissed" }` | `201 Created { "decision_id", "decision", "recorded_at" }` | `400`, `401`, `403`, `500` ("Decision was not saved") | `R6` (`FD1-T10`) |
| Flag AI statement | `POST /api/v1/leads/{lead_id}/ai-statements/flag` | `{ "section": "ai_summary\|risks_gaps\|next_best_action", "statement_id": "..." }` | `201 Created { "flag_id", "flagged_at" }` | `400`, `401`, `403`, `404`, `500` | `LA-14` (`FD1-T12`) |
| Erase lead audit/cache | `DELETE /api/v1/leads/{lead_id}/analysis-data` | Internal / admin erasure hook | `204 No Content` (purges cache, decisions, flags, audit logs) | `401`, `403` | `LA-14` (`FD1-T12`) |

### Upstream PlayClay Adapter Contracts (External — Do Not Invent)
Per `.cursor/rules/project-principles.mdc` §3.5, exact PlayClay URLs, payload schemas, and auth headers are configured strictly via environment variables (`PLAYCLAY_AUTH_URL`, `PLAYCLAY_LEADS_API_URL`, `PLAYCLAY_ACTIVITIES_API_URL`, `PLAYCLAY_API_TIMEOUT_MS`) once official PlayClay documentation is confirmed (Q7, Q8). No upstream endpoints or fields will be invented; when `DATA_SOURCE_MODE=Real-Time`, `Real-TimeDataAdapter` serves session-scoped Real-Time fixtures matching the internal Pydantic domain models and visibly badges responses as Real-Time.

### UI Routes & Screen States (Angular 20)
- **`/login` (`SignInComponent`):** Entry point for unauthenticated/expired sessions. Client-side empty-field prompt (`R9.AC2`); neutral inline banner for invalid credentials (`R10.AC1`) or unavailable service (`R10.AC2`).
- **`/leads` (`LeadsListComponent`):** Post-login landing page. Columns: Name, Company, Status, Source, Owner, Created Date. Missing cell values render blank (never placeholder/invented text, `R12.AC3`). Dedicated empty state ("No leads to show", `R12.AC2`) and error state ("Leads could not be loaded", `R18.AC2`).
- **`/leads/:id` (`LeadDetailsComponent`):** Strictly read-only lead fields + activity history + **Analyse lead** button (`R14.AC1`–`AC2`). Separate loading/error states for fields vs activities (`R18.AC1`); empty activity state ("No activity", `R14.AC3`); 403/404 message ("Lead is not available", `R15.AC1`).
- **`/leads/:id/analysis` (`LeadAnalysisPageComponent`):** Entry point via **Analyse lead** or direct deep-link (protected by `AuthGuard`, `R11.AC2`). Displays generation timestamp, rules version, **Refresh** button (`LA-14`), optional **"Limited data"** banner with "Find out on first contact" checklist (`LA-12`), optional **Unverified contact warning** (`LA-12`), and **6 independently loading cards**:
  1. **Snapshot** (`R3b`: completeness % + named missing fields)
  2. **Fit** (`R2`: field-by-field ICP match; `"Not available"` for unprovided fields; rules version badge)
  3. **Activity** (`R2`, `R3a`: timeline & channel trend; `"No activity yet"` when empty)
  4. **AI Summary** (`R5`: grounded bullets ≤120 words, clickable source links per statement, 1-click Flag)
  5. **Risks and Gaps** (`LA-13`: missing data, no owner, stalled ≥14 days, possible duplicates, each with source link + 1-click Flag)
  6. **Next Best Action** (`R6`: single approved action + source-linked reason + **Accept** / **Dismiss** buttons with save-failure toast + 1-click Flag)

## 7. AI components (if any)

All three AI sections (**AI Summary**, **Risks and Gaps**, **Next Best Action**) are generated via one structured, grounded model invocation per lead analysis (or skipped completely when `SparseDataGate` triggers `limited_data`), minimizing latency and keeping citations consistent across sections.

| Item | Detail |
|---|---|
| Purpose | Generate (1) AI Summary (`LA-04`/`FD1-T9`), (2) Risks and Gaps (`LA-13`/`FD1-T11`), and (3) Next Best Action (`LA-05`/`FD1-T10`) for sales reps preparing for first contact. Never used for Snapshot, Fit, or Activity (`R2`). |
| Model / environment | **TBD — requires sponsor confirmation (Q4, Q9).** Proposed: Claude on Amazon Bedrock inside the approved environment (`intent.md` §9). Abstracted behind `AiRuntimeClient`; supports a deterministic local stub (`AI_RUNTIME_MODE=stub`) for CI and offline localhost demos without inventing unapproved external calls. |
| Prompt location & version | `prompts/lead-analysis/v1.0.0/system.md`, `prompts/lead-analysis/v1.0.0/user.md`, `prompts/lead-analysis/v1.0.0/output.schema.json`. Prompt version is logged in `AiAuditRecord`. |
| Input (grounding data) | **Allowlisted, PII-redacted PlayClay data only:** `lead_id`, non-PII lead/account attributes (status, source, owner presence flag, lead age, company size, industry, region, need, timeline, budget, decision maker), deterministic rule outputs (completeness, missing fields, stalled days, duplicate candidate IDs), and **approved-source activities only** (sanitized channel, timestamp, redacted summary). `PiiRedactionGate` guarantees `name`, `email`, `phone`, `ip_address`, `gender`, and `job_title` + `company` are stripped (`NFR3`). Unverified-source activities are excluded (`LA-12`). |
| Output contract | Strict JSON validated by Pydantic v2: `{ "summary": [GroundedStatement], "risks_and_gaps": [GroundedStatement], "next_best_action": { "action_code": ApprovedActionEnum, "reasons": [GroundedStatement] } }`. Summary word count enforced `<= 120` words (training default, Q6). |
| Grounding rules | Every statement in `summary`, `risks_and_gaps`, and `next_best_action.reasons` MUST include at least one `source_ref` pointing to an exact field key or `activity_id` present in the input payload. `CitationValidator` verifies every `source_ref` programmatically; any statement with a missing or invalid `source_ref` is **silently dropped** (`R5.AC2`, `LA13.AC2`). |
| Guardrails | (1) **Sparse data gate (`LA-12`):** If filled key fields `< N` OR zero approved activities exist, skip AI generation completely and render the code-driven `"limited data"` checklist. (2) **No outreach drafting (`intent.md` §5, §8):** System prompt + regex/output validator reject email bodies, subject lines, or call scripts in Next Best Action. (3) **Prompt injection defense:** Activity text is delimited as untrusted data blocks with explicit instruction hierarchy. (4) **PII check:** Outbound payload assertion blocks request if any PII field/pattern is detected (`NFR3`). |
| Human in the loop | Reps explicitly **Accept** or **Dismiss** the Next Best Action (`R6`, logged with rep, lead, action, timestamp) and can **Flag** any inaccurate AI statement in 1 click for triage (`LA-14`). |
| Failure handling | Invalid JSON / schema mismatch / empty grounded output → retry once with schema repair prompt → on second failure, return per-section fallback (`status: "error"`, clear unavailable message, zero invented text) while code-based Snapshot, Fit, and Activity sections remain visible (`R1.AC2`, `R18`). |
| Caching / refresh | Precomputed when a lead is first loaded/created and on detected lead/activity change (`data_fingerprint` hash); cached in `AnalysisCacheService` with 15-minute freshness window (`NFR2`) so page loads read from cache (`<= 3s`, `NFR1`). Rep can force regeneration via **Refresh** (`LA-14`). |
| Cost & latency budget | Cached page read: **≤ 3 seconds** end-to-end (`NFR1`, Q5/Q6). Background/on-demand AI generation: single bounded call (`max_tokens <= 1024`, `temperature = 0.0`) with configurable timeout (target `< 10s`; on-demand SLA TBD per `intent.md` §8). |
| Evaluation | Real-Time golden dataset (`backend/tests/fixtures/golden_leads.py`) testing: valid JSON schema, 100% valid `source_ref` links, hallucination/unlinked-claim suppression (`R5.AC2`–`AC3`), sparse-data bypass (`LA-12`), unverified-source exclusion (`LA-12`), no email/script drafting, and repeatability at `temperature = 0`. |

## 8. Error handling and edge cases

| Scenario | Expected behaviour | Requirement / Task |
|---|---|---|
| Empty username or password on Sign in | Inline validation prompts rep to enter both; zero requests sent to Authentication Service. | `R9.AC2` (`FD1-T1`) |
| Invalid credentials on Sign in | Clear, neutral failure message ("Sign-in failed"); stays on Sign in page; does not reveal whether username or password was wrong; no lead data shown. | `R10.AC1` (`FD1-T1`) |
| Authentication Service down / timeout | Clear message ("Sign-in is unavailable, please try again later"); stays on Sign in page. | `R10.AC2` (`FD1-T1`) |
| Expired token, rejected token, or direct deep-link while signed out | Any page load or API `401` clears client state, redirects to `/login`, and displays zero lead/activity data. | `R11.AC1`–`AC2`, `R16.AC2` (`FD1-T1`, `FD1-T4`) |
| No leads returned for rep | Leads page displays "No leads to show" empty state. | `R12.AC2` (`FD1-T2`) |
| Missing column values on Leads page or Lead fields | Render cell empty; never invent or default missing information as known. | `R12.AC3`, `R3b.AC3` (`FD1-T2`, `FD1-T7`) |
| Lead not found or not permitted | Lead Details displays "Lead is not available" (`R15.AC1`); `/leads/{id}/analysis` displays no analysis data (`R1.AC3`). | `R15.AC1`, `R1.AC3` (`FD1-T3`, `FD1-T5`) |
| Partial API failure / timeout (e.g., Activities fails while Lead Info succeeds) | Display lead fields that loaded; show scoped error ("Activity could not be loaded"); show no invented data. | `R18.AC1`–`AC2` (`FD1-T4`) |
| One Lead Analysis section has no data or errors | That section displays "No data is available" (or scoped error); the other five sections still render normally. | `R1.AC2` (`FD1-T5`) |
| ICP criterion not provided by PlayClay | Fit section displays `"Not available"` for that criterion without failing the Fit calculation. | `R2.AC3` (`FD1-T6`) |
| Lead has zero activities | Lead Details shows "No activity" (`R14.AC3`); Analysis Activity section shows `"No activity yet"` (`R3a.AC1`). | `R14.AC3`, `R3a.AC1` (`FD1-T3`, `FD1-T7`) |
| Missing completeness fields | Snapshot shows completeness `< 100%` and explicitly names every missing field. | `R3b.AC1`–`AC2` (`FD1-T7`) |
| Sparse data (`< N` key fields or no approved activity) | Label page `"limited data"`, display `"Find out on first contact"` checklist of empty key fields, suppress speculative AI text. | `LA12.AC1` (`FD1-T8`) |
| Unverified activity sources present | Display activities in UI with warning that the lead may already have been contacted; exclude them from AI inputs and citations. | `LA12.AC2`–`AC3` (`FD1-T8`) |
| Unlinked AI statement or hallucinated fact | `CitationValidator` strips any statement lacking a valid input `source_ref` before returning response. | `R5.AC2`–`AC3`, `LA13.AC2` (`FD1-T9`, `FD1-T11`) |
| Decision logging failure on Accept/Dismiss | Return `500` from BFF; UI displays explicit notice ("Decision was not saved") and allows retry. | `R6.AC3` (`FD1-T10`) |
| Concurrent Refresh / duplicate updates | Per-lead in-process lock (`asyncio.Lock` keyed by `lead_id`) deduplicates simultaneous refresh requests and prevents stale cache overwrites. | `R7`, `LA-14` (`FD1-T12`, `FD1-T14`) |
| Lead deleted or erasure request received | `DELETE /api/v1/leads/{lead_id}/analysis-data` removes cached analysis, decisions, flags, and AI audit records for that lead. | `LA14.AC4` (`FD1-T12`) |

## 9. Security and privacy

- **Authentication / authorisation:**
  - Server-side BFF session pattern (`HttpOnly`, `SameSite=Lax`, `Secure` when HTTPS) holds the rep's PlayClay authorisation token in server RAM only.
  - Angular SPA never receives, stores, or logs the PlayClay bearer token, username, or password (`NFR4`).
  - Access control strictly delegates to PlayClay permissions: every Lead Information API and Activities API call carries the signed-in rep's own token (`R16`, `R17`). Cache lookups are scoped by `(rep_permission_check, lead_id)` so a rep can never read cached analysis for a lead PlayClay does not permit them to view (`R1.AC3`).
- **Personal data handled and where it flows:**
  - Classified PII fields (`requirements.md` §2): `name`, `email`, `phone`, `ip_address`, `gender`, and `job_title` combined with `company`.
  - PII may be rendered directly to the authenticated rep in the browser from PlayClay API responses, but **never enters AI prompts, outbound external requests, application logs, or persistent storage**.
  - `PiiRedactionGate` enforces an explicit field allowlist + regex scrubber (emails, phone patterns, IPv4/IPv6) before any outbound AI runtime call (`R4` / `NFR3`).
  - Real-Time data used in local development/demos uses fictional personas only and lives exclusively in RAM for the active session (Principles §3.6).
- **Secrets management:**
  - All API URLs, timeouts, session signing secret, and AI runtime credentials are injected via environment variables (`.env` excluded via `.gitignore`) or approved secrets manager. Zero hardcoded secrets in code, tests, or CI workflows.
- **Threats considered and mitigations:**
  - *Token leakage via XSS / DevTools:* Mitigated by `HttpOnly` cookie BFF + zero browser storage (`NFR4`).
  - *IDOR / Cross-rep cache leakage:* Mitigated by verifying rep lead access via PlayClay/adapter permission check before serving cached analysis (`R1.AC3`, `R15`).
  - *PII exfiltration to LLM:* Mitigated by allowlist-only `PiiRedactionGate` + automated CI outbound-payload assertion (`NFR3`).
  - *Prompt injection via activity notes/emails:* Mitigated by strict data delimiting, `temperature = 0`, Pydantic schema validation, enum-constrained Next Best Action, and programmatic `CitationValidator`.
  - *Credential/PII leakage in logs:* Mitigated by `RedactingLogger` filter stripping auth headers, cookies, passwords, tokens, and lead/activity records (`NFR4`, Principles §3.9).

## 10. Performance, scalability and observability

| Concern | Design decision | Target (from NFRs) |
|---|---|---|
| Latency | Cache-first reads for `/leads/{id}/analysis` with 6 independent parallel frontend requests (`Snapshot`, `Fit`, `Activity`, `AI Summary`, `Risks & Gaps`, `Next Best Action`); deterministic rules run in `< 50ms` in-memory. | Page loads **≤ 3 seconds** using cached analysis (`NFR1` / `R8`, training default; confirm p95 vs max via Q5/Q6) |
| Freshness | Background change-detector / TTL scheduler checks lead & activity `updated_at` / payload hash fingerprint and precomputes refreshed analysis automatically; manual **Refresh** button triggers immediate recomputation (`LA-14`). | Lead/activity changes reflected **within 15 minutes** (`NFR2` / `R7`, training default) |
| Volume | Designed for single-developer localhost demo concurrency; stateless FastAPI handlers + Lambda-compatible ASGI adapter (`Mangum`) allow horizontal scaling if deployed later. | Localhost capstone demo load (1–10 concurrent reps) |
| Caching | Session-scoped in-memory TTL cache (`AnalysisCacheService`) with per-lead `asyncio.Lock` refresh deduplication, cleared automatically on logout/shutdown (Principles §3.6). | Hit ratio > 90% on repeat views; TTL ≤ 15 min |
| Logging / metrics / alerts | Structured JSON logs (readable console format on localhost) with `correlation_id`, latency ms, cache hit/miss, rules version, model version, and upstream API status codes. Strict zero-PII/zero-secret filter. Local demo metrics exposed via `/api/v1/health` and structured log counters (`nba_accept_count`, `nba_dismiss_count`, `citation_drop_count`, `flag_count`). | Zero PII/secrets in logs (`NFR4`, Principles §3.9) |

## 11. Test strategy

| Level | What is tested | Requirements / Tasks | Tooling |
|---|---|---|---|
| Unit (Frontend) | Components (`SignIn`, `LeadsList`, `LeadDetails`, 6 analysis sections), `AuthGuard`, `AuthInterceptor`, empty/error/limited-data UI states, read-only enforcement. | `R1`, `R3`, `R6`, `R9`–`R15`, `R18`, `LA-12`, `LA-14` (`FD1-T1`–`FD1-T12`) | Angular 20 unit test runner (`karma`/`vitest`), ESLint, Prettier |
| Unit (Backend) | `VersionedRulesEngine` repeatability (`R2.AC2`), `"Not available"` (`R2.AC3`), `"No activity yet"` (`R3a`), completeness % & missing fields (`R3b`), `SparseDataGate` & `ActivitySourceFilter` (`LA-12`), `PiiRedactionGate` (`NFR3`), `CitationValidator` (`R5`), `SessionStore` & `RedactingLogger` (`NFR4`). | `R2`–`R6`, `R9`–`R11`, `R16`–`R18`, `NFR3`, `NFR4`, `LA-12`–`LA-14` | `pytest`, `pytest-cov` (**≥ 90% coverage gate**), `ruff` |
| Integration | FastAPI endpoints end-to-end with `TestClient`/`httpx`: login → cookie → leads → details → 6 independent analysis sections → refresh → Accept/Dismiss → Flag → erasure; partial API failure & timeout simulation. | `R1`–`R18`, `LA-12`–`LA-14` (`FD1-T1`–`FD1-T14`) | `pytest` + `httpx` + mocked upstream adapters |
| Contract / API | Pydantic schema validation for all BFF responses and PlayClay adapter payloads; verify strict error envelopes (`400`, `401`, `403`, `404`, `502`, `504`). | `R12`, `R14`–`R18` (`FD1-T2`–`FD1-T4`) | `pytest` + JSON Schema / OpenAPI contract assertions |
| AI output | Golden Real-Time dataset verifying JSON schema compliance, 100% valid `source_ref` citations, suppression of unlinked statements (`R5.AC2`, `LA13.AC2`), no invented facts (`R5.AC3`), no email/script text (`LA-05`), sparse-data bypass (`LA-12`), unverified-source exclusion (`LA-12`), and repeat-run determinism. | `R4`, `R5`, `R6`, `LA-12`, `LA-13` (`FD1-T8`–`FD1-T11`, `FD1-T13`) | `pytest` golden suite + `PiiRedactionGate` outbound spy |
| UI / end-to-end | Full user journey on localhost (`Sign in → Leads → Lead Details → Analyse lead → Accept/Dismiss & Flag → Expired session redirect`), verifying zero tokens in `localStorage`/`sessionStorage`/`cookies` accessible to JS (`document.cookie`). | `R1`, `R6`, `R9`–`R15`, `NFR4` (`FD1-T1`–`FD1-T10`) | Playwright / Cypress (localhost CI run) |
| Non-functional | Timed cached load benchmark (`<= 3s`, `NFR1`), simulated lead-change freshness check (`<= 15m`, `NFR2`), SAST & secret scanning (`NFR4`), automated zero-PII outbound payload check (`NFR3`). | `NFR1`–`NFR4` (`FD1-T1`, `FD1-T13`, `FD1-T14`) | `pytest-benchmark`, `bandit` / `ruff` security rules, secret scan, CI PII test |

**Test data:** 100% Real-Time, generated in-memory via a seeded factory (`backend/tests/fixtures/Real-Time_factory.py`, deterministic `seed=42`) covering complete leads, sparse leads, zero-activity leads, stalled leads (≥14 days), unverified-source activities, and duplicate candidates. No real customer or personal data is ever used, and fixtures are never written to databases or runtime logs.

## 12. Decisions and alternatives

| ID | Decision | Alternatives considered | Reason |
|---|---|---|---|
| **ADR-1** | **Backend-for-Frontend (BFF) with `HttpOnly` session cookie** holding PlayClay tokens in server memory. | Storing JWT/bearer token in browser `localStorage` or `sessionStorage`; keeping token only in Angular memory (lost on every refresh). | Directly reconciles `NFR4` (no token in browser storage, code, or logs) with `R11.AC1` (sessions work across page refreshes while expired tokens redirect to Sign in). |
| **ADR-2** | **Python 3.13 with FastAPI + Pydantic v2 + `httpx` + Mangum** as backend framework. | Flask; Django; raw AWS Lambda handlers without ASGI framework. | Satisfies Principles §2 (Python 3.13, Lambda-compatible where required), gives strict typed validation for PlayClay/AI contracts, async parallel calls for `<3s` performance, and clean OpenAPI specs. |
| **ADR-3** | **Session-scoped in-memory stores behind repository interfaces** (Deviation from `intent.md` §8 12-month durable audit log for localhost capstone demo). | MongoDB or PostgreSQL local database; local JSON files on disk. | Required by `.cursor/rules/project-principles.mdc` §1 & §3.6 (no persistent storage of session-scoped Real-Time data in MongoDB, files, or browser storage). Repository interfaces preserve `R6` and `LA-14` API/erasure semantics and allow swapping in durable storage if promoted beyond localhost demo. |
| **ADR-4** | **Localhost-only execution with GitHub Actions CI (no automated AWS/external CD)** (Deviation from `intent.md` §9 automated deploy to staging). | Automated deployment to AWS Lambda + S3/CloudFront staging environment. | Enforced by `.cursor/rules/project-principles.mdc` §6 & §7 ("Localhost only; GitHub Actions must not deploy to AWS or any external hosting provider"). Performance tests (`NFR1`/`NFR2`) will be validated on localhost during capstone demo until staging is approved. |
| **ADR-5** | **Adapter pattern for PlayClay APIs (`DATA_SOURCE_MODE=playclay\|Real-Time`) and AI Runtime (`AI_RUNTIME_MODE=bedrock\|stub`)**. | Hardcoding mock JSON inside controllers; calling external public LLM APIs directly. | Prevents inventing unconfirmed PlayClay endpoints (Principles §3.5), keeps `R16`/`R17` and `NFR3` intact while `Q4`/`Q7`/`Q8` are open, and guarantees deterministic CI + local demos. |
| **ADR-6** | **6 independent section endpoints** (`/analysis/sections/{section}`) backed by a shared per-lead `AnalysisCacheEntry` and a single structured AI call for the 3 AI sections. | Single monolithic `/analysis` endpoint; 3 separate LLM calls per lead. | Independent endpoints enforce true section-level isolation (`R1.AC2`) so one slow/failing section never blocks the other five, while a single cached AI call keeps latency, cost, and cross-section citations consistent. |

## 13. Rollout and rollback

- **Feature flags / environment toggles:**
  - `DATA_SOURCE_MODE`: `Real-Time` (default for local capstone demo) | `playclay` (enabled once PlayClay API docs/URLs are confirmed via Q7/Q8).
  - `AI_RUNTIME_MODE`: `stub` (default for CI/offline tests) | `approved_runtime` (enabled once AI runtime is confirmed via Q4/Q9).
  - `RULES_VERSION` (default `1.0.0`) and `PROMPT_VERSION` (default `1.0.0`) pinned via configuration.
- **Environments and promotion:**
  - **Localhost only** per `.cursor/rules/project-principles.mdc` §6.
  - Code promotion follows GitHub PR workflow (`feature/FD1-T*` → PR with `ai-assisted` label where applicable → GitHub Actions CI green with ≥90% coverage, lint, build, security checks → human reviewer approval → merge to `main`).
  - GitHub Actions runs **CI only** and never deploys to AWS or external hosting.
- **Rollback plan:**
  - Revert the offending PR on `main` via GitHub revert PR; rules (`rules/v1.0.0/`) and prompts (`prompts/lead-analysis/v1.0.0/`) are immutable versioned artifacts, allowing instant rollback by switching `RULES_VERSION` or `PROMPT_VERSION` env vars.
- **Monitoring after release (local demo verification):**
  - Verify `/api/v1/health`, structured console logs (correlation IDs, zero PII/tokens), cached page load timing (`<=3s`), and Zoho Projects acceptance criteria checklist before marking any `FD1-T*` task closed.

## 14. Risks and open questions

| # | Item | Owner | Status |
|---|---|---|---|
| **Q1** | What are the exact ICP criteria and match values for Fit (`R2`, `FD1-T6`)? | PO (Abdul Khadar Md) | Open (using training defaults until confirmed) |
| **Q2** | Which exact fields count towards data completeness, and what is the percentage formula (`R3b`, `FD1-T7`)? | PO (Abdul Khadar Md) | Open (using training defaults until confirmed) |
| **Q3** | What is the fixed approved list of Next Best Action options (`R6`, `FD1-T10`)? | PO (Abdul Khadar Md) | Open |
| **Q4** | What exact environment and AI runtime model/provider constitute the approved environment (`R4`/`NFR3`, `FD1-T13`, Principles §2 `AI Runtime: TBD`)? | PO / Sponsor | Open (proposed: Claude on Amazon Bedrock) |
| **Q5** | Is the 3-second page load (`NFR1`/`R8`, `FD1-T14`) a hard maximum or a percentile (e.g., p95)? | PO (Abdul Khadar Md) | Open |
| **Q6** | Do training defaults (`3s` load, `15m` refresh, `120` words AI summary, `14` days stalled threshold) stand as final acceptance thresholds (`FD1-T9`, `FD1-T11`, `FD1-T14`)? | PO (Abdul Khadar Md) | Open |
| **Q7** | What is the Authentication Service endpoint, credential payload format, and token lifetime (`R9`, `R11`, `FD1-T1`)? | Sponsor | Open |
| **Q8** | What are the exact Lead Information API and Activities API endpoints, response schemas, and timeout values (`R12`, `R14`, `R16`–`R18`, `FD1-T2`–`FD1-T4`)? | Sponsor | Open |
| **Q9** | What is the minimum key-field threshold `N` and confirmed checklist fields for `"limited data"` (`LA-12`, `FD1-T8`)? | PO | Open (proposed: role, company size, need, timeline, budget, decision maker) |
| **Q10** | What is the maximum allowed latency for on-demand **Refresh**, the triage owner for 1-click rep flags, and the AI accuracy target (`LA-14`, `FD1-T12`, `intent.md` §8)? | PO / Sponsor | Open |
| **Q11** | Confirm ADR-3 & ADR-4 deviations: are session-scoped in-memory stores (decisions/flags/audit) and localhost-only execution (no staging deploy) approved for Gate G3 demo sign-off? | Tech Lead (Abdul Khadar) / PO | Open |

## 15. Approval — Gate G3

| Role | Name | Decision | Date |
|---|---|---|---|
| Tech lead | Abdul Khadar | | |
| Security reviewer (if personal data or AI) | | | |

## 16. Change log

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 2026-12-16 | FDE Capstone Engineering Team | Initial complete design drafted from Zoho Projects `FDE_Capstone` (`FD1-T1`–`FD1-T14`), `requirements.md` v1.1, `intent.md`, and `.cursor/rules/project-principles.mdc` |
