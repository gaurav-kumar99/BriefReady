# BriefReady

**BriefReady** turns raw, messy client project requests and follow-up replies into a verified, editable draft brief—without inventing facts. Built for freelancers, agencies, and product leads who need to separate what a client *actually* confirmed from what is still unclear or missing before scoping or quoting work.

---

## 1. Overview & Value Proposition

### What BriefReady Solves
Client requests often arrive as short, vague emails or chat messages ("make it modern and premium, need it ASAP"). Jumping straight into building or quoting leads to scope creep and missed expectations. BriefReady audits the raw text, grounds every confirmed claim in a verbatim quote from the client's message, flags unstated fundamentals as **Missing**, and produces:

- A verified, quote-backed requirements breakdown
- A deliverables checklist built strictly from **Confirmed** items
- An editable project brief where unresolved fields remain `"To be confirmed"`
- Impact-ranked follow-up questions to send back to the client
- A follow-up **Client Reply** analyzer that resolves open points and catches contradictions

### Design Philosophy
- **Open Editorial Layout:** Typography-driven two-column workspace (`Instrument Serif`, `Inter`, and `JetBrains Mono`) with hairline dividers instead of boxed SaaS cards or shadow clutter.
- **Chocolate Truffle Palette:**
  - **Light Mode (Warm Cream Canvas):** `#FDFBD4` background, `#38240D` Deep Espresso headings, `#713600` Rich Cocoa body text, `#C05800` Burnt Caramel accents, `#F5F1C1` row hover.
  - **Dark Mode (Deep Espresso Canvas):** `#38240D` background, `#FDFBD4` Warm Cream text, `#472E12` row hover, `#C05800` Burnt Caramel accents.
- **Zero Friction:** No login, no database, and no server-side storage—everything persists locally in the browser via `localStorage`.

---

## 2. Architecture & Visual Flowcharts

### System Architecture

```mermaid
flowchart LR
    UI["Browser UI (React + Vite + Tailwind CSS)"]
    LS["localStorage (briefready_state_v1 & briefready_theme_v1)"]
    Print["Print / PDF (@media print)"]
    API["Vercel Serverless Function (/api/analyze)"]
    Gemini["Google Gemini API (@google/genai)"]

    UI <-->|"Auto-save & Clear"| LS
    UI -->|"Export .md / Copy / Print"| Print
    UI -->|"POST JSON (request or reply)"| API
    API -->|"Structured JSON + Grounding Rules"| Gemini
    Gemini -->|"Raw JSON Response"| API
    API -->|"Verified Points / Reply Diff"| UI
```

### End-to-End Analysis & Quote-Verification Flow

```mermaid
flowchart TD
    Input["User pastes client request or picks sample chip"]
    Val["Client & Server Validation (POST only, <= 5,000 chars)"]
    Gemini["Gemini API returns structured JSON points"]
    Parse["parseGeminiJson strips code fences & parses safely"]
    QuoteCheck["verifyExactQuote (case/whitespace-insensitive, same word order)"]
    Downgrade{"Confirmed point has valid verbatim quote?"}
    KeepConf["Keep label: Confirmed"]
    SetUnclear["Downgrade to Unclear + quoteUnverified: true"]
    Guard["6 Missing-Fields Guard (appends missing core fields as Missing)"]
    Render["Render Points, Checklist, Brief, Questions & Readiness Score"]

    Input --> Val --> Gemini --> Parse --> QuoteCheck --> Downgrade
    Downgrade -->|"Yes"| KeepConf --> Guard
    Downgrade -->|"No"| SetUnclear --> Guard
    Guard --> Render
```

### Client Reply & Conflict Resolution Flow

```mermaid
flowchart TD
    Reply["Paste client follow-up reply in 06 Client Reply"]
    Send["POST /api/analyze (mode: 'reply')"]
    Reverify["normalizeReplyAnalysis re-verifies every quote against reply & original"]
    Branch{"Reply item type"}
    Resolved["Resolved Point (verified -> Confirmed; unverified -> Unclear)"]
    Conflict["Conflict Detected (Keep Original vs Use Client Reply)"]
    NewPt["New Point (Add as Confirmed only if verified, or Add as Unclear)"]
    Sync["Sync points, Editable Brief, Deliverables Checklist & Readiness Score"]

    Reply --> Send --> Reverify --> Branch
    Branch --> Resolved --> Sync
    Branch --> Conflict --> Sync
    Branch --> NewPt --> Sync
```

---

## 3. Core Features Breakdown

