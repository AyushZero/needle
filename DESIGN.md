# Needle visual design

## Product direction

A focused song-challenge tool with the original Needle personality: a vinyl logo, spinning music disc, soft sage surfaces, lime accents, and expressive typography. The first screen shows the editable song list and a working preview. The receiving screen gives listening lengths, guessing, and the score most of the space.

The user's latest preference explicitly restores the original font, colors, logo, and music disc. Interpret the 21-point checklist as a request for clear hierarchy and polish, not removal of this character. The record is intentional and spins only during playback. Preserve these features in future revisions.

## Design system

- **Typeface:** DM Sans for body and controls; Manrope for the wordmark and headings, with system sans-serif fallbacks. Body and inputs 16px; supporting text 14px; headings 32–56px with balanced wrapping. No random italics or monospace.
- **Colors:** canvas `#F5F6F2`, surface `#FFFFFF`, player surface `#EEF1E7`, primary text `#242621`, secondary text `#5E6854`, border `#D9DDD1`. Lime accent `#D5EB93`, hover `#C6E27A`, dark olive `#3F542B`. Errors `#A1322B` on `#FFF2EF`.
- **Contrast:** lime primary buttons with dark olive text. Supporting copy uses a readable olive token rather than the original pale gray. Input borders and focus rings remain visible.
- **Spacing:** 4px base; use 8, 12, 16, 24, 32, and 48px. Group labels closely with their inputs, separate song entries by 24px, separate major sections by 32px.
- **Geometry:** panels use a 16px radius with an 8px inset control radius. The inset relationship is outer radius minus the relevant 8px inset, not arbitrary nested rounding. Inputs and buttons share the same 8px radius. Avoid unnecessary nested panels.
- **Layout:** max width 1200px. Desktop builder uses roughly 60% for songs and 40% for preview. The game is a single column up to 760px. Below 760px, use one column, full-width primary actions, and wrapping controls.
- **Hierarchy:** one clear primary action per step: Create challenge, Guess, Next song, Save score. Secondary actions are quiet text or outlined controls. The creator starts with one song and grows to ten.
- **Numbers:** use tabular numerals for times, points, track counts, and leaderboard values.
- **Icons:** restore the original vinyl wordmark symbol and music disc. Use simple play/pause and add/remove affordances consistently; no filler badges or unrelated decorative stars. Text labels carry meaning.
- **Feedback:** disable pending controls, show specific loading copy, announce errors and results through live regions, and animate result appearance for 160ms. Respect reduced-motion preferences.

## Game interaction

### Appearance

The header theme button offers Light, Dark, and Auto; Auto follows the system color scheme live. A separate GTAVI button reveals Light and Dark options to its right on mouse hover or click, with click support for touch and keyboard. Escape and outside clicks close the panel. Choices persist locally across visits, and system changes only apply in Auto mode.

Original Light preserves sage/lime. Dark uses charcoal-green canvas `#151914`, surface `#20261D`, off-white text `#EDF1E7`, and lime accents. GTAVI Light uses sunset pink canvas `#FFF3F8`, plum text `#302343`, and pink/cyan accents. GTAVI Dark uses midnight purple `#171326`, surface `#241D36`, pale pink text `#FFF1FA`, and neon pink `#F5A7CF`. These are original Vice City-inspired color treatments, not official game assets. All variants retain the same typography, layout, controls, vinyl logo, and playback disc. Theme-specific tokens cover fields, buttons, errors, progress, and record labels to preserve contrast.

Pasting a YouTube link suggests a song title. Show the original video title as context, keep the answer field editable, and let the creator edit it directly without a confirmation checkbox. Never overwrite a manually entered title when a lookup finishes. On lookup failure, allow manual entry.

Timestamped YouTube links fill the start time immediately, including zero timestamps. Each song can be adjusted independently. Clip lengths are chosen by the receiver: 0.5, 2, 5, 10, 15, 30, and 60 seconds, worth 1000, 800, 600, 400, 250, 100, and 50 points. The longest unlocked clip determines points; replaying is free. A reveal earns zero. Scores are calculated on the server and saved once per game with a visible player name.

Answer matching ignores spacing, punctuation, case, and accents. Titles of five to seven normalized characters allow one edit; titles of eight or more allow up to two edits, never more than 25% of the title. Adjacent swaps count as one edit. Very short titles stay exact. Creators can also specify aliases with `/`.

Wrong guesses deduct 100 points from the current song's remaining potential score, with a zero floor. Show the new available score immediately and replay only the unlocked clip. Correct answers and reveals unlock continued full-song playback from the listening position. Keep pause/resume available between rounds and on the final results screen. Advancing to the next song stops the previous one. Remove the YouTube-player disclosure; the record and music controls remain the player interface. Keep previously earned round results unchanged.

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

The vinyl centre is a second play/pause button. Keep the existing lower control; both share playback state, loading locks, and keyboard access. The centre icon stays upright while the record spins.

The stationary centre button covers the entire record label, hiding NEEDLE/SIDE A cleanly. Both playback controls use filled SVG icons with matching visual weight. After a correct answer or reveal, the video thumbnail fills the player background beneath a 68–92% theme-coloured wash. Clear artwork for the next round to avoid answer spoilers; failed images retain the normal card surface.

Reveal backgrounds use the widescreen thumbnail to avoid baked-in letterbox borders, fading smoothly from an opaque card-colour top into the artwork. Space toggles playback outside text fields and interactive controls, including on the results screen.

The creation result includes a separate leaderboard URL with copy and view actions. This read-only view does not start a session or load the music player; it provides Refresh, an empty state, and a link to play the challenge.
