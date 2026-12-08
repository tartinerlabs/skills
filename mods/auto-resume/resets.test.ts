import { describe, expect, test as it } from 'claude-code/testing'

import { resetFromMessage } from './hooks/resets'

const NOW = Date.parse('2026-10-07T10:00:00Z')

describe('resetFromMessage', () => {
  // 18:00 on 7 Oct in Singapore, 06:00 in New York (EDT).
  const now = NOW

  it('should read a time later today in the named zone', () => {
    expect(resetFromMessage("You've hit your 5-hour limit · resets 11:50pm (Asia/Singapore)", now)).toBe(Date.parse('2026-10-07T15:50:00Z'))
  })

  it('should read a time already past today as tomorrow', () => {
    expect(resetFromMessage("You've hit your weekly limit · resets 4pm (Asia/Singapore)", now)).toBe(Date.parse('2026-10-08T08:00:00Z'))
  })

  it('should read a date and time for any limit name', () => {
    expect(
      resetFromMessage("You've hit your Fable limit · resets Nov 25 at 4pm (Asia/Singapore). Switch to another model to continue.", now),
    ).toBe(Date.parse('2026-11-25T08:00:00Z'))
  })

  it('should read a date behind now as next year', () => {
    expect(resetFromMessage("You've hit your Fable limit · resets Jan 2 at 9am (Asia/Singapore)", now)).toBe(Date.parse('2027-01-02T01:00:00Z'))
  })

  it("should follow the zone's daylight saving offset", () => {
    expect(resetFromMessage("You've hit your session limit · resets 9am (America/New_York)", now)).toBe(Date.parse('2026-10-07T13:00:00Z'))
    expect(resetFromMessage("You've hit your session limit · resets Dec 1 at 9am (America/New_York)", now)).toBe(Date.parse('2026-12-01T14:00:00Z'))
  })

  it('should take the second of a time the clocks repeat when the first has passed', () => {
    // 06:10 UTC on 1 Nov is 1:10am EST, after the first 1:30am (05:30 UTC, EDT) and before the second.
    const fallBack = Date.parse('2026-11-01T06:10:00Z')
    expect(resetFromMessage("You've hit your 5-hour limit · resets 1:30am (America/New_York)", fallBack)).toBe(Date.parse('2026-11-01T06:30:00Z'))
    expect(resetFromMessage("You've hit your 5-hour limit · resets 1:30am (America/New_York)", Date.parse('2026-11-01T05:10:00Z'))).toBe(
      Date.parse('2026-11-01T05:30:00Z'),
    )
  })

  it('should read a time the clocks skip with the offset before the change', () => {
    // 2:30am on 8 Mar does not exist in New York; read as EST it is 07:30 UTC, 3:30am EDT.
    expect(resetFromMessage("You've hit your 5-hour limit · resets Mar 8 at 2:30am (America/New_York)", Date.parse('2027-03-08T05:00:00Z'))).toBe(
      Date.parse('2027-03-08T07:30:00Z'),
    )
  })

  it('should read 12am as midnight and 12pm as noon', () => {
    expect(resetFromMessage("You've hit your 5-hour limit · resets 12:20am (Asia/Singapore)", now)).toBe(Date.parse('2026-10-07T16:20:00Z'))
    expect(resetFromMessage("You've hit your 5-hour limit · resets Oct 8 at 12pm (Asia/Singapore)", now)).toBe(Date.parse('2026-10-08T04:00:00Z'))
  })

  it('should give nothing for a message without a reset or with an unknown zone', () => {
    expect(resetFromMessage('Limit reached.', now)).toBeNull()
    expect(resetFromMessage("You've hit your limit · resets 4pm (Mars/Olympus)", now)).toBeNull()
  })
})
