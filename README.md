# SAPDRIVE — UXpocalypse Sample Project

A satirical pixel-art e-commerce experience built as a **sample project for UXpocalypse**, an event by **IIITV's Coding Club**.

SAPDRIVE sells pen drives, SSDs, and a cloud subscription nobody remembers signing up for — then makes opting out of everything an extreme sport. It is a playful showcase of dark patterns, hostile-but-finishable UX, and accessible front-end engineering.

> This is a fictional demo. No real products are sold, no accounts are created, and no data leaves your browser.

---

## Event

**UXpocalypse** · IIITV's Coding Club

This repository is a sample/demo built for the event. Use it as a reference for how a themed, interactive web experience can be put together with plain HTML, CSS, and JavaScript.

---

## Highlights

- **Pixel-art storefront** with a sap-green theme, custom pixel UI components, and responsive layouts.
- **Persistent cookie banner** and a preference modal with a shy `×` button that hops away before you can catch it.
- **Newsletter frequency slider** with a retention trap when you try to unsubscribe.
- **SapDrive Plus subscription card** — the “Upgrade to Plus” button is greyed out while you're already subscribed, and cancelling triggers another retention trap.
- **The Great Escape** checklist that unlocks account deletion only after cookies are rejected, the newsletter is cancelled, and the upgrade is cancelled.
- **Mandatory exit quiz** before deletion, featuring questions with “auto-corrected” positive answers and a perfect 5.0 / 5.0 score.
- **50-word reason-for-leaving** requirement with two final “are you sure?” retention traps.
- **A real ending** with a certificate, receipt, confetti, and the option to restart.
- **Accessibility details**: semantic landmarks, focus trapping in dialogs, keyboard-friendly controls, reduced-motion support, and readable typography.

---

## Tech Stack

- **HTML5** — single-page structure in `index.html`
- **CSS3** — custom pixel-art styling, animations, and responsive breakpoints in `styles.css`
- **Vanilla JavaScript** — state, dialogs, traps, quiz, and ending flow in `app.js`
- No build step, no frameworks, no external JavaScript dependencies.
- Fonts loaded from Google Fonts: **IBM Plex Sans**, **IBM Plex Mono**, and **Press Start 2P**.

---

## Getting Started

Because this is a pure static site, you can serve it with any simple HTTP server.

```bash
# from the project directory
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

You can also open `index.html` directly in a browser, though serving it locally is recommended so all assets resolve consistently.

---

## How to Explore the Demo

1. Land on the storefront and try the cookie banner / cookie preferences.
2. Open **ALEX_42** from the top navigation to visit the account dialog.
3. Click **“Delete my account…”** to reveal The Great Escape.
4. Complete the escape plan:
   - Reject optional cookies
   - Unsubscribe from the Sap-Letter
   - Cancel the SapDrive Plus upgrade
5. Click **“Delete my account & vanish”**.
6. Pass the mandatory exit quiz.
7. Write at least 50 words explaining why you're leaving, then survive the last retention traps.
8. Reach the ending and see your certificate.

---

## Project Structure

```text
UXpocalypse/
├── index.html          # Page markup, dialogs, quiz, traps, and ending
├── styles.css          # Pixel-art theme, layout, animations, responsive rules
├── app.js              # State management and all interactive flows
├── assets/
│   ├── memes/          # Pixel-art cat reaction memes
│   └── products/       # Pixel-art product illustrations and ads
└── README.md
```

---

## Credits

- **Event:** Built as a sample project for **UXpocalypse** by **IIITV's Coding Club**.
- **AI-assisted development:** Code, copy, and styling were created with help from an AI coding assistant — **DeepSeek V4.1 Flash** via **OpenCode**.
- **Images & pixel art:** All illustrations in `assets/products/` and `assets/memes/` were AI-generated for this project. No third-party artwork or stock images are used. The small brand mark is an inline SVG.
- **Fonts:** [IBM Plex Sans](https://fonts.google.com/specimen/IBM+Plex+Sans), [IBM Plex Mono](https://fonts.google.com/specimen/IBM+Plex+Mono), and [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) via Google Fonts.

---

## Notes

- All branding, products, prices, emails, and account details are fictional.
- The “hostile” patterns (hopping close buttons, retention traps, biased quiz, mandatory essay) are intentional satire and are designed to remain completable.
- Built for **UXpocalypse by IIITV's Coding Club**.
