# The Plan: look-and-feel refresh

Before and after screenshots for the branch `design/look-and-feel`.

## Direction

The refresh keeps the warm paper palette and the serif voice. It pushes the product
toward a briefing dossier:

- A serif wordmark with a small 2x2 plan mark.
- A sample dossier card in the hero. It shows the real shape of a scored run.
- A library index that lists five disciplines and eleven frameworks in aligned columns.
- A three-column "how it works" band.
- A run dock on step one. It keeps the primary action in view and states why the button
  is disabled. The message focuses the role field.
- A required marker on "Your role or domain".
- An error banner that scrolls into view and takes focus. The copy is plain language,
  and the banner includes the Retry action when the failure is retryable.
- Step changes reset the view. Step two scrolls to the top. Step three scrolls to the
  scorecard.
- A score meter, a ledger header row, and "Answer again" as the primary action on the
  scorecard.
- Dark mode tokens and the 390 px layout for the new parts.
- Higher contrast for small labels.
- Em dashes removed from page labels and interface copy.

No backend code, API contract, or judge provider copy changes in this branch.

## Screenshot pairs

Desktop is 1440 x 900. Mobiles are 390 x 844.

| Area | Before | After |
|---|---|---|
| Landing hero | `before-landing.png` | `after-landing.png` |
| Library index | `before-landing-library.png` | `after-landing-library.png` |
| How it works | `before-landing-process.png` | `after-landing-process.png` |
| Setup, step one | `before-setup.png` | `after-setup.png` |
| Setup, role field | n/a | `after-setup-role.png` |
| Deliver answer | `before-answer.png` | `after-answer.png` |
| Scorecard | `before-scorecard.png` | `after-scorecard.png` |
| Error state | n/a | `after-error.png` |
| Landing, mobile | n/a | `after-landing-mobile.png` |
| Setup, mobile | n/a | `after-setup-mobile.png`, `after-setup-role-mobile.png` |
| Landing, dark | n/a | `after-landing-dark.png` |
| Closing CTA | `before-landing-closing.png` | `after-landing-closing.png` |

## Checks

- `bun run typecheck`
- `bun run build`
- Manual flow on the local dev server with the live API (through a local proxy for CORS):
  generate a scenario, submit a written answer, read the scorecard.
- Error state with the API blocked: banner visible in the viewport, focus on the banner,
  Retry present.
- 390 px layout: no horizontal overflow on the landing page or the setup page.
- Dark theme landing page.
