# Lamplight QA gate record

Date: 2026-12-24 (UTC)
Branch: `design/lamplight`, based on `main` and on the Lamplight commit `d95c5e2`
Viewports: 1440 x 900 desktop, 390 x 844 mobile
Theme: Dusk (default), Daylight where noted

## Build and preview

- `bun run typecheck`: pass.
- `bun run build`: pass.
- Preview: the production build in `web/dist` served as a static SPA at `http://127.0.0.1:8787`.
- API: the live API at `https://the-plan-api-480187173082.us-central1.run.app/api/v1`, reached through a local CORS proxy at `http://127.0.0.1:8018/api/v1`. No mock data.
- No Cloudflare preview host exists for this repo. The PR deploy workflow runs on `main` only.

## Flow record

1. Load `/practice?framework=STAR` in Dusk.
2. The role field is empty. The run dock shows "Add your role or domain to continue." and the Generate scenario button is disabled.
3. Click the dock message. The page scrolls to the role field and focuses it (field top 517 px in the viewport).
4. Enter the role "Backend Engineer". The dock shows "STAR · Intermediate". The button is enabled.
5. Click Generate scenario. The live API returns a STAR scenario.
6. Step two: choose Text, enter an 82-word STAR answer, submit.
7. Step three: the scorecard opens with its top at 96 px below the pinned header.
8. History: `GET /api/v1/sessions?user_id=d511cd7a-a554-4e66-b7e8-2cb571f0f160&limit=5` returns the session.

## Live evaluate response

| Field | Value |
|---|---|
| HTTP | 200 |
| `score` | 91.5 (`92 / 100`, Exceptional) |
| `session_id` | `83536395-c145-41d2-95ee-0b70b61b2435` |
| `user_id` | `d511cd7a-a554-4e66-b7e8-2cb571f0f160` |
| `framework` | STAR |
| `subscores` | situation 100 (15%), task 100 (15%), action 81 (45%), result 100 (15%), balance 100 (10%), clarity 99.4 (0%) |

The history response lists the same `session_id` and `score: 91.5`.

## Review items

- **Required role.** The label has a required marker. The dock states the missing requirement and its message focuses the role field. The button enables after the field has 2 or more characters.
- **Error banner.** With the API proxy blocked, the banner took focus and scrolled to 400 px from the top of the viewport. Copy: "NETWORK ERROR / We cannot reach the practice service. Check your connection and try again." with Retry and the request id.
- **Header offset.** `scroll-padding-top: 96px` keeps the pinned header clear of the scorecard heading.
- **Mobile.** At 390 px, the landing and setup pages report no horizontal overflow. The dock is 350 px wide and stacks the status above the full-width button (741 to 834 px).

## Screenshots

| File | View |
|---|---|
| `before-landing.png` | Live site before Lamplight |
| `before-scorecard.png` | Live scorecard before Lamplight |
| `landing-dusk.png` | Landing, Dusk, 1440 |
| `landing-daylight.png` | Landing, Daylight, 1440 |
| `landing-mobile-dusk.png` | Landing, Dusk, 390 |
| `setup-dusk.png` | Setup with run dock, Dusk, 1440 |
| `setup-daylight.png` | Setup, Daylight, 1440 |
| `setup-mobile-dusk.png` | Setup with run dock, Dusk, 390 |
| `setup-role-dusk.png` | Role field after the dock message is clicked |
| `answer-dusk.png` | Step two, Dusk, 1440 |
| `scorecard-dusk.png` | Step three, Dusk, 1440 |
| `error-dusk.png` | Error banner in view after a blocked API request |
