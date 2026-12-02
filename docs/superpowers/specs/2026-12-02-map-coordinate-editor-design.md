# Map Asset and Coordinate Editor — Design

## Intent
Replace the old level artwork with the approved 1280×720 map and provide one in-game editor for manually choosing the enemy road and tower-pad positions.

## Goals
- Load the supplied map under the existing world-map texture key.
- Keep all map coordinates in a fixed 1280×720 design space.
- Provide a single editor with Road and Towers modes.
- Support add, select, drag, undo, delete, clear, save, and JSON export.
- Persist coordinates in browser storage and load them in normal gameplay.
- Preserve combat, Match-3, economy, waves, and the lower HUD.

## Non-goals
- Do not detect or infer road/tower coordinates automatically.
- Do not pre-populate route or tower coordinates.
- Do not change combat balance or gameplay systems.

## Constraints
- Keep Phaser 4.2.1 and the current Vite/Capacitor stack.
- Keep the map at 1280×720; lower HUD begins at y=720.
- Add no runtime dependencies.

## Approaches
- Retain the two existing separate editors: rejected because they do not provide one editing workflow or persistence.
- Add one MapEditor system plus a map-config module: selected because it isolates editor behavior from GameScene and stores both coordinate sets together.
- Build a separate editor application: rejected because it adds another tool and deployment flow.

## Behavior
- The editor opens with ?editor=1 and does not start gameplay.
- Road mode adds ordered spline points; points can be selected and dragged.
- Towers mode adds build-pad centers; points can be selected and dragged.
- Undo removes the last point in the active mode; Delete removes the selected point; Clear clears the active mode.
- Save persists both arrays. Export displays the complete JSON.
- Gameplay uses saved coordinates. With fewer than two road points, enemies do not spawn; stale route or pad coordinates are not used.
