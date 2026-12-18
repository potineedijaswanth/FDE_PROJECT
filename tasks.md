# Tasks — Lead Analysis (PlayClay)

<!--
SDD · Owner: Developer · Gate G4 (peer review on each task's PR)
Purpose: break the approved design into small, ordered tasks an agent can implement one at a time.
Rules:
  - Only start after design.md is approved (G3). design.md is still Draft; do not start implementation until Gate G3 is signed.
  - One task = one agent session = one branch = one PR. Aim for <= 1 day of work.
  - Every task names its requirement IDs and the tests that prove it.
  - Tests are written from acceptance criteria in requirements.md, not from the implementation.
  - Follow .cursor/rules/project-principles.mdc. Do not invent PlayClay endpoints, fields, or an AI runtime.
  - Real-Time lead and activity data stays in memory for the session. Do not write it to a database, files, browser storage, logs, or Git.
  - If a task reveals a spec gap: stop, update the spec, get it re-approved, then continue.
  - Zoho source: FDE_Capstone custom view
    https://projects.zoho.in/portal/focalcxmfde#zp/projects/489504000000088811/tasks/custom-view/489504000000028003/list
-->

| Field | Value |
|---|---|
| Spec ID | `SPEC-lead-analysis` |
| Design | `design.md` (v1.0, Draft — Gate G3 not yet approved) |
| Principles | `.cursor/rules/project-principles.mdc` |
| Zoho | [FDE_Capstone `FO-1`, view `489504000000028003`](https://projects.zoho.in/portal/focalcxmfde#zp/projects/489504000000088811/tasks/custom-view/489504000000028003/list) — epics E0–E4, tasks `FD1-T1`–`FD1-T14` |
| Owner | |
| Status | Draft |
| Version | 1.5 |
| Last updated | 2026-12-17 |

## 1. Task overview

Implementation order follows `design.md` dependencies. Zoho task IDs stay the story IDs. `IMPL-00` is a technical enabler required by the principles (repo layout, commands, CI) and is not a new product story.

| ID | Zoho / story | Task | Requirements | Depends on | Status | Branch |
|---|---|---|---|---|---|---|
| IMPL-00 | — | Scaffold Angular 20, FastAPI BFF, rules/prompts folders, and CI | Principles §2, §5, §6; NFR4 logging foundation | — | Not started | `feature/IMPL-00-scaffold` |
| IMPL-01 | `FD1-T1` / `LA-08` | Sign-in screen, PlayClay login service, HttpOnly session | R9, R10, R11, NFR4 | IMPL-00 | Not started | `feature/FD1-T1-sign-in` |
| IMPL-02 | `FD1-T4` / `LA-11` | PlayClay and Real-Time adapters with timeout and partial failure | R16, R17, R18, R16.AC2 | IMPL-01 | Not started | `feature/FD1-T4-api-error-handling` |
| IMPL-03 | `FD1-T2` / `LA-09` | Leads list screen and PlayClay leads list service | R12, R13 | IMPL-02 | Not started | `feature/FD1-T2-leads-list` |
| IMPL-04 | `FD1-T3` / `LA-10` | Read-only Lead Details screen, lead and activity services | R14, R15, R18.AC1 | IMPL-03 | Not started | `feature/FD1-T3-lead-details` |
| IMPL-05 | `FD1-T5` / `LA-01` | Analysis route with six independently loading sections | R1 | IMPL-04 | Not started | `feature/FD1-T5-analysis-page` |
| IMPL-06 | `FD1-T6` / `LA-02` | Versioned rules for Fit and Activity | R2 | IMPL-05 | Not started | `feature/FD1-T6-versioned-rules` |
| IMPL-07 | `FD1-T7` / `LA-03` | No activity yet and data completeness | R3a, R3b | IMPL-06 | Not started | `feature/FD1-T7-completeness` |
| IMPL-08 | `FD1-T8` / `LA-12` | Limited-data checklist and unverified activity sources | Intent §8 (`LA-12`) | IMPL-07 | Not started | `feature/FD1-T8-limited-data` |
| IMPL-09 | `FD1-T13` / `LA-06` | PII redaction gate before any model call | R4, NFR3 | IMPL-08 | Not started | `feature/FD1-T13-pii-gate` |
| IMPL-10 | `FD1-T14` / `LA-07` | In-memory analysis cache, 3s read, 15-minute freshness | R7, R8, NFR1, NFR2 | IMPL-06 | Not started | `feature/FD1-T14-analysis-cache` |
| IMPL-11 | `FD1-T9` / `LA-04` | Grounded AI summary with source links | R5 | IMPL-09, IMPL-10 | Not started | `feature/FD1-T9-ai-summary` |
| IMPL-12 | `FD1-T11` / `LA-13` | Grounded Risks and gaps | Intent §4 §5 (`LA-13`) | IMPL-11 | Not started | `feature/FD1-T11-risks-gaps` |
| IMPL-13 | `FD1-T10` / `LA-05` | Next best action and accept or dismiss logging | R6 | IMPL-11 | Not started | `feature/FD1-T10-next-best-action` |
| IMPL-14 | `FD1-T12` / `LA-14` | Refresh, generation metadata, statement flag, audit erasure | Intent §4 §8 (`LA-14`) | IMPL-11, IMPL-12, IMPL-13 | Not started | `feature/FD1-T12-refresh-audit` |

Status values: `Not started` · `In progress` · `In review` · `Done` · `Blocked`

`IMPL-10` can proceed in parallel with `IMPL-07`–`IMPL-09` after `IMPL-06`. AI sections stay blocked until the PII gate and cache exist. The current analysis page is described from IMPL-05 onward: Snapshot, Fit, and Activity are rules-based, and the three AI sections call the local server with the PII brief. That page does not yet include the cache.

Open questions in `design.md` §14 (Q1–Q11) stay open. Where a value is still a training default (ICP fields, completeness fields, action list, 120 words, 14 days, 3 seconds, 15 minutes, threshold N), implement the default behind configuration and do not treat it as a final business commitment.

## 2. Shared definition of done

Every task is done only when:

- [ ] Code follows `.cursor/rules/project-principles.mdc` and `design.md`
- [ ] Tests for every listed acceptance criterion pass locally
- [ ] Frontend lint (`npm run lint`) and backend lint (`ruff check .`) pass for touched code
- [ ] No secrets, tokens, or real personal data in code, tests, or fixtures
- [ ] Real-Time lead and activity data is in memory only
- [ ] PR uses the template in section 4 and references the Zoho task and requirement IDs
- [ ] Every AI-assisted PR is labelled `ai-assisted` and records the tool, the model, the spec task, and what the human changed
- [ ] A named human reviewer approves the PR (G4)
- [ ] The Zoho task is updated with the branch, PR, and any blocker
- [ ] `requirements.md` traceability is updated if a requirement mapping changed

## 3. Task details

### IMPL-00 — Repository scaffold and CI

| Field | Value |
|---|---|
| Zoho | None (technical enabler) |
| Requirements | Principles §2, §3.1, §5, §6; NFR4 log redaction foundation |
| Depends on | — |
| Design reference | `design.md` §4 repository layout, §9 secrets, §13 CI |
| Estimated size | M (≤ 1 day) |
| Branch | `feature/IMPL-00-scaffold` |

**Objective:** An empty Angular 20 app and a FastAPI app start locally, and GitHub Actions runs lint, tests, and the frontend build without deploying anywhere.

**Files likely touched:**
- `frontend/` Angular 20 workspace, ESLint, Prettier
- `backend/` FastAPI app, `requirements.txt`, Ruff config, `python -m` entry point
- `rules/v1.0.0/`, `prompts/lead-analysis/v1.0.0/` (placeholders only)
- `.github/workflows/ci.yml`
- `.gitignore` (exclude `.env` and session data)

**Implementation notes:**
- Layout matches `design.md` §4. Do not add MongoDB or any persistent store.
- CI checks out the repo, sets up Node.js and Python 3.13, installs dependencies, lints both apps, runs both test suites, builds the frontend, and compiles the backend. It does not deploy.
- Add a redacting logger that drops passwords, tokens, cookies, and lead records. No endpoints beyond a health check.

**Tests to add:**
- [ ] Backend health check returns success and logs do not contain a sample token
- [ ] CI workflow file contains the principles §6 steps and no deploy job

**Agent prompt:**
```
Implement IMPL-00 only, following .cursor/rules/project-principles.mdc and design.md §4 and §13.
Create the Angular 20 and FastAPI scaffold, Ruff, ESLint, Prettier, and a localhost-only GitHub Actions workflow.
Do not add product features, PlayClay URLs, or persistent storage.
```

---

### IMPL-01 — Sign in and session security

| Field | Value |
|---|---|
| Zoho | `FD1-T1` · story `LA-08` · epic E0 |
| Requirements | R9 (R9.AC1, R9.AC2), R10 (R10.AC1, R10.AC2), R11 (R11.AC1, R11.AC2), NFR4 (NFR4.AC1) |
| Depends on | IMPL-00 |
| Design reference | `design.md` §4 `SignInComponent`, `AuthGuard`, `AuthController`, `SessionStore`; §6 auth routes; ADR-1 |
| UI reference | Sign-in screen: heading "Hello again!", email and password fields, show/hide password, Forgot Password, Sign In |
| Service reference | `QA_PlayClay_Login_Service.docx` (QA / Dev, v1) — answers Q7 for the QA login contract |
| Estimated size | M (≤ 1 day) |
| Branch | `feature/FD1-T1-sign-in` |

**Objective:** The Sign in page matches the reference screen. The BFF calls the documented PlayClay login service, keeps the Cognito access token in server memory, and returns the rep to Sign in with no lead data when the session is missing or expired.

**Files likely touched:**
- `frontend/src/app/auth/` (`sign-in` component, template, styles, auth guard, auth interceptor)
- `backend/api/auth.py`, `backend/services/session_store.py`, `backend/adapters/playclay_auth.py`

#### UI implementation

Build a single centered Sign in view on a white page. Do not add a product logo, extra links, or a card chrome that is not on the reference screen.

| Region | Behaviour |
|---|---|
| Heading | "Hello again!" in bold dark navy |
| Subtitle | "Enter your username and password to log in." in gray |
| Email | Text input, placeholder "Email", rounded outline. Maps to PlayClay `userName`. Required. |
| Password | Password input, placeholder "Password", rounded outline, with a show/hide control. Default is hidden (slashed eye). Required. |
| Forgot Password? | Right-aligned, underlined, dark navy. Visible to match the screen. It does not call a service: password reset is not in R9–R11. Activating it leaves the rep on Sign in and does not reveal whether an account exists. |
| Sign In | Full-width gray button, white label "Sign In". Submits the form. |
| Errors | Inline, under the subtitle or above the button. Stay on this page. Never show lead data. |

Client rules:

- If email or password is empty, ask for both and do not call `POST /api/v1/auth/login` (R9.AC2).
- Wrong credentials: "Sign-in failed." Do not say whether the email or the password was wrong (R10.AC1).
- Login service down, non-success HTTP status, or timeout: "Sign-in is unavailable. Try again later." (R10.AC2).
- Do not write the email, password, or token into `localStorage`, `sessionStorage`, or a script-readable cookie (NFR4).

#### Service implementation

The Angular app talks only to the BFF. The BFF is the client of PlayClay login.

| Item | Contract |
|---|---|
| Upstream URL | `PLAYCLAY_AUTH_URL`. QA value from the service doc: `https://api.devfocal.net/dev/baton/auth/playclay/login/v1`. Read it from the environment. Do not hardcode credentials. |
| Upstream method | `POST` |
| Upstream headers | `Content-Type: application/json` and `Accept: application/json, text/plain, */*`. Do not send browser-only headers (`origin`, `referer`, `sec-*`, `user-agent`). |
| Upstream body | `userName` (email), `password` (Base64 of the password the rep typed), `isEncrypted: true`, `appName: "PlayClay"`, `channel: "Web"`. Base64 is encoding, not storage. Discard the password after the request is sent. |
| Success | HTTP 200 and body `statusCode` **1000**. `statusDescription` "Success" is informational. |
| Token | `cognitoToken` is the AWS Cognito access token. Store it only in `SessionStore`, keyed by the session id. Use it later as the rep's authorisation token. Never return it to the browser and never log it. |
| Profile kept in server memory | `externalId`, `userId`, `firstName`, `lastName`, `customerId`, `organizationId`, `active`. `active` must be 1. |
| Profile not stored or logged | `gender`, `age`, `designation`, `demographicProfile`, and the raw password. `userName` is not written to logs or browser storage. |
| BFF login | `POST /api/v1/auth/login` with `{ "username": "<email>", "password": "<plain>" }` from the SPA. On success set `la_session` as `HttpOnly; SameSite=Lax` and return `{ "authenticated": true }`. |
| Failed business code | HTTP 200 with `statusCode` other than 1000 is a failed sign-in (R10.AC1). The QA doc says those codes are still to be confirmed; do not invent meanings. Map all of them to the same neutral failure. |
| Unavailable | Connection error, timeout, or HTTP status other than 200 (R10.AC2). |
| Session | `GET /api/v1/auth/session` returns 200 only while the server session exists and has not expired. Otherwise 401. `POST /api/v1/auth/logout` deletes the server session and clears the cookie. |
| Local fixture mode | `DATA_SOURCE_MODE=synthetic` may authenticate against an in-memory fixture that returns the same response shape, with no real account. `DATA_SOURCE_MODE=playclay` must use the contract above. |

**Tests to add (from acceptance criteria):**
- [ ] R9.AC1 — a `statusCode` 1000 response stores `cognitoToken` on the server, sets an HttpOnly cookie, and allows the leads route
- [ ] R9.AC1 — outbound JSON uses `userName`, Base64 `password`, `isEncrypted: true`, `appName: "PlayClay"`, `channel: "Web"`, and the configured URL
- [ ] R9.AC2 — empty email or password makes no request to the BFF or to PlayClay
- [ ] R10.AC1 — HTTP 200 with a non-1000 `statusCode` stays on Sign in, shows "Sign-in failed.", and returns no lead data
- [ ] R10.AC2 — timeout or non-200 from the login service shows that sign-in is unavailable
- [ ] R11.AC1 — expired server session returns 401 and no lead payload
- [ ] R11.AC2 — calling the analysis API with no session returns 401
- [ ] NFR4.AC1 — SPA storage, the login JSON to the browser, and logs contain no password, no `cognitoToken`, and no `gender`
- [ ] UI — heading, subtitle, Email, Password with hidden-by-default toggle, Forgot Password (no service call), and Sign In match the reference screen

**Agent prompt:**
```
Implement IMPL-01 only, following .cursor/rules/project-principles.mdc, design.md ADR-1, and tasks.md IMPL-01.
Match the Sign in screen (Hello again!, Email, Password with show/hide, Forgot Password with no API, Sign In).
Call PlayClay login only from the BFF using PLAYCLAY_AUTH_URL and the QA contract: POST JSON with userName, Base64 password, isEncrypted true, appName PlayClay, channel Web.
Treat statusCode 1000 as success. Keep cognitoToken in server memory behind an HttpOnly cookie.
Write the listed tests first. Do not log or store the password, token, or gender.
```

---

### IMPL-02 — PlayClay adapters and service errors

| Field | Value |
|---|---|
| Zoho | `FD1-T4` · story `LA-11` · epic E0 |
| Requirements | R16 (R16.AC1, R16.AC2), R17 (R17.AC1), R18 (R18.AC1, R18.AC2) |
| Depends on | IMPL-01 |
| Design reference | `design.md` §4 adapters, §6 lead and activity routes, ADR-5 |
| Estimated size | M (≤ 1 day) |
| Branch | `feature/FD1-T4-api-error-handling` |

**Objective:** Lead data is requested only from the Lead Information adapter and activity data only from the Activities adapter, each with the rep's token, and a failed dependency is reported without invented data.

**Files likely touched:**
- `backend/adapters/leads.py`, `backend/adapters/activities.py`, `backend/adapters/synthetic.py`
- `backend/api/leads.py`

**Implementation notes:**
- `DATA_SOURCE_MODE=synthetic` serves session-scoped Real-Time fixtures. `playclay` mode reads base URLs and timeout from environment variables. The leads list URL and query are specified in IMPL-03; do not invent other PlayClay paths.
- A rejected token follows R11 (R16.AC2).
- Lead success plus activity failure returns the lead and an activity error (R18.AC1). Lead failure returns no lead list (R18.AC2).

**Tests to add:**
- [ ] R16.AC1 — lead request goes to the lead adapter and includes the session token
- [ ] R16.AC2 — token rejected by the lead adapter returns 401
- [ ] R17.AC1 — activity request goes to the activities adapter and includes the token
- [ ] R18.AC1 — activity failure still returns lead fields and an activity error
- [ ] R18.AC2 — lead adapter failure returns an error and an empty lead list

---

### IMPL-03 — Leads list

| Field | Value |
|---|---|
| Zoho | `FD1-T2` · story `LA-09` · epic E0 |
| Requirements | R12 (R12.AC1–AC4), R13 (R13.AC1), R18.AC2 |
| Depends on | IMPL-02 |
| Design reference | `design.md` §4 `LeadsListComponent`; §6 `GET /api/v1/leads` |
| UI reference | Leads list screen: "List of Leads" with count, name and company search, table, status chips, pagination |
| Service reference | `PlayClay_Leads_List_API_Service.docx` (QA / DEV) |
| Estimated size | M (≤ 1 day) |
| Branch | `feature/FD1-T2-leads-list` |

**Objective:** A signed-in rep sees the leads returned for their organisation and token, laid out like the reference list, and selecting a row opens Lead Details. The list is read from the documented PlayClay leads API. No lead is created or changed.

**Files likely touched:**
- `frontend/src/app/leads/`
- `backend/adapters/playclay_leads.py`, `backend/api/leads.py`

#### UI implementation

Light gray page, white table card. Show only leads in the API `records` array (R12.AC4).

| Region | Behaviour |
|---|---|
| Title | "List of Leads" with the response `total` in a count pill. |
| Create Lead, Upload Leads | Visible to match the screen. They do not call a service. Creating or uploading leads is out of scope (read-only app). |
| Columns | Visible. It only shows or hides table columns in the page. It does not call a service. |
| Search | "Enter the Name" and "Enter the Company", plus a search control. The documented query string has no name or company parameter, so do not invent one. Filter the records already returned for the current page. |
| Table | Checkbox column is visual only (no assignment). Columns: Name, Company, Email, Phone, Enquiry source, Lead status, Lead owner, Created date. Row overflow menu does not edit, convert, or delete. |
| Status | `lead_status` as a chip. Use the reference colours for New, Working, and Contacted. Any other status is plain text. |
| Empty cell | A missing value is blank. Do not invent a name, company, source, owner, or date (R12.AC3). |
| Empty list | `records` empty shows "No leads to show" (R12.AC2). |
| Load failure | "Leads could not be loaded" and no rows (R18.AC2). |
| Pagination | Page size 30. Show the current page, neighbour pages, first, previous, next, and last, plus "n of N pages (limit items)". |
| Row open | Selecting the lead name opens `/leads/{id}` using `_id` (R13.AC1). |
| Sparkle control | Not part of this task. |

Column mapping from each record:

| Column | Source field |
|---|---|
| Name | `lead_name`. If that is empty, join `first_name` and `last_name`. |
| Company | `company` |
| Email | `email` (show to the signed-in rep; do not log it) |
| Phone | `phone` if present, otherwise `mobile_phone`. Always display as text. |
| Enquiry source | `enquiry_source`. If empty, `lead_source`. This is the R12 source column. |
| Lead status | `lead_status` |
| Lead owner | First `owner[].owner_name`. If `owner` is empty, `ownerName`. |
| Created date | `created_date` |

#### Service implementation

The Angular app calls `GET /api/v1/leads?offset=&limit=`. The BFF calls PlayClay with the session `cognitoToken` and `organizationId` from IMPL-01.

| Item | Contract |
|---|---|
| Upstream URL | `PLAYCLAY_LEADS_URL`. QA / DEV value: `https://ycf2a8ddeg.execute-api.ap-south-1.amazonaws.com/dev/playclay/leads`. Read it from the environment. |
| Method | `GET`. No body. |
| Query | `orgId` from the server session (never a hard-coded id), `offset` (page start; first page is 0), `limit` 30, `includeTotal=true`. Send `leadStage`, `enquiryCategory`, `enquirySource`, `leadStatus`, `startDate`, and `endDate` as empty until a filter is specified. Do not add name or company parameters. |
| Headers | `Accept: application/json, text/plain, */*` and `Content-Type: application/json`. `Authorization` is the raw `cognitoToken` with no `Bearer` prefix, matching the captured QA call. Do not send `origin`, `referer`, or `sec-*`. Do not log the token. |
| Success | HTTP 200 and `statusCode` 1000. Read `records` and `total`. |
| BFF record | Return only the fields the table needs: `id` (`_id`), `name`, `company`, `email`, `phone`, `source`, `status`, `owner`, `createdDate`. Drop `gender` and every other unused field. Do not log email, phone, or the raw record. |
| Failure | Non-200, timeout, or `statusCode` other than 1000: no rows and the R18.AC2 message. A rejected token still follows R11 (401 to Sign in). |
| Pagination | Next page uses `offset + limit`. Page count is `ceil(total / limit)`. |
| Fixture mode | `DATA_SOURCE_MODE=synthetic` returns the same BFF shape from memory, including a `total` and a short `records` list. No real customer data. |

**Tests to add:**
- [ ] R12.AC1 — each record shows name, company, status, source, owner, and created date, plus email and phone when present
- [ ] R12.AC2 — `records: []` shows "No leads to show"
- [ ] R12.AC3 — a null company, source, owner, or date is an empty cell
- [ ] R12.AC4 — a lead that is not in `records` is not rendered
- [ ] R13.AC1 — choosing a row opens `/leads/{_id}`
- [ ] R18.AC2 — a non-1000 or failed leads call shows "Leads could not be loaded" and lists nobody
- [ ] Request uses session `orgId`, `offset`, `limit=30`, `includeTotal=true`, and `Authorization` equal to the stored token with no `Bearer` prefix
- [ ] Name and company search does not add undocumented query parameters
- [ ] Create Lead and Upload Leads make no HTTP request
- [ ] Logs and the dropped payload contain no token, email, phone, or gender

**Agent prompt:**
```
Implement IMPL-03 only, following .cursor/rules/project-principles.mdc and tasks.md IMPL-03.
Match the leads list screen. Create Lead and Upload Leads are visible and do not call a service.
GET PlayClay /dev/playclay/leads from the BFF only, using PLAYCLAY_LEADS_URL, session orgId, offset, limit 30, includeTotal true, and Authorization set to the raw cognitoToken.
Map records to the table. Empty fields stay blank. statusCode 1000 is success.
Write the listed tests first. Do not log the token, email, phone, or gender.
```

---

### IMPL-04 — Read-only Lead Details

| Field | Value |
|---|---|
| Zoho | `FD1-T3` · story `LA-10` · epic E0 |
| Requirements | R14 (R14.AC1–AC3), R15 (R15.AC1), R18.AC1 |
| Depends on | IMPL-03 |
| Design reference | `design.md` §4 `LeadDetailsComponent`; §6 lead and activity routes |
| UI reference | Lead details screen: breadcrumb, identity, owner, status, metric cards, About, timeline |
| Service reference | `PlayClay_Lead_Details_Service.docx` and `PlayClay_Activity_Service.docx` (QA / Dev) |
| Estimated size | M (≤ 1 day) |
| Branch | `feature/FD1-T3-lead-details` |

**Objective:** Lead Details shows one lead and its activity history from the documented PlayClay services, in a read-only layout based on the reference screen, with **Analyse lead**. A missing or unreturned lead shows no lead data.

**Files likely touched:**
- `frontend/src/app/lead-details/`
- `backend/adapters/playclay_leads.py`, `backend/adapters/playclay_activities.py`
- `backend/api/leads.py`

#### UI implementation

The reference screen is the PlayClay lead page. This app copies the read-only information layout and does not copy the write actions.

| Region | Behaviour |
|---|---|
| Breadcrumb | "Leads" returns to `/leads`. The current crumb is `lead_name`. |
| Identity | Initials, `lead_name`, `lead_status` chip, and `company`. Empty company stays blank. |
| Owner | `owner[0].owner_name`. If `owner` is empty, leave the owner blank. |
| Action | **Analyse lead** links to `/leads/{id}/analysis`. |
| Omitted controls | No Edit, Log activity, New quote, Convert, or stage-change buttons (R14.AC2). The reference pipeline (New, Open, Working, Converted, Not Converted) is not a control. Show the current `lead_status` only. |
| Status card | `lead_status`. If `lead_source` is empty, show "No source set". |
| Days as lead | Whole days from `created_date` to today. If `created_date` is missing, show blank, not zero. |
| Expected revenue | The lead-details contract has no revenue field. Show "Not set". Do not invent a value. |
| Open activities | Count of activity `records` returned for this lead. If the activity call fails, show the activity error instead of a count. |
| Last activity | The newest activity row that has a date field. If none do, show the first returned record's title, or "No activity" when the list is empty. |
| About | Company and created date. Empty values stay empty. "Show empty fields" only reveals blank About rows already on the record. It does not edit them. |
| Timeline | Read-only list. Empty `records` says there is no activity (R14.AC3). |
| Next up | Not in either service contract. Do not add it. |
| Unavailable lead | "The lead is not available" and no name, company, owner, or activities (R15.AC1). |

Activity rows use only fields that are actually on each object. The activity response schema is not confirmed. Prefer, when present and non-empty: a title (`subject`, `title`, or `activity_type`), a date (`created_date`, `date`, or `activity_date`), and a short text (`description` or `notes`). If none of those exist, show "Activity" and do not dump the raw object, email, or phone.

#### Service implementation

Both calls use the session `organizationId` and the raw `cognitoToken` from IMPL-01. The browser never calls PlayClay.

**Lead**

| Item | Contract |
|---|---|
| Upstream | `GET` `PLAYCLAY_LEADS_URL` (same QA/DEV URL as IMPL-03) |
| Query | `orgId`, `offset=0`, `limit=1`, `leadId` = the route id (`_id`) |
| Headers | `Content-Type: application/json`. `Authorization` is the raw token, no `Bearer` prefix. |
| Success | HTTP 200, `statusCode` 1000, and `records` contains one object whose `_id` equals `leadId`. |
| Not available | HTTP 200 with `statusCode` other than 1000, or `records` empty, or the returned `_id` does not match. Show no lead data. Failure codes are still unconfirmed, so do not invent a 403 versus 404 meaning. A rejected token still follows R11. |

**Activities**

| Item | Contract |
|---|---|
| Upstream | `GET` `PLAYCLAY_ACTIVITY_URL`. QA/DEV value: `https://ycf2a8ddeg.execute-api.ap-south-1.amazonaws.com/dev/playclay/activity` |
| Query | `orgId`, `leadId`, `offset=0`, `limit=100`, `includeTotal=true` |
| Headers | Same as the lead call. The activity doc marks headers as expected, not captured. |
| Success | HTTP 200 and `statusCode` 1000. Read `records`. Read `total` only if that field is present. |
| Empty | `records` empty or missing on success: the history says there is no activity. The lead fields stay. |
| Failure | Timeout, non-200, or `statusCode` other than 1000: keep the lead fields and show "Activity could not be loaded" (R18.AC1). Do not invent activities. |
| Paging | One page of 100 is enough for this task. Do not loop further pages until `total` is confirmed. |

Do not log the token, email, phone, `userEmail`, or `owner_username`. Do not return those owner login values to the browser; return `owner_name` only.

**Tests to add:**
- [ ] R14.AC1 — a `statusCode` 1000 lead record shows name, company, status, owner, created date, the activity list, and Analyse lead
- [ ] R14.AC1 — the lead request uses `orgId`, `offset=0`, `limit=1`, `leadId`, and `Authorization` equal to the raw session token
- [ ] R14.AC1 — the activity request uses `PLAYCLAY_ACTIVITY_URL` with `orgId`, `leadId`, `offset=0`, `limit=100`, and `includeTotal=true`
- [ ] R14.AC2 — the page has no Edit, Log activity, New quote, or Convert control
- [ ] R14.AC3 — an empty activity `records` array says there is no activity
- [ ] R15.AC1 — a non-1000 lead response, or empty `records`, shows "The lead is not available" and no lead fields
- [ ] R18.AC1 — activity failure still shows the lead fields and says activity could not be loaded
- [ ] Logs and the browser payload contain no token, email, phone, or owner username

**Agent prompt:**
```
Implement IMPL-04 only, following .cursor/rules/project-principles.mdc and tasks.md IMPL-04.
Build the read-only lead details layout from the reference screen. Include Analyse lead.
Do not add Edit, Log activity, New quote, Convert, or a status-change control.
GET one lead with leadId, limit 1, and GET activities from PLAYCLAY_ACTIVITY_URL.
Authorization is the raw cognitoToken. statusCode 1000 is success.
Empty or failed lead results show no lead data. A failed activity call keeps the lead and says activity could not be loaded.
Write the listed tests first. Do not log the token, email, phone, or owner username.
```

---

### IMPL-05 — Lead Analysis page shell

| Field | Value |
|---|---|
| Zoho | `FD1-T5` · story `LA-01` · epic E1 |
| Requirements | R1 (R1.AC1–AC3) |
| Depends on | IMPL-04 |
| Design reference | `design.md` §4 `LeadAnalysisPageComponent`; §6 section endpoints; ADR-6 |
| Estimated size | M (≤ 1 day) |
| Branch | `feature/FD1-T5-analysis-page` |

**Objective:** Analyse lead opens `/leads/{id}/analysis` and the six sections load on their own, so one empty or failed section does not hide the others.

**Files likely touched:**
- `frontend/src/app/analysis/`
- `frontend/src/app/core/lead-session.ts` (in-memory handoff from Lead Details)
- `backend/ai_server.py` (local OpenAI call for the three AI sections)
- `frontend/proxy.conf.js` (`/api/analysis` to `http://127.0.0.1:4310`)

#### Page context

**Analyse lead** on Lead Details opens `/leads/{id}/analysis` with the lead already loaded. The handoff is router state plus the in-memory `LeadSession`. Do not write the lead to browser storage, files, logs, or a database. A direct URL still requires a signed-in session and loads the lead through the lead service. Logout clears the session map.

| Region | Behaviour |
|---|---|
| Breadcrumb | Leads / the lead (`company`, or `name` when company is empty) / Analysis. |
| Title | `Lead analysis · {name}, {company}` when company is present. |
| Meta | Rules version `v1.0.0`, the computed time, and **Back to lead details**. |
| Unavailable lead | "The lead is not available" and no section body (R1.AC3). |
| Section headers | Stay **Snapshot**, **Fit**, **Activity**, **AI summary**, **Risks and gaps**, and **Next best action**. They do not change while data is loading. |
| Rules sections | Snapshot, Fit, and Activity are computed in the browser from `rules-v1.ts`. They do not call a model. |
| AI sections | One `POST /api/analysis/ai` fills AI summary, Risks and gaps, and Next best action. While that call is in flight, each body shows a spinner and `Generating {section header}`: "Generating AI summary", "Generating Risks and gaps", "Generating Next best action". |
| AI failure | "AI summary could not be generated.", "Risks and gaps could not be generated.", or "Next best action could not be generated." Do not fill the gap with invented text. |
| Independence | Activity failure shows "No data is available" and the other sections remain (R1.AC2). An empty activity list shows "No activity yet". |
| Model label | Do not show "Generated by gpt-5.1" or any model name on the page. |

Snapshot, Fit, and Activity behaviour is specified in IMPL-06 and IMPL-07. The OpenAI brief, summary, risks, and next action are specified in IMPL-09, IMPL-11, IMPL-12, and IMPL-13. The current page does not include the limited-data checklist (IMPL-08), the analysis cache (IMPL-10), or refresh, flag, and audit erasure (IMPL-14).

**Implementation notes:**
- A section with no data says so (R1.AC2).
- Direct navigation without a session is already covered by IMPL-01; this task must not bypass the auth guard.

**Tests to add:**
- [ ] R1.AC1 — Analyse lead opens `/leads/L/analysis` with all six section slots
- [ ] R1.AC2 — one `no_data` section leaves the other five rendered
- [ ] R1.AC3 — a lead not returned for the rep yields no analysis body

---

### IMPL-06 — Versioned Fit and Activity rules

| Field | Value |
|---|---|
| Zoho | `FD1-T6` · story `LA-02` · epic E2 |
| Requirements | R2 (R2.AC1–AC3) |
| Depends on | IMPL-05 |
| Design reference | `design.md` §4 `VersionedRulesEngine`; §5 `FitAssessment`, `ActivityAssessment` |
| Estimated size | M (≤ 1 day) |
| Branch | `feature/FD1-T6-versioned-rules` |

**Objective:** Fit and Activity are computed only by versioned rules, the page shows that version, and the same inputs always produce the same result.

**Files likely touched:**
- `rules/v1.0.0/`
- `backend/services/rules_engine.py`
- Fit and Activity section components

**Implementation notes:**
- No model call on Fit or Activity.
- Rules live in `frontend/src/app/analysis/rules-v1.ts` as `v1.0.0`. The page shows that version on the header and on Fit and Activity.
- An empty criterion is **Not available**, shows "—", and is left out of the score (R2.AC3). A value that is not listed is **No match**. A slash in a listed value means alternatives (`Open/New`, `CIO/IT Head`, `Wholesale/distribution`). Match is exact and case-insensitive, not a substring.
- Score = earned points / assessed weight. Match = 1, Partial match = 0.5, No match = 0. Bands: 70% or more **Strong fit**, 40–69% **Medium fit**, below 40% **Weak fit**. Fewer than three criteria with data shows "Not enough data to assess fit" and no percentage.
- Fit columns: ICP criterion, Lead value, Weight, Points, Result.
- Field mapping: Industry ← `industry`. Buyer role ← `title`, then `job_title`, then `designation`. Lead source ← `lead_source` only. Engagement status ← lead status. Lead rating ← `rating` or `lead_rating`.
- ICP weights and listed values, from the ICP rules document:

| Criterion | Weight | Match | Partial | No match |
|---|---|---|---|---|
| Industry | 25 | Wholesale/distribution, Manufacturing, Professional services, Financial services, Technology | Retail, Healthcare, Education | Government, Non-profit, Personal/individual |
| Buyer role | 25 | Owner, CEO, Director, VP, Head of Sales, CIO/IT Head | Sales Manager, IT Manager, Operations Manager | Executive, Intern, Student, Consultant |
| Lead source | 20 | Referral, Partner, Demo request | Webinar, Trade show, Web form | Purchased list, Cold call |
| Engagement status | 15 | Working, Contacted | Open/New | Unqualified, Not interested |
| Lead rating | 15 | Hot | Warm | Cold |

- Activity uses the same rules version. It shows the count of activities in the last 30 days, days since the newest dated activity, and engagement **Warm** when that activity is within 14 days, otherwise **Cool**. The timeline lists each activity title and date. An activity within 14 days is marked recent. A missing title is shown as "Activity".
- Worked example: Manufacturing (Match 25), Sales Manager (Partial 12.5), Webinar (Partial 10), Working (Match 15), empty rating left out → 62.5/85 = 73.5% Strong fit, with "Lead rating: Not available".

**Tests to add:**
- [ ] R2.AC1 — Fit and Activity for lead L are produced by rules version V and V is in the response
- [ ] R2.AC2 — two runs with the same input and version match
- [ ] R2.AC3 — a criterion PlayClay does not provide is "Not available"

---

### IMPL-07 — Missing activity and data completeness

| Field | Value |
|---|---|
| Zoho | `FD1-T7` · story `LA-03` · epic E2 |
| Requirements | R3a (R3a.AC1, R3a.AC2), R3b (R3b.AC1–AC3) |
| Depends on | IMPL-06 |
| Design reference | `design.md` §5 `SnapshotAssessment`; §8 missing-data rows |
| Estimated size | S (≤ 1 day) |
| Branch | `feature/FD1-T7-completeness` |

**Objective:** A lead with no activity shows "No activity yet", and missing completeness fields produce a percentage below 100% with those fields named.

**Files likely touched:**
- `backend/services/rules_engine.py` (snapshot and activity empty state)
- Snapshot and Activity section components

**Implementation notes:**
- Completeness uses only Email, Enquiry Source, Rating, Company Name, and Status. Enquiry Source is `enquiry_source` only. Do not count `lead_source` here; that field is the ICP Lead source.
- The Snapshot body lists those five fields. An empty field is labelled Missing and is not given a placeholder value (R3b.AC3).
- Completeness is filled fields / 5. The page shows the percentage, "Missing: {names}" or "All tracked fields are filled", and "{filled} of {total} completeness fields filled".
- "No activity yet" is shown only when the activity call succeeded and the list is empty (R3a.AC2). A failed activity call is "No data is available", not "No activity yet".

**Tests to add:**
- [ ] R3a.AC1 — no activities shows "No activity yet"
- [ ] R3a.AC2 — one activity does not show "No activity yet"
- [ ] R3b.AC1 — one missing completeness field shows a percentage below 100% and names the field
- [ ] R3b.AC2 — every completeness field filled shows 100%
- [ ] R3b.AC3 — a missing field is not given a placeholder value

---

### IMPL-08 — Limited data and unverified sources

| Field | Value |
|---|---|
| Zoho | `FD1-T8` · story `LA-12` · epic E2 |
| Requirements | LA12.AC1, LA12.AC2, LA12.AC3 (intent §8; acceptance text on Zoho `FD1-T8`) |
| Depends on | IMPL-07 |
| Design reference | `design.md` §4 `SparseDataGate`, `ActivitySourceFilter`; §7 guardrails |
| Estimated size | M (≤ 1 day) |
| Branch | `feature/FD1-T8-limited-data` |

**Objective:** Sparse leads show a limited-data label and a first-contact checklist instead of speculative AI text, and unverified activities stay visible with a warning but never enter AI input.

**Files likely touched:**
- `backend/services/sparse_data.py`, `backend/services/activity_source_filter.py`
- Analysis page banner components

**Implementation notes:**
- Proposed checklist fields: role, company size, need, timeline, budget, decision maker. Threshold N stays configurable (Q9).
- When the gate trips, AI section endpoints return `limited_data` and do not call the model.

**Tests to add:**
- [ ] LA12.AC1 — fewer than N key fields, or no approved activity, sets limited data and lists empty key fields, with no AI text
- [ ] LA12.AC2 — an unverified activity is visible and the page warns that the lead may already have been contacted
- [ ] LA12.AC3 — unverified activities are absent from the AI payload builder

---

### IMPL-09 — PII redaction gate

| Field | Value |
|---|---|
| Zoho | `FD1-T13` · story `LA-06` · epic E4 |
| Requirements | NFR3 (NFR3.AC1), R4 |
| Depends on | IMPL-08 |
| Design reference | `design.md` §4 `PiiRedactionGate`; §7 input; §9 |
| Estimated size | M (≤ 1 day) |
| Branch | `feature/FD1-T13-pii-gate` |

**Objective:** Anything sent toward an AI runtime excludes name, email, phone, IP address, gender, and job title together with company.

**Files likely touched:**
- `backend/services/pii_redaction.py`
- `backend/tests/` outbound payload assertion

**Implementation notes:**
- The analysis page sends one brief to the local AI server. The brief may include status, enquiry source, lead source, industry, buyer role, rating, `ownerPresent` as a boolean, completeness counts and missing labels, fit rows, and scrubbed activity titles and dates.
- The brief must not include name, email, phone, company, or owner name. The server also drops those keys and strips email and phone patterns before the model call and again on the response.
- A summary, risk, or next-action reason that still contains a name, email, phone, company, owner name, or an email or phone pattern is dropped entirely. Do not leave a scrubbed fragment.
- The OpenAI key stays in `.env` as `OPENAI_API_KEY`. The browser never receives it, and it is not logged.

**Tests to add:**
- [ ] NFR3.AC1 — a fixture lead containing every personal-data field produces an outbound payload with none of those fields
- [ ] Gate blocks a payload that still contains an email address

---

### IMPL-10 — Analysis cache and freshness

| Field | Value |
|---|---|
| Zoho | `FD1-T14` · story `LA-07` · epic E4 |
| Requirements | NFR1 (NFR1.AC1), NFR2 (NFR2.AC1), R7, R8 |
| Depends on | IMPL-06 |
| Design reference | `design.md` §4 `AnalysisCacheService`; §10; ADR-3 |
| Estimated size | M (≤ 1 day) |
| Branch | `feature/FD1-T14-analysis-cache` |

**Objective:** A cached analysis is what the page reads, and a lead or activity change is visible within 15 minutes without writing the cache to disk.

**Files likely touched:**
- `backend/services/analysis_cache.py`

**Implementation notes:**
- In-memory TTL only. Clear the entry on logout and on lead erasure (erasure endpoint is finished in IMPL-14).
- Fingerprint lead and activity inputs. A change marks the entry stale; the next read after the freshness window returns the new result.
- 3 seconds and 15 minutes are training defaults (Q5, Q6). Assert them as configured limits in tests, not as production SLOs.
- Per-lead lock so two refreshes do not overwrite each other.

**Tests to add:**
- [ ] NFR1.AC1 — a cache hit returns section payloads without recomputing rules, and the handler completes inside the configured 3-second limit under the local test
- [ ] NFR2.AC1 — after the source fingerprint changes, a read at or after the configured 15-minute mark returns the new assessment
- [ ] Cache objects are not written to a file or database

---

### IMPL-11 — Grounded AI summary

| Field | Value |
|---|---|
| Zoho | `FD1-T9` · story `LA-04` · epic E3 |
| Requirements | R5 (R5.AC1–AC3) |
| Depends on | IMPL-09, IMPL-10 |
| Design reference | `design.md` §7 AI summary; §6 `ai_summary` section |
| Estimated size | M (≤ 1 day) |
| Branch | `feature/FD1-T9-ai-summary` |

**Objective:** The AI summary states only facts from the lead's data, and every shown statement links to a PlayClay field or activity.

**Files likely touched:**
- `prompts/lead-analysis/v1.0.0/`
- `backend/services/ai_orchestrator.py`, `backend/services/citation_validator.py`
- `backend/adapters/ai_runtime.py` (stub)
- AI summary section component

**Implementation notes:**
- The local server is `backend/ai_server.py` on `127.0.0.1:4310`. The Angular dev server proxies `POST /api/analysis/ai` to it. `OPENAI_MODEL` in `.env` is `gpt-5.1`. `gpt-5` (GPT-5.0) was shut down on 11 December 2026, so the page does not call it.
- The summary is one precise paragraph about the lead, not a field-by-field list. Do not write lines such as "Status is", "Industry is", "Rating is", or "Source is". A returned list of field statements is not shown.
- 120 words is a hard rule (`SUMMARY_MAX_WORDS`). Count words, not characters. Do not pad the text to reach 120 words. Text past 120 words is cut on a word boundary before display. The body shows `{words} / 120 words` and one source.
- The source must be exactly one of: Lead fields, Fit, Activity, Completeness. A summary with no allowed source is not shown (R5.AC2).
- The model may use only facts in the brief. Do not infer intent, authority, or business impact (R5.AC3).
- The section header stays "AI summary". The AI-generated badge and the 120-word rule note stay in the header. The body does not name the model.

**Tests to add:**
- [ ] R5.AC1 — every shown statement has a source link to a field or activity of lead L
- [ ] R5.AC2 — a statement that cannot be linked is not in the response
- [ ] R5.AC3 — a fact absent from the input is not in the summary
- [ ] Stub payload is passed through the PII gate before use

---

### IMPL-12 — Risks and gaps

| Field | Value |
|---|---|
| Zoho | `FD1-T11` · story `LA-13` · epic E3 |
| Requirements | LA13.AC1, LA13.AC2, LA13.AC3 (Zoho `FD1-T11`) |
| Depends on | IMPL-11 |
| Design reference | `design.md` §7 risks and gaps; §6 `risks_gaps` |
| Estimated size | S (≤ 1 day) |
| Branch | `feature/FD1-T11-risks-gaps` |

**Objective:** Risks and gaps lists missing data, no owner, stalled engagement, and possible duplicates, each with a source link, or says none were identified.

**Files likely touched:**
- Risks section of the orchestrator output schema
- Risks and gaps section component

**Implementation notes:**
- Risks come from the same OpenAI response as the summary. Each item has a title, a detail, and a tone of `warn` or `info`.
- The header stays "Risks and gaps". While the call is in flight, the body says "Generating Risks and gaps" with a spinner.
- An item whose title or detail contains a blocked personal value is dropped. An empty result says "No data is available" and leaves the other sections visible.
- The section header stays visible during loading. Do not replace it with "Generating".

**Tests to add:**
- [ ] LA13.AC1 — missing fields, no owner, stalled activity, and a duplicate candidate each appear with a source link
- [ ] LA13.AC2 — an unlinked risk statement is omitted
- [ ] LA13.AC3 — no identified risks shows that none were identified

---

### IMPL-13 — Next best action decision

| Field | Value |
|---|---|
| Zoho | `FD1-T10` · story `LA-05` · epic E3 |
| Requirements | R6 (R6.AC1–AC3) |
| Depends on | IMPL-11 |
| Design reference | `design.md` §6 decision route; §5 `ActionDecisionRecord` |
| Estimated size | M (≤ 1 day) |
| Branch | `feature/FD1-T10-next-best-action` |

**Objective:** The page shows one recommended step from a fixed list with a sourced reason, and Accept or Dismiss is stored with the rep, lead, action, and timestamp.

**Files likely touched:**
- `backend/api/decisions.py`, `backend/services/decision_store.py`
- Next best action section component

**Implementation notes:**
- The action must be exactly one of: Book a discovery call, Make first contact, Re-engage the lead, Confirm missing profile fields. Any other action is not shown.
- The reason must cite a fact from the brief and must not contain a name, email, phone, company, or owner name. Do not generate an email body or a call script.
- The header stays "Next best action". While the call is in flight, the body says "Generating Next best action" with a spinner.
- Accept and Dismiss are recorded in the in-memory `LeadSession` for that lead. The page shows Accepted or Dismissed. Logout clears the decision with the rest of the session. Do not write it to browser storage or a database.

**Tests to add:**
- [ ] R6.AC1 — Accept stores Accepted with rep, lead L, action, and timestamp
- [ ] R6.AC2 — Dismiss stores Dismissed with the same fields
- [ ] R6.AC3 — a store failure tells the rep the decision was not saved
- [ ] Response reason text contains no email body or call script

---

### IMPL-14 — Refresh, flags, and audit erasure

| Field | Value |
|---|---|
| Zoho | `FD1-T12` · story `LA-14` · epic E3 |
| Requirements | LA14.AC1–AC4 (Zoho `FD1-T12`) |
| Depends on | IMPL-11, IMPL-12, IMPL-13 |
| Design reference | `design.md` §6 refresh, flag, and erase routes; §5 `AiAuditRecord` |
| Estimated size | M (≤ 1 day) |
| Branch | `feature/FD1-T12-refresh-audit` |

**Objective:** The page shows when the analysis was generated and which rules version was used, Refresh rebuilds it, a rep can flag a statement once, and deleting the lead removes its audit data.

**Files likely touched:**
- `backend/api/analysis.py` refresh and flag routes
- `backend/services/audit_store.py`
- Analysis header and flag control

**Implementation notes:**
- Audit records hold input record ids, rules version, model version, timestamp, and flags. They stay in memory for the localhost demo (ADR-3). Do not add a 12-month database in this task.
- Erasure deletes cache, decisions, flags, and audit rows for that lead.
- On-demand refresh reuses the per-lead lock from IMPL-10. Max refresh time is still Q10; surface a timeout error rather than inventing a number as a commitment.

**Tests to add:**
- [ ] LA14.AC1 — meta shows `generated_at` and `rules_version`; Refresh updates `generated_at`
- [ ] LA14.AC2 — one flag stores rep, lead, statement id, and timestamp
- [ ] LA14.AC3 — a completed generation writes an audit record with input refs, rules version, model version, and timestamp
- [ ] LA14.AC4 — lead erasure removes cache, decisions, flags, and audit records for that lead

## 4. PR description template

```
## <IMPL-ID>: <title>
Zoho: <FD1-T#> · Story: <LA-##> · Requirements: <R-IDs>
What: <summary of the change>
Tests: <number added / updated, all passing>
AI-assisted: yes | no
Tool: <Cursor, Claude Code, ...>
Model: <model that drafted the change>
Spec task: tasks.md#<IMPL-ID>
Human changes: <what the developer changed or fixed>
Reviewer: <name>
```

The `PR AI disclosure` check (`.github/workflows/ai-disclosure.yml`) runs on every PR. When the PR says `AI-assisted: yes`, has the `ai-assisted` label, or has a commit with an AI `Co-Authored-By` trailer, it adds the label and fails until Tool, Model, Spec task (`tasks.md#IMPL-<number>`), and Human changes are filled in. A PR must say `AI-assisted: yes` or `AI-assisted: no`.

## 5. Progress log

| Date | Task | Note |
|---|---|---|
| 2026-12-17 | — | Breakdown drafted from `design.md` v1.0, `.cursor/rules/project-principles.mdc`, and Zoho `FD1-T1`–`FD1-T14`. Implementation waits on Gate G3. |
| 2026-12-17 | IMPL-01 | Sign-in UI and PlayClay login contract added from the reference screen and `QA_PlayClay_Login_Service.docx` v1. |
| 2026-12-17 | IMPL-03 | Leads list UI and PlayClay leads list contract added from the reference screen and `PlayClay_Leads_List_API_Service.docx`. |
| 2026-12-17 | IMPL-04 | Lead Details UI and PlayClay lead and activity contracts added from the reference screen and the Task3 service documents. |
| 2026-12-17 | IMPL-05 | Analysis page context added from the current page: six sections, ICP rules v1.0.0, completeness fields, local gpt-5.1 call, 120-word summary, and in-memory Accept or Dismiss. |

## 6. Change log

| Version | Date | Author | Change |
|---|---|---|---|
| 1.0 | 2026-12-17 | FDE Capstone Engineering Team | Initial task breakdown for `FD1-T1`–`FD1-T14` plus scaffold `IMPL-00` |
| 1.1 | 2026-12-17 | FDE Capstone Engineering Team | IMPL-01 now specifies the reference Sign in screen and the QA PlayClay login service contract |
| 1.2 | 2026-12-17 | FDE Capstone Engineering Team | IMPL-03 now specifies the reference leads list screen and the QA PlayClay leads list contract |
| 1.3 | 2026-12-17 | FDE Capstone Engineering Team | IMPL-04 now specifies the read-only Lead Details screen and the QA lead and activity contracts |
| 1.4 | 2026-12-17 | FDE Capstone Engineering Team | IMPL-05 through IMPL-13 now record the analysis page context: layout, ICP rules, completeness, PII brief, 120-word summary, risks, and next action |
| 1.5 | 2026-12-17 | FDE Capstone Engineering Team | An AI-assisted PR must be labelled `ai-assisted` and record the tool, the model, the spec task, and what the human changed |
| 1.6 | 2026-12-18 | FDE Capstone Engineering Team | The `PR AI disclosure` check applies the `ai-assisted` label and blocks a PR whose tool, model, spec task, or human changes are missing |
