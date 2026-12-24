# Lamplight visual system

The web app uses the Lamplight direction: warm charcoal surfaces, paper reading wells, one apricot lamp accent and sage only for provenance and source labels.

## Themes

- **Dusk** is the default. Dusk Ink is the ground, Roasted Umber is the raised surface, and Warm Parchment, Smoked Almond and Muted Sand carry text.
- **Daylight** is the user-selected counterpart. Snow is the ground, Ink and Muted Warm Gray carry text, and Ember is the action accent. Paper wells use a light Parchment blend.
- The theme is stored in `theplan.theme`. The first visit starts in Dusk. The `Daylight` and `Dusk` controls live in the header on desktop and inside the menu on mobile.

## Colour

`web/src/index.css` defines exactly the 15 starter tokens. Every other colour is a `color-mix`, alpha, or gradient derived from those tokens. No raw `rgb`, `rgba`, `hsl` or extra hex values are used.

| Role | Dusk | Daylight |
|---|---|---|
| Ground | Dusk Ink | Snow |
| Raised surface | Roasted Umber | Warm Parchment |
| Primary text | Warm Parchment | Ink |
| Body text | Smoked Almond | Ink mixed with Snow |
| Secondary text | Muted Sand | Muted Warm Gray |
| Primary action | Apricot Lamp fill with Dusk Ink text | Ember fill with Snow text |
| Reading well | Parchment with Paper Ink | Parchment blend with Ink |
| Link or accent on paper | Rust | Rust |
| Source label on paper | Deep Sage | Deep Sage |

Rules kept in the CSS:

- Apricot Lamp is never small text on Parchment. It is a fill or a dark-surface accent.
- Rust is the accent on paper in both themes. In Daylight, Ember text on warm surfaces is replaced with Rust where contrast would fall below 4.5:1.
- Deep Sage appears on paper for rubric and source labels only. It is not a general success colour.
- Warning marks use Rust, not a separate red token. The starter set has no red.
- No pure black, pure white, neon gradients or new colour tokens.

## Surfaces and shape

- Controls use an 11px radius, cards 20px, and sheets 28px. Capsule controls are not used.
- The header follows the floating bar idea from the website reference, adapted to a 18px river-stone rectangle rather than a pill. It is opaque so text contrast stays stable when it overlaps paper wells.
- Step one keeps a floating run dock at the bottom of the viewport. It shows the role requirement until the role field is valid, then the selected framework and difficulty. The Generate scenario action stays in view.
- The role field carries a required marker. Step changes clear the pinned header with a 96px scroll offset. The error banner takes focus and scrolls into view.
- The scenario prompt, scorecard and framework brief are paper reading wells. Form controls, answer input and chrome sit on raised dark surfaces in Dusk.
- The lamp glow is a soft radial gradient around the landing hero and the closing call to action. It is static.

## Typography

Fraunces Variable is the reflective serif for headings, prompts, scores and coach's notes. Geist Variable is the UI sans for controls, labels and body copy. Geist Mono is limited to timers, weights and small numeric metadata. All three fonts remain the local bundled files in `web/src/fonts/`; no font dependency was added.

## Scores and trust

The scorecard keeps existing scoring and delivery data visible. It shows the score as a large numeral on paper, a plain verdict word, a dimension ledger with weights and scores, rubric marks, coach's notes and delivery metrics. Score bars are linear ledger bars, not rings. There are no streak, leaderboard, due-count, mascot or confetti elements.

## Motion

Reveal blocks enter once with opacity and a 10px rise. Controls press by 1px. The ledger bars grow once. The recording dot pulses only while recording is active. `prefers-reduced-motion` removes spatial motion and animations, keeps all content visible, and leaves ledger bars in their final state.

## Local run

Run the backend with synthetic gateways for offline screenshots and interaction checks:

```bash
cd backend
USE_SYNTHETIC_GATEWAYS=true uv run uvicorn app.main:app --host 127.0.0.1 --port 8018 --reload

cd web
bun install
bun run dev
```

The synthetic mode returns deterministic scenarios and scored results without provider keys or paid API calls.
