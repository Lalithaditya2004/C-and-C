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

## Result

Final result: passed. The effect follows the supplied reference's gold-origin → sequential glowing tiles → ocean sequence while retaining the app's existing top-down grid aesthetic.
