# Design QA — continent flow celebration

## Reference

- Source: `assets/Phase_The_Descent_.mp4`
- Reviewed frames: `.expo/reference-frames/frame-012.jpg` through `frame-018.jpg`
- Visual sequence: selected tile glows gold, light travels out across the board, then the Pacific and Atlantic edges illuminate in their own colors.

## Implementation comparison

- The collected continent and every tile on both downhill ocean paths use the same gold, rounded-square glow.
- Tiles illuminate outward from the continent in path order until both routes reach their ocean borders.
- There are no connecting lines or circular ripples.
- The pale-gold border, bright yellow overlay, outer glow, and white inset highlight maintain strong contrast across every purchasable terrain palette.
- Shared cells are rendered once at their earliest path step, avoiding stacked effects where the two routes overlap.
- Reduced-motion mode preserves the sequence with much shorter delays.

## Interaction QA

- The terrain board claims touch on contact, including vertical gestures.
- The parent gameplay `ScrollView` is disabled while a board gesture is active.
- Gesture termination is refused until release, preventing the page from stealing a downward swipe on small screens.
- A swipe below the movement threshold does not move the marker.

---

# Design QA — Play Store screenshot set

## Evidence

- Source visual truth: the five user-supplied Play Store reference images in `C:\Users\Aditya\AppData\Local\Temp\codex-clipboard-*.png`.
- Combined reference/implementation comparison: `store-assets/screenshots/reference-comparison.png`.
- Rendered implementation overview: `store-assets/screenshots/final/contact-sheet.png`.
- Focused implementation evidence: `store-assets/screenshots/final/02-read-the-terrain.png` and `store-assets/screenshots/final/06-outrun-the-storm.png`.
- Template: `store-assets/screenshots/play-store-screenshot-template.html`.

## Normalization and state

- Final store assets: 1080 × 1920 px, portrait 9:16.
- HTML artboard: 1080 × 1920 CSS px.
- Browser capture viewport: 1280 × 720 CSS px. The portrait artboard was rotated and rendered at 2/3 scale into one browser frame, captured at 1280 × 720, rotated back to 720 × 1280, then resized to 1080 × 1920 with Lanczos resampling.
- Reference images have mixed gallery dimensions and were normalized as contain-fit thumbnails in the combined comparison board; fidelity was judged as design-language alignment, not pixel-identical cloning of one gallery example.
- Captured app states: home, level 6 elevation tutorial, swipe tutorial, two-ocean guide, Trail Step hint, live Time Trial, unlocked expedition map, and Themes collection.

## Full-view comparison

- The implementation follows the shared reference pattern: one benefit-led headline, a short explanatory line, a high-contrast colored backdrop, and a large device crop featuring real product UI.
- The eight panels form a coherent narrative and remain distinguishable through accent color, headline, and app state while retaining a consistent brand lockup and layout.
- Device crops are intentionally oversized and extend below the 9:16 frame, matching the reference gallery's store-optimized compositions.

## Focused-region comparison

- Typography: Space Grotesk is used consistently at display and utility weights; headlines remain within safe margins and preserve strong mobile-store readability.
- Spacing and layout rhythm: top branding, headline block, annotation chips, and device frame use consistent vertical anchors across all eight assets.
- Colors and tokens: every panel is derived from the game's purple, cyan, teal, gold, and pale topographic palette; the Time Trial panel appropriately switches to the mode's dark violet treatment.
- Image quality and asset fidelity: every device screen uses a real browser-captured app image, the actual game icon is reused, and no gameplay art is replaced with placeholders.
- Copy and content: claims are supported by the app—elevation costs, two-ocean paths, Survey and Trail Step hints, Endless Time Trial, 50 crossings, 25 themes, and 90 cosmetic items.

## Findings

- No actionable P0, P1, or P2 differences remain.
- [P3] The intentional oversized phone crops hide some lower-page controls on several panels. This preserves headline prominence and matches the source-gallery convention; no fix is required for the current set.

## Interaction and runtime checks

- Tested the Levels developer toggle, Themes tab, level 6 tutorial progression, marker movement, Trail Step completion, and Time Trial rendering in the browser preview.
- The browser console contained no errors during the final capture pass; only a React Native Web pointer-events deprecation warning was observed.

## Comparison history

- Pass 1 found blank device screens on panels 2, 3, 4, 7, and 8 because capture occurred before their raster images finished decoding (P1).
- Fix: added image-load verification before each export and recaptured the entire set.
- Pass 2 evidence: `store-assets/screenshots/reference-comparison.png` shows all eight real app screens loaded and correctly framed. No P0/P1/P2 findings remain.

## Implementation checklist

- Keep the eight final PNGs and editable query-driven HTML template together.
- Re-export through the template after any headline or app-screen change.
- Upload the numbered PNGs to Play Console in order.

final result: passed

## Result

Final result: passed. The effect follows the supplied reference's gold-origin → sequential glowing tiles → ocean sequence while retaining the app's existing top-down grid aesthetic.

---

# Design QA — Play Store gameplay set, revision 2

## Evidence