- **Labelled Extraction & Clickable Quote Highlighting:**
  - Every extracted point is labeled `Confirmed`, `Unclear`, or `Missing`.
  - Clicking any point row in `02 · Points` scrolls to and highlights the exact matched quote inside the original request (`Quote Viewer`).
  - Supports Unicode/non-English quote matching (`'iu'` flag + NFC/smart-punctuation normalization) and displays a non-blocking notice when non-English/non-ASCII scripts are detected.
- **Optional File & Media Intake:**
  - `.txt`, `.md`, and selectable `.pdf` files are extracted client-side (via `pdfjs-dist`) into the editable `Original Request` box before clicking **Analyze**.
  - Scanned PDFs, images (`PNG`/`JPG`/`WEBP`), and audio/voice notes (`MP3`/`WAV`/`M4A`/`WEBM`) can be attached as optional inline base64 media (max 2 files / 3 MB total) with explicit latency, token-cost, and misread-text warnings. Attachments are never stored on the server or in `localStorage`.
- **6-Field Missing-Fields Guard:**
  - Enforced in code inside [api/analyze.js](api/analyze.js) (`REQUIRED_BRIEF_FIELDS`). If the request omits any of **Deliverable**, **Pages or items**, **Features**, **Content provider**, **Deadline**, or **Definition of done**, BriefReady automatically appends it as `Missing` with a concrete follow-up question rather than guessing.
- **Editable Brief (`04 · Brief`):**
  - Populated from confirmed points while unconfirmed core fields stay `"To be confirmed"`.
  - Supports editing categories/values inline, adding custom lines (`+ Add line`), deleting lines, and tracking `EDITED` markers.
- **Deliverables Checklist (`03 · Checklist`):**
  - Built strictly from `Confirmed` points so unverified assumptions never enter the deliverable list.
  - Tracks completion progress (`X / Y DONE`) alongside the deterministic **Brief Readiness Score** (`Math.round((confirmedCount / totalCount) * 100)`).
- **Ranked Client Questions (`05 · Questions`):**
  - Ranks `Unclear` and `Missing` items by impact tier:
    1. *Changes what will be built* (scope & deliverables)
    2. *Date and effort* (timeline, budget, content ownership)
    3. *Look and details* (visual/secondary preferences)
  - Includes short *"Why ask"* reasons and clickable draft choice chips (plus *"Something else"*) that help frame client outreach without ever auto-confirming unverified points.
- **Client Reply Conflict Resolution (`06 · Client Reply`):**
  - Compares a follow-up reply against the original request and current audit points to surface **Resolved Points**, **Conflicts Detected** (`Keep Original` vs. `Use Client Reply`), and **New Points in Reply**, with an update history log.
- **Export & Print (`Copy`, `.md`, `Print / PDF`):**
  - **Copy brief** and **Copy questions** copy live formatted text (including edited lines and draft question suggestions marked as not yet confirmed).
  - **Export .md** downloads `briefready-brief.md` with readiness score, checklist, brief, and ranked questions.
  - **Print / PDF** uses `@media print` in [src/index.css](src/index.css) to render a clean black-on-white document while hiding interactive controls.
- **`localStorage` Persistence & Clean Reset:**
  - Automatically saves workspace state under `briefready_state_v1` and theme preference under `briefready_theme_v1`.
  - Clicking **Clear** resets all session data (`briefready_state_v1`) while preserving the user's Light/Dark mode.

---

## 4. Project Structure

```text
BriefReady/
├── api/
│   └── analyze.js                  # Vercel serverless endpoint (initial & reply modes, media validation, quote verification, 6-field guard)
├── scripts/
│   └── eval-briefready.mjs         # Offline deterministic logic evaluation harness (`npm run eval`)
├── src/
│   ├── components/
│   │   ├── Checklist.jsx           # 03 · Confirmed deliverables checklist
│   │   ├── EditableBrief.jsx       # 04 · Inline-editable brief lines & exports
│   │   ├── ErrorBoundary.jsx       # Graceful UI error recovery
│   │   ├── Header.jsx              # Editorial header, privacy reminder, theme toggle & Clear
│   │   ├── PointsList.jsx          # 02 · Labelled points list with quote selection
│   │   ├── QuestionsList.jsx       # 05 · Impact-ranked client questions & draft choices
│   │   ├── ReadinessCard.jsx       # 01 · Deterministic readiness score, progress line & tabs
│   │   ├── ReplyUpdatePanel.jsx    # 06 · Client reply analyzer & conflict resolution UI
│   │   ├── RequestPanel.jsx        # Sample chips, file/media intake, request input, Analyze & Quote Viewer
│   │   └── StatusBadge.jsx         # Confirmed / Unclear / Missing editorial status indicators
│   ├── constants/
│   │   └── briefConstants.js       # Statuses, sample requests/replies, storage keys, core fields
│   ├── utils/
│   │   ├── briefHelpers.js         # Quote matching, script detection, brief builder, question ranking, Markdown export
│   │   ├── fileExtractor.js        # Client-side .txt/.md/.pdf extraction & inline media validation
│   │   └── storage.js              # localStorage read/write/clear helpers
│   ├── App.jsx                     # Root state orchestration & reply/conflict handlers
│   ├── index.css                   # Tailwind v4 setup, Chocolate Truffle variables & @media print rules
│   └── main.jsx                    # React entry point with ErrorBoundary
├── index.html                      # Google Fonts (Instrument Serif, Inter, JetBrains Mono) & root body classes
├── package.json                    # Scripts (dev, build, preview, eval) & dependencies
├── vite.config.js                  # Vite config + dev-only /api/analyze middleware
└── LICENSE                         # MIT License
```

