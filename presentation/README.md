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

## Deck structure (21 slides)

1. Title · 2. Author's note (what this is/isn't) · 3. The bottom line · 4. At a glance ·
5. Kill chain · 6. Recon · 7. Payload & delivery · 8. Control achieved ·
**9. The detection gap (key slide)** · 10. Business risk · 11. What held ·
12. Top 4 recommendations · 13. How the fixes work · 14. Risk heatmap ·
15. Wave Two intro (planned) · 16. Wave Two escalation plan · 17. Wave Two first two moves ·
18. Wave Two defenses · 19. Lessons learned · 20. Acknowledgments · 21. Close & next steps.

> Scope note: aligned to the **Wave One report**. Wave One is presented as executed work;
> Wave Two is framed throughout as a *planned roadmap* (not yet run), matching the report.

## Notes

- Content is drawn entirely from the engagement report. All work was performed in an
  isolated, authorized lab (`corp.local`, host-only network) — no real systems involved.
- Body text is set at 16px+ throughout; slide typography is much larger for room readability.
- To export the whole deck as a PDF handout, open the deck, press `P`, and choose
  "Save as PDF" (landscape). Each slide becomes one page.
