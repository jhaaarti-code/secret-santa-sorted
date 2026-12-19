# Secret Santa, Sorted 🎅

> **Make gifting magical, without the awkward logistics.**  
> Built by **Team Tangerine** (Aarti Jha, Rishu, Sejal & Sanjay) for **WeMakeDevs × AWS Winter Hacks (Dec 17–20, 2026)**.

![Built on AWS](https://img.shields.io/badge/AWS-Amplify%20%7C%20Cognito%20%7C%20Lambda%20%7C%20DynamoDB%20%7C%20Bedrock%20%7C%20SNS-143b32)
![Frontend](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-b6323c)

---

## Live Links *(Update after AWS deploy)*
- **Live App (AWS Amplify):** `https://main.<your-app-id>.amplifyapp.com`
- **Demo Video (YouTube, ≤ 3 min):** `<paste-youtube-link>`
- **Source Code:** https://github.com/jhaaarti-code/secret-santa-sorted

---

## The Problem
Organizing a Secret Santa exchange manually breaks down fast:
- Matches leak easily (and participants suspect the organizer can peek).
- Someone lists an item way above the group's ₹500 budget.
- Partners, roommates, or last year's pairs accidentally get matched again.
- When someone drops out late, redrawing everything spoils everyone else's gift purchases.
- Givers can't ask sizing or allergy questions without ruining the surprise.

## Our Solution
**Secret Santa, Sorted** is a privacy-first, budget-guarded Secret Santa platform featuring:

| Feature | What It Does |
| :--- | :--- |
| **Organizer Blind Mode** | Server-side scoped assignments via Cognito `sub` — even the organizer sees only aggregate progress bars and opaque node IDs (`N1..N4`). |
| **Budget Guard + Link Auto-Preview** | Rejects wishlist items exceeding the event budget (`₹500` incl. shipping); auto-parses product URLs with manual fallback. |
| **Bundle / Combo Budget Meter** | Check off multiple smaller wishes with a live `₹X / ₹500` progress bar. |
| **Pre-Draw Solvability Checker** | Validates self-match, do-not-pair exclusions, reciprocal `A ↔ B` bans, and last-year pairs *before* the draw, pinpointing conflicts clearly. |
| **Zero-Spoil Dropout Chain-Repair** | Repairs `A → B → C` locally into `A → C` (or minimal 2-swap / diff repair), protects gifts already marked **Purchased**, and animates an **anonymized node graph**. |
| **Interactive Scratch-Card Reveal** | Real HTML5 canvas gold-foil card with teaser clues before revealing the recipient. |
| **AI Secret Gift Concierge** | Suggests 3 creative gift ideas strictly under budget (with shipping buffer + allergy exclusions) — visible *only* to the giver. |
| **Elf Relay (Anonymous Chat)** | Masked dual-thread chat via opaque SHA-256 `threadId` so recipients only see *"Your Secret Santa"*. |
| **Privacy-First Shipping Address** | Blurred until the giver clicks *"Ready to Ship"*, with an **EventBridge** daily cleanup Lambda to wipe addresses 48 hours post-event. |
| **Optional Secret Co-Santa Pool & Recap** | Lets 2 givers co-fund a bigger wish item, plus exchange-day *"Guess Your Santa"* voting and final ring reveal. |

---

## AWS Architecture

```mermaid
flowchart LR
    U["Users (Browser)"] --> AMP["AWS Amplify (React + Vite)"]
    AMP --> COG["Amazon Cognito (Auth / JWT sub)"]
    AMP --> APIG["API Gateway (HTTP API + JWT)"]
    APIG --> L1["Lambda: Matching & Chain-Repair"]
    APIG --> L2["Lambda: AI Gift Concierge"]
    APIG --> L3["Lambda: Elf Relay Chat"]
    APIG --> L4["Lambda: Link Preview"]
    L1 --> DDB[("Amazon DynamoDB (5 Tables)")]
    L3 --> DDB
    L2 --> AI["Amazon Bedrock (Claude Haiku)"]
    L1 --> SNS["Amazon SNS (Anonymous Nudges)"]
    EB["EventBridge (Daily Rule)"] --> L5["Lambda: Address Wipe"]
    L5 --> DDB
```

| AWS Service | Role |
| :--- | :--- |
| **AWS Amplify** | Builds and hosts the React + Vite frontend from GitHub. |
| **Amazon Cognito** | Manages user signup/login and issues verified JWT `sub` identities. |
| **Amazon API Gateway (HTTP API)** | Exposes REST routes secured by the `CognitoJwt` authorizer. |
| **AWS Lambda (`nodejs24.x`)** | Runs `MatchingFunction`, `AiConciergeFunction`, `ElfRelayFunction`, `LinkPreviewFunction`, and `AddressWipeFunction`. |
| **Amazon DynamoDB** | 5 focused `PAY_PER_REQUEST` tables: `SSS_Events`, `SSS_Participants`, `SSS_Assignments`, `SSS_ElfMessages`, `SSS_DrawAudit`. |
| **Amazon Bedrock** | Powers budget-locked, allergy-aware gift ideas in `AiConciergeFunction`. |
| **Amazon SNS** | Sends anonymous draw-ready notifications and pending-buyer nudges. |
| **Amazon EventBridge** | Daily scheduled trigger running `AddressWipeFunction` to clear delivery addresses post-event. |

---

## Run Locally (Zero-Config Interactive Demo)

```bash
git clone https://github.com/jhaaarti-code/secret-santa-sorted.git
cd secret-santa-sorted
npm install
npm run dev
```

Open `http://localhost:5173`. Use the **"Demo as"** dropdown in the top bar to switch between **Aarti (Organizer), Rishu, Sejal, and Sanjay** and test:
1. **Wishlist** → Paste a URL containing `headphones` to see the `₹899` budget block (or flag it as a Co-Santa Wish).
2. **Manage** → View the Solvability Check and run **Run Secret Draw** (zero names shown on the ring!).
3. **My Match** → Scratch-reveal the gold-foil card, test the Bundle Meter, AI Concierge, blurred address unlock, and Elf Relay masked chat.
4. **Dropout Chain-Repair** → Mark a gift *Purchased*, then click **Simulate Dropout** in **Manage** to verify locked-edge protection and anonymized graph repair (`N1 ⇢ N3`).
5. **Recap** → Cast *"Guess Your Santa"* votes and open the Reveal Party!

---

## Deploy the AWS Backend (SAM)

```bash
cd backend/aws
sam validate --region ap-south-1
sam build
sam deploy --guided
```

Copy the 3 outputs (`ApiUrl`, `UserPoolId`, `UserPoolClientId`) into **AWS Amplify → Environment variables** using the keys in `.env.example`.

---

## Team Tangerine
- **Aarti Jha** — Project Coordination, Frontend Architecture & Organizer Blind Dashboard
- **Rishu** — Matching Algorithm, Solvability Checker, Chain-Repair Engine & AI Concierge
- **Sejal** — UI/UX Design, Scratch-Card Reveal, Budget-Guarded Wishlist & Elf Relay Chat
- **Sanjay** — AWS SAM Deployment, Cognito/DynamoDB/SNS Integration & End-to-End Testing
