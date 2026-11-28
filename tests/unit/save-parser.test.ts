import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { parseSave, type SavePayload } from '../../src/game/save'

describe('Save parser (Requirements 4.5, 4.6, 4.7, 4.8, 4.9)', () => {
  const maxRoom = 5 // matches ROOMS.length in the game
  
  const validPayloadArb = fc.record({
    room: fc.nat({ max: maxRoom - 1 }),
    found: fc.array(fc.string()),
    freed: fc.boolean(),
  })

  const invalidPayloadArb = fc.oneof(
    fc.constant(null),
    fc.integer(),
    fc.float(),
    fc.string(),
    fc.array(fc.anything()),
    fc.record({
      room: fc.oneof(fc.string(), fc.float({ noInteger: true }), fc.constant(-1), fc.constant(maxRoom)),
      found: fc.oneof(
        fc.constant(null),
        fc.integer(),
        fc.array(fc.oneof(fc.integer(), fc.constant(null)))
      ),
      freed: fc.oneof(fc.string(), fc.integer()),
    }),
  )

  it('Property 9: round-trip fidelity — valid payloads load back identically', () => {
    fc.assert(
      fc.property(validPayloadArb, (payload) => {
        const result = parseSave(payload, maxRoom)
        expect(result).not.toBeNull()
        expect(result!.room).toBe(payload.room)
        expect(result!.found).toEqual(payload.found)
        expect(result!.freed).toBe(payload.freed)
      }),
      { numRuns: 200 }
    )
  })

  it('Property 10: invalid payloads return null', () => {
    fc.assert(
      fc.property(invalidPayloadArb, (payload) => {
        const result = parseSave(payload, maxRoom)
        expect(result).toBeNull()
      }),
      { numRuns: 200 }
    )
  })
})
