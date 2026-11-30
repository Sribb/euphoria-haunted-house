import { describe, it, expect } from "vitest";
import * as fc from "fast-check";
import { mapState, type MapState, type RoomMapState } from "../../src/ui/map";
import type { RoomScript } from "../../src/game/room";

// Create mock rooms for testing
const mockRooms: RoomScript[] = [
  { name: "The Foyer", num: 1 } as unknown as RoomScript,
  { name: "The Cellar", num: 2 } as unknown as RoomScript,
  { name: "The Clock Tower", num: 3 } as unknown as RoomScript,
  { name: "The Portrait Gallery", num: 4 } as unknown as RoomScript,
  { name: "The Kitchen", num: 5 } as unknown as RoomScript,
];

const NUM_ROOMS = mockRooms.length;
const indexArb = fc.integer({ min: 0, max: NUM_ROOMS - 1 });
const candlesArb = fc.integer({ min: 0, max: 3 });
const freedArb = fc.boolean();

describe("mapState()", () => {
  describe("Property 1: Exactly one room is marked as the player's location", () => {
    it("should have exactly one room with isHere === true", () => {
      fc.assert(
        fc.property(indexArb, candlesArb, freedArb, (idx, candles, freed) => {
          const state = mapState(mockRooms, idx, candles, freed);
          const hereCount = state.rooms.filter((r: RoomMapState) => r.isHere).length;
          expect(hereCount).toBe(1);
        }),
        { numRuns: 200 }
      );
    });
  });

  describe("Property 2: All rooms before the current room are freed", () => {
    it("should mark all rooms with index < currentIndex as 'freed'", () => {
      fc.assert(
        fc.property(indexArb, candlesArb, freedArb, (idx, candles, freed) => {
          const state = mapState(mockRooms, idx, candles, freed);
          for (let i = 0; i < idx; i++) {
            expect(state.rooms[i].state).toBe("freed");
          }
        }),
        { numRuns: 200 }
      );
    });
  });

  describe("Property 3: All rooms after the current room are locked", () => {
    it("should mark all rooms with index > currentIndex as 'locked'", () => {
      fc.assert(
        fc.property(indexArb, candlesArb, freedArb, (idx, candles, freed) => {
          const state = mapState(mockRooms, idx, candles, freed);
          for (let i = idx + 1; i < NUM_ROOMS; i++) {
            expect(state.rooms[i].state).toBe("locked");
          }
        }),
        { numRuns: 200 }
      );
    });
  });

  describe("Property 4: The current room's state depends only on the freed flag", () => {
    it("should mark current room as 'freed' when freed is true, 'current' when false", () => {
      fc.assert(
        fc.property(indexArb, candlesArb, freedArb, (idx, candles, freed) => {
          const state = mapState(mockRooms, idx, candles, freed);
          if (freed) {
            expect(state.rooms[idx].state).toBe("freed");
          } else {
            expect(state.rooms[idx].state).toBe("current");
          }
        }),
        { numRuns: 200 }
      );
    });
  });

  describe("Property 5: The nextStep string always names the right room (and never contains 'the The')", () => {
    it("should name current room when state is 'current', next room when freed, never contain 'the The'", () => {
      fc.assert(
        fc.property(indexArb, candlesArb, freedArb, (idx, candles, freed) => {
          const state: MapState = mapState(mockRooms, idx, candles, freed);

          // Never contains "the The"
          expect(state.nextStep).not.toContain("the The");

          const currentName = mockRooms[idx].name;
          const simpleName = currentName.startsWith("The ") ? currentName.slice(4) : currentName;

          if (state.rooms[idx].state === "current") {
            if (candles < 3) {
              expect(state.nextStep).toContain(simpleName);
              expect(state.nextStep).toContain("light the three candles");
            } else {
              expect(state.nextStep).toContain(simpleName);
              expect(state.nextStep).toContain("face the ghost");
            }
          } else if (state.rooms[idx].state === "freed" && idx < NUM_ROOMS - 1) {
            const nextName = mockRooms[idx + 1].name;
            const nextSimple = nextName.startsWith("The ") ? nextName.slice(4) : nextName;
            expect(state.nextStep).toContain(nextSimple);
            expect(state.nextStep).toContain("walk through the open door");
          } else if (idx === NUM_ROOMS - 1 && freed) {
            expect(state.nextStep).toBe("Every ghost is at peace.");
          }
        }),
        { numRuns: 200 }
      );
    });
  });

  describe("Property 6: Locked rooms always have 0 candles, freed rooms always have 3", () => {
    it("should set candlesLit to 3 for freed rooms, 0 for locked rooms, actual for current", () => {
      fc.assert(
        fc.property(indexArb, candlesArb, freedArb, (idx, candles, freed) => {
          const state = mapState(mockRooms, idx, candles, freed);
          for (let i = 0; i < NUM_ROOMS; i++) {
            const room = state.rooms[i];
            if (room.state === "freed") {
              expect(room.candlesLit).toBe(3);
            } else if (room.state === "locked") {
              expect(room.candlesLit).toBe(0);
            } else if (room.state === "current") {
              expect(room.candlesLit).toBe(candles);
            }
          }
        }),
        { numRuns: 200 }
      );
    });
  });

  describe("Property 7: mapState() never throws on invalid input", () => {
    it("should clamp out-of-range inputs and return valid state", () => {
      fc.assert(
        fc.property(
          fc.integer({ min: -10, max: NUM_ROOMS + 10 }),
          fc.integer({ min: -10, max: 10 }),
          fc.boolean(),
          (idx, candles, freed) => {
            const state = mapState(mockRooms, idx, candles, freed);
            expect(state.rooms.length).toBe(NUM_ROOMS);
            expect(
              state.rooms.every((r: RoomMapState) => r.state === "freed" || r.state === "current" || r.state === "locked")
            ).toBe(true);
            expect(state.nextStep).toMatch(/^(Next:|Every)/);
          }
        ),
        { numRuns: 200 }
      );
    });
  });
});
