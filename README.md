# Secret Santa, Sorted 🎅

Built by **Team Tangerine** (Aarti, Rishu, Sejal & Sanjay) for the Winter Hackathon.

## Quickstart (Local Interactive Demo)

```bash
cd secret-santa-sorted
npm install
npm run dev
```

Open the printed local URL (typically `http://localhost:5173`).

### Demo Walkthrough Script (for Judges)
1. **Home** — Pre-seeded with **Tangerine Secret Santa** (invite code `TANG-25`, budget `₹500` incl. shipping).
2. **Wishlist** — Try pasting a URL containing `headphones` → auto-fills `₹899` and gets **blocked by the budget guard** (unless flagged as a Co-Santa Pool Wish!).
3. **Manage (Blind Mode)** — Inspect the live **Pre-Draw Solvability Check**, add/remove exclusions (`Aarti ✕ Rishu` is pre-added), and click **Run Secret Draw**. Notice the organizer sees **zero pairings** — only aggregate bars and opaque nodes (`N1..N4`).
4. **My Match** — Switch the **"Demo as"** dropdown in the top bar (simulating Cognito JWT `sub`). Scratch off the **gold-foil card**, test the **Bundle Budget Meter**, run the **AI Gift Concierge**, unlock the blurred **shipping address**, and send an **Elf Relay** anonymous message.
5. **Dropout Chain-Repair** — Mark one person **Purchased**, then go to **Manage → Simulate Dropout** to watch the ring repair locally (`N1 ⇢ N3`) while protecting locked edges!
6. **Recap** — Cast **"Guess Your Santa"** votes, unlock the **Reveal Party**, and show the final ring + summary card.

## Deploying the Included AWS Backend

Everything in `backend/aws/` is ready for AWS SAM:

```bash
cd backend/aws
sam build
sam deploy --guided
```

After deploy, set `VITE_API_URL` in **AWS Amplify** environment variables to the `ApiUrl` output (and connect `UserPoolId` / `UserPoolClientId` for live Cognito auth).
