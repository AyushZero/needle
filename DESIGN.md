# Needle visual design

## Product direction

A focused song-challenge tool. The first screen shows the editable song list and a working preview. The receiving screen gives listening lengths, guessing, and the score most of the space. There is no marketing hero, decorative record, filler badge, or slogan.

## Design system

- **Typeface:** system sans-serif throughout; no decorative italics or monospace. Body and inputs 16px; supporting text 14px; headings 28–44px with balanced wrapping.
- **Colors:** canvas `#F6F8F7`, surface `#FFFFFF`, primary text `#19251F`, secondary text `#526159`, border `#D8E1DB`. Accent `#216B46`, hover `#185435`, selected surface `#EAF4EE`. Errors `#A1322B` on `#FFF2EF`.
- **Contrast:** dark green primary buttons with white text. Supporting copy uses the secondary token, not low-opacity gray. Input borders and focus rings remain visible.
- **Spacing:** 4px base; use 8, 12, 16, 24, 32, and 48px. Group labels closely with their inputs, separate song entries by 24px, separate major sections by 32px.
- **Geometry:** panels use a 16px radius with an 8px inset control radius. The inset relationship is outer radius minus the relevant 8px inset, not arbitrary nested rounding. Inputs and buttons share the same 8px radius. Avoid unnecessary nested panels.
- **Layout:** max width 1200px. Desktop builder uses roughly 60% for songs and 40% for preview. The game is a single column up to 760px. Below 760px, use one column, full-width primary actions, and wrapping controls.
- **Hierarchy:** one clear primary action per step: Create challenge, Guess, Next song, Save score. Secondary actions are quiet text or outlined controls. The creator starts with one song and grows to ten.
- **Numbers:** use tabular numerals for times, points, track counts, and leaderboard values.
- **Icons:** only functional play/pause and add/remove affordances; no decorative stars, disks, or icon badges. Text labels carry meaning.
- **Feedback:** disable pending controls, show specific loading copy, announce errors and results through live regions, and animate result appearance for 160ms. Respect reduced-motion preferences.

## Game interaction

Timestamped YouTube links fill the start time immediately, including zero timestamps. Each song can be adjusted independently. Clip lengths are chosen by the receiver: 0.5, 2, 5, 10, 15, 30, and 60 seconds, worth 1000, 800, 600, 400, 250, 100, and 50 points. The longest unlocked clip determines points; replaying is free. A reveal earns zero. Scores are calculated on the server and saved once per game with a visible player name.

Answer matching ignores spacing, punctuation, case, and accents. Titles of five to seven normalized characters allow one edit; titles of eight or more allow up to two edits, never more than 25% of the title. Adjacent swaps count as one edit. Very short titles stay exact. Creators can also specify aliases with `/`.

## User's standing visual-design checklist

1. Delete filler badges.
2. Drop redundant labels.
3. Unitalicize random words.
4. Mono only where needed.
5. Use a design system.
6. Show the actual product.
7. Enlarge the main feature.
8. Group with spacing.
9. Make headlines specific.
10. Emphasize the CTA.
11. Add an accent colour.
12. Keep icons consistent.
13. Remove embellishments.
14. Inner radius = outer − padding.
15. Improve text contrast.
16. Wrap headlines properly.
17. Align by eye, not pixels.
18. Use tabular nums.
19. Add loading states.
20. Animate useful feedback.
21. Whatever design system or palette is used, make an actual visual-design document, not a system-design document.

This file and `AGENTS.md` preserve these preferences for this repository. They do not imply account-wide memory storage.
