# Map Asset and Coordinate Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Integrate the approved 1280×720 map and add one in-game editor for manually selecting road and tower-pad coordinates.

**Architecture:** BootScene loads the replacement map. mapConfig.js validates and persists coordinates. MapEditor.js owns pointer-based editing. GameScene consumes saved coordinates.

**Tech Stack:** Phaser 4.2.1, JavaScript ES modules, Node built-in test runner.

**Spec:** docs/superpowers/specs/2026-12-02-map-coordinate-editor-design.md

## Global Constraints
- Preserve Phaser/Vite/Capacitor and all existing dependencies.
- Coordinate space is 1280×720.
- Do not infer or pre-populate road or tower coordinates.
- Preserve combat, waves, economy, Match-3, and lower HUD.

## Review Focus
- Empty configuration must not spawn enemies or crash.
- Invalid/unavailable storage must fall back safely.
- Pointer mapping must remain correct after world scaling.
- Toolbar clicks must not add map points.
- Editing one mode must not mutate the other mode.

### Task 1: Configuration storage
Files: create src/data/mapConfig.js and tests/mapConfig.test.js; modify package.json.
- [ ] Test coordinate clamping, storage round-trip, and invalid JSON fallback.
- [ ] Implement normalization, load, and save.
- [ ] Add node --test and run npm test.

### Task 2: Unified editor
Files: create src/systems/MapEditor.js; modify src/scenes/GameScene.js.
- [ ] Add Road and Towers modes.
- [ ] Add points by tap; select and move by dragging.
- [ ] Add Undo, Delete, Clear, Save, JSON export, and return-to-game controls.
- [ ] Use screenToWorld for scaled coordinates.
- [ ] Launch editor with ?editor=1 and prevent gameplay from starting in editor mode.
- [ ] Run tests and inspect the GameScene diff.

### Task 3: Map integration
Files: create public/assets/maps/world-map-new.webp; modify src/scenes/BootScene.js and GameScene.js.
- [ ] Load the new map under world-map.
- [ ] Read road and tower coordinates from saved configuration.
- [ ] Remove old hard-coded route and pad positions.
- [ ] Keep the lower HUD starting at y=720.
- [ ] Run npm test and npm run build; report checks that cannot run in the available environment.