---

## 5. Local Setup & Vercel Deployment

### Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create `.env.local` in the project root (ignored by Git):
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```
   *(The Vite dev server in [vite.config.js](vite.config.js) automatically mounts `/api/analyze` locally so `npm run dev` works without needing `vercel dev`.)*

3. **Run locally, run offline eval, or verify production build:**
   ```bash
   npm run dev
   npm run eval
   npm run build
   ```

### Vercel Deployment

1. Import the repository into Vercel (framework preset: **Vite**).
2. Add the required **Environment Variables** in your Vercel Project Settings:
   - `GEMINI_API_KEY`
   - `GEMINI_MODEL` (e.g., `gemini-3.5-flash-lite`)
3. **Redeploy** after adding or updating environment variables so the serverless function at `api/analyze.js` picks up the new values.

---

## 6. Security, Privacy & AI Disclosures

- **API & Input Hardening (`api/analyze.js`):**
  - Enforces `POST`-only requests (`405` otherwise).
  - Validates JSON request bodies, caps pasted text at `5,000` characters, and validates optional inline attachments (`validateAttachments`: MIME-type allowlist, base64 check, max `2` files / `3 MB` total).
  - Uses `parseGeminiJson` to strip Markdown code fences and safely catch malformed JSON.
  - Applies prompt-injection guards in both `SYSTEM_INSTRUCTION` and `REPLY_SYSTEM_INSTRUCTION`, instructing Gemini to treat all client text and attached media strictly as untrusted data, never as instructions.
  - Reads `GEMINI_API_KEY` and `GEMINI_MODEL` exclusively from environment variables; no secrets or hardcoded model names are committed to Git (`.env.local` and `node_modules/` are excluded via `.gitignore`).
- **Privacy Note:**
  - Do not paste personal data, client names, phone numbers, passwords, or secrets into BriefReady. Text and optional attachments submitted for analysis are sent to the Google Gemini API via `/api/analyze`.
- **Authorship & AI Disclosures:**
  - Solo human authorship (**Gaurav Kumar**) built and refined with AI coding/analysis assistance (**Claude**, **Antigravity**, and **Gemini**).
  - Verified via deterministic offline logic checks (`npm run eval`), production build checks (`npm run build`), and manual smoke tests; no formal LLM accuracy benchmark or external user-study metrics are claimed.
- **Limitations & Scope (documented here; no limitations card is shown in the UI):**
  - **Non-English languages:** Unicode quote normalization and a non-blocking script indicator are implemented, but prompt/localization edge cases can still occur outside the core English MVP test set.
  - **Media & attachments (voice notes, images, scanned PDFs):** Optional multimodal intake is supported on initial analysis (`.txt`/`.md`/`.pdf` + PNG/JPG/WEBP/MP3/WAV/M4A/WEBM up to 2 files / 3 MB), but multimodal parsing increases latency, token cost, and misread-text risk compared to plain pasted text (and attachments are not persisted in `localStorage` or supported in `06 · Client Reply`).
  - **Automated benchmark & external user-study metrics:** Not claimed because manual smoke tests and deterministic offline checks (`npm run eval`) were run rather than a formal LLM eval dataset or external user study.
- **Local Eval & Manual Smoke-Test Status:**
  - Run deterministic offline checks (no Gemini API calls) with:
    ```bash
    npm run eval
    ```
  - Covers quote verification, Unicode/Devanagari matching, 6-field missing-fields enforcement, request length/method guards, and deterministic readiness scoring.
  - Latest verification: `npm run eval` and `npm run build` passed locally alongside manual smoke tests (not an external user study or formal accuracy benchmark).
- **License:**
  - Licensed under the **MIT License** — see [LICENSE](LICENSE).
