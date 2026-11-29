# Procedural map generator

The map generator is isolated from the live gameplay scene.

## Preview

Run the existing Vite dev server and open:

`/?mapgen=1`

Optional deterministic seed:

`/?mapgen=1&seed=12345`

Use **НОВАЯ КАРТА** to generate the next seed. **КОПИРОВАТЬ SEED** copies a reproducible URL.

## Current generator rules

- Logical playfield: 1280 × 714, matching the map region above the existing game HUD.
- Seeded PRNG: the same seed produces the same controls, route, tower pads and decoration.
- Road: smooth Catmull–Rom spline between left-side entrance and right-side castle.
- Route points progress from left to right to prevent loops.
- Seven tower pads are placed beside the road with minimum separation and road clearance.
- Decorative objects are filtered away from the road and pads.
- Validation checks route bounds, segment intersections, pad count, pad bounds, road clearance and pad spacing.

## Scope

This is the first isolated generation/preview pass. It does not replace `world-map.jpg`, the live gameplay route, or `TOWER_PADS`. The preview currently uses procedural terrain/road rendering so route geometry and placement rules can be verified before the next pass integrates the imported Eraser ground, road and vegetation tiles.
