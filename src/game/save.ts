export type SavePayload = { room: number; found: string[]; freed: boolean };

/**
 * Parse and validate a save payload from JSON.
 *
 * Full validation: room must be a non-negative integer within bounds,
 * found must be an array of strings, and freed must be a boolean.
 */
export function parseSave(raw: unknown, maxRoom: number): SavePayload | null {
  if (!raw || typeof raw !== "object") return null;

  const obj = raw as Record<string, unknown>;

  // Validate room
  if (
    !("room" in obj) ||
    typeof obj.room !== "number" ||
    !Number.isInteger(obj.room) ||
    obj.room < 0 ||
    obj.room >= maxRoom
  ) {
    return null;
  }

  // Validate found
  if (!("found" in obj) || !Array.isArray(obj.found) || !obj.found.every((item) => typeof item === "string")) {
    return null;
  }

  // Validate freed
  if (!("freed" in obj) || typeof obj.freed !== "boolean") {
    return null;
  }

  return {
    room: obj.room as number,
    found: obj.found as string[],
    freed: obj.freed as boolean,
  };
}
