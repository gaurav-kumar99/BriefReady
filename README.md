# BriefReady

**BriefReady** turns vague, messy client project requests into verified, actionable project briefs. Paste a client email or message, audit what is actually confirmed versus unclear or missing, and produce a clean brief, deliverables checklist, and ranked follow-up questions.

## What BriefReady Does

- **Labelled Extraction with Quote Verification:** Extracts requirements labeled `Confirmed`, `Unclear`, or `Missing`, verifying that every `Confirmed` or `Unclear` point maps to a verbatim quote (case- and whitespace-insensitive, same word order) in the original request. Unverified or empty quotes are automatically downgraded to `Unclear` and cannot remain `Confirmed`.
- **6 Missing-Fields Guard:** Enforces coverage for six core project fields—`Deliverable`, `Pages or items`, `Features`, `Content provider`, `Deadline`, and `Definition of done`—in [api/analyze.js](api/analyze.js) so unstated facts are explicitly flagged as `Missing` instead of guessed.
- **Clickable Quote Highlight:** Clicking any extracted point scrolls to and highlights its exact matched quote inside the original request.
- **Editable Brief & Deliverables Checklist:** Generates an editable brief (keeping unconfirmed fields as `"To be confirmed"`) alongside an interactive checklist of confirmed deliverables and a deterministic **Brief Readiness Score**.
- **Ranked Client Questions:** Ranks `Unclear` and `Missing` items by impact (scope changes, date & effort, look & details) with clickable draft suggestions that help frame client replies without ever auto-confirming unverified items.
- **Client Reply Conflict Resolution:** Paste a follow-up client reply to detect newly resolved points, conflicts between the original request and the reply (`Keep Original` vs. `Use Client Reply`), and brand-new requirements—each subject to the same quote verification rules.
- **Persistence & Export:** Saves session state and theme preference in `localStorage` with a `Clear` action that resets session data while preserving Light/Dark mode. Supports **Copy brief**, **Copy questions**, **Export .md**, and clean black-on-white **Print / PDF** output.
- **Chocolate Truffle Editorial Theme:** Open editorial layout with Light Mode (`#FDFBD4` Warm Cream) and Dark Mode (`#38240D` Deep Espresso) paired with Rich Cocoa (`#713600`) and Burnt Caramel (`#C05800`) accents.

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS
- **Backend:** Vercel serverless function at `api/analyze.js` using `@google/genai`
- **Persistence:** Browser `localStorage`

## Local Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env.local` file in the project root with your Gemini credentials:

   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-3.5-flash-lite
   ```

3. Run the development server (or build for production):

   ```bash
   npm run dev
   ```

   ```bash
   npm run build
   ```

## Privacy Note

Do not paste personal data, sensitive client information, passwords, or secrets into BriefReady. Submitted project requests and follow-up replies are sent to the Gemini API through `/api/analyze` for analysis.

## AI Disclosures

- Built and refined with AI assistance (Claude, Antigravity, and Gemini).
- Verified through manual testing and production build checks (`npm run build`); no automated test suite or invented user feedback is claimed.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
