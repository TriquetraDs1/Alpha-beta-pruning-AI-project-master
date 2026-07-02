# Red Team Assessment — Presentation Pack

Premium, self-contained materials for presenting the **Wave One & Wave Two**
security engagement report to a non-technical audience (e.g. your manager).

## Files

| File | What it is | How to use |
|------|-----------|------------|
| **`red-team-assessment-deck.html`** | 19-slide presentation deck. Dark "security ops" theme, fully self-contained (no internet needed). | Double-click to open in any browser. Press **`F`** for fullscreen and present. |
| **`Red-Team-Assessment-Deck.pptx`** | Ready-made PowerPoint (16:9). Each slide is a full-bleed render of the deck, with **presenter notes** (the talk track) in the notes pane. | Open in PowerPoint / Google Slides / Keynote. Use Presenter View to see the notes. |
| **`red-team-assessment-deck.pdf`** | Ready-made PDF, one slide per page (landscape). | Email/print handout, or present from any PDF viewer. |
| **`briefing-talk-track.html`** | Presenter briefing: 20-second pitch, key numbers, slide-by-slide talk track, likely boss questions with answers, and a plain-English glossary. | Read this **first** to prep. Prints cleanly to PDF (`Ctrl/Cmd+P`). |

> **Branding:** the cover uses a clean "63 SATS" wordmark lockup. The official logo from 63sats.com could not be fetched from this environment (outbound network is restricted). To swap in the real logo, replace the inline `<svg class="logo-mark">` on the cover slide of the HTML with an `<img>` of the official asset, then re-export the PDF/PPTX.

## Presenting the deck

| Key | Action |
|-----|--------|
| `→` / `Space` / click **›** | Next slide |
| `←` / click **‹** | Previous slide |
| `1`–`9` | Jump to slide |
| `Home` / `End` | First / last slide |
| `F` | Toggle fullscreen |
| `P` | Print / export to PDF |

Also supports touch-swipe on tablets, and each slide is deep-linkable via `#<n>` in the URL.

## Deck structure (19 slides)

1. Title · 2. The bottom line · 3. Engagement at a glance · 4. Kill chain ·
5. Recon · 6. Payload & delivery · 7. Control achieved · **8. The detection gap (key slide)** ·
9. Business risk · 10. What held · 11. Top 4 recommendations · 12. How the fixes work ·
13. Risk heatmap · 14. Wave Two intro · 15. BloodHound · 16. AS-REP Roasting ·
17. Wave Two defenses · 18. Lessons learned · 19. Close & next steps.

## Notes

- Content is drawn entirely from the engagement report. All work was performed in an
  isolated, authorized lab (`corp.local`, host-only network) — no real systems involved.
- Body text is set at 16px+ throughout; slide typography is much larger for room readability.
- To export the whole deck as a PDF handout, open the deck, press `P`, and choose
  "Save as PDF" (landscape). Each slide becomes one page.
