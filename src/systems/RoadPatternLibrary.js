/**
 * Road macro-pattern registry.
 *
 * Entries are deliberately data-only. Do not add guessed PNG mappings here:
 * each pattern must be registered only after its source sprite has been
 * visually inspected and its footprint/ports have been measured.
 */
export const ROAD_PATTERN_LIBRARY = Object.freeze([]);

export function validateRoadPattern(pattern) {
  if (!pattern || !pattern.id || !Array.isArray(pattern.footprint) || !Array.isArray(pattern.ports)) {
    return { valid: false, errors: ['Pattern requires id, footprint and ports'] };
  }
  if (!pattern.footprint.length || !pattern.ports.length) {
    return { valid: false, errors: ['Pattern footprint and ports cannot be empty'] };
  }
  return { valid: true, errors: [] };
}