- Source visual truth: the five user-supplied Play Store reference images at `C:\Users\Aditya\AppData\Local\Temp\codex-clipboard-*.png`.
- Combined full-view comparison: `store-assets/screenshots/_work/design-qa-comparison-v2.png`.
- Rendered implementation: `store-assets/screenshots/final/contact-sheet.png`.
- Focused evidence: `store-assets/screenshots/final/04-8x8-now-it-gets-serious.png` and `store-assets/screenshots/final/05-9x9-master-the-mountain.png`.
- Editable implementation: `store-assets/screenshots/play-store-screenshot-template.html`.

## Normalization and state

- Every final asset is 1080 × 1920 px (portrait 9:16) from a 1080 × 1920 CSS artboard.
- Each gameplay source was captured live from the app at 720 × 1280 px, replacing the earlier 430 × 764 sources.
- Export viewport: 1280 × 720 CSS px at device density 1. The portrait artboard was rotated at 2/3 scale, captured in one frame, rotated back, and resized with Lanczos resampling.
- States represented: 4×4 level 4, 5×5 level 7, 7×7 level 26, 8×8 level 36, 9×9 level 46, live Time Trial, 8×8 level 38 with visible hint controls, and final 9×9 level 50.

## Required fidelity surfaces

- Fonts and typography: Space Grotesk renders at consistent display and utility weights; all headlines remain inside safe margins and are legible at store-gallery size.
- Spacing and layout rhythm: the brand, headline, chips, and device anchor share consistent positions across all eight panels. The full HUD stays clear of the frame edge.
- Colors and visual tokens: pastel panels use the app's violet, cyan, teal, and gold palette; Time Trial uses its dark violet mode color.
- Image quality and asset fidelity: all eight product images are genuine 720 × 1280 live app captures. No screen, icon, gameplay tile, or UI asset is mocked or approximated.
- Copy and content: every headline is paired with the corresponding visible board or mode. Board-size and target-count chips match the screen beneath them.

## Findings

- No actionable P0, P1, or P2 findings remain.
- [P3] The device continues below the lower store frame on purpose, matching the supplied gallery references while keeping the complete top HUD and the full board visible.

## Browser and interaction checks

- Verified all eight `?slide=` states and the high-resolution `?capture=2` export state in the in-app browser.
- Verified exported artboard bounds exactly fill the 1280 × 720 capture viewport; no gray export gutter remains.
- Browser logs contained no runtime errors. The only warning was the existing React Native Web `pointerEvents` deprecation warning from the app preview.

## Comparison history

- Revision 1 user findings: low-resolution gameplay, copy/screen mismatches, the simulated notch covering hearts/coins, and no 8×8 or 9×9 boards (P1).
- Fixes: recaptured gameplay at 720 × 1280; replaced all menu/help screens with matching gameplay; removed the notch overlay; added dedicated 8×8 and 9×9 panels; rewrote the copy around visible gameplay and supported features.
- Revision 2 export finding: the first revised export left a 100 px capture gutter that became a gray bottom strip after rotation (P1).
- Fix: absolutely anchored the rotated artboard at the viewport origin and re-exported all eight panels.
- Post-fix evidence: `store-assets/screenshots/_work/design-qa-comparison-v2.png` and `store-assets/screenshots/final/contact-sheet.png` show sharp gameplay, matching copy, unobstructed HUDs, and edge-to-edge 9:16 canvases.

## Implementation checklist

- Keep the eight numbered final PNGs in their current sequence.
- Use the HTML template for future copy or screen substitutions.
- Upload the 1080 × 1920 PNGs to Play Console in order.

final result: passed

---

# Design QA — progressed gameplay replacements

## Evidence

- Source visual truth: the four initial-state panels archived in `store-assets/screenshots/_work/replaced-initial/`.
- Revised implementation: the four `_new.png` panels in `store-assets/screenshots/final/`.
- Side-by-side comparison: `store-assets/screenshots/_work/design-qa-progress-comparison.png`.
- Final eight-panel overview: `store-assets/screenshots/final/contact-sheet.png`.

## Normalization and state

- Before and after assets are both 1080 × 1920 px at the same 9:16 crop and density.
- Revised gameplay sources were captured at 720 × 1280 px and rendered through the unchanged store template.
- States: 7×7 with 4/7 visited, 8×8 with 4/11 visited, 8×8 with 2/8 visited plus the real gold hint beacon, and final 9×9 with 4/14 visited.

## Required fidelity surfaces

- Fonts and typography: unchanged from the approved set.
- Spacing and layout rhythm: unchanged title, chip, phone, and crop positions.
- Colors and tokens: unchanged template palette; gold visited borders and the gold hint beacon come from the app's gameplay UI.
- Image quality and asset fidelity: all four replacements use real app-rendered board states, with matching energy, visited counts, marker positions, and target highlights.
- Copy and content: approved headlines remain unchanged and continue to match the visible board size and feature.

## Findings and history

- Earlier P1: four large-board panels showed only untouched starting states, making the gallery feel less active.
- Fix: replaced those panels with progressed route states and a genuine post-hint state.
- Post-fix comparison shows visible collected tiles, reduced energy, updated visited counts, moved markers, and a clearly labeled next-target beacon.
- No actionable P0, P1, or P2 findings remain.

final result: passed
