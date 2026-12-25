import type { CalendarDay, CalendarYear } from './calendar'

/**
 * What a year page says about its year, read off the same assembled days the
 * interactive calendar draws. Nothing is written by hand, so a reissued year
 * changes the page by changing its data.
 */

/** A run of days off that a visitor would call a long weekend (ADR-0027). */
export interface LongWeekend {
  start: CalendarDay
  end: CalendarDay
  length: number
  /** The days inside the run that are more than an ordinary weekend. */
  named: CalendarDay[]
  /**
   * The run reaches 31 December and the next year is not announced, so it may
   * go on. Its length counts only the days that are settled.
   */
  continuesIntoUnannouncedYear: boolean
}

export interface CalendarYearSummary {
  daysOff: number
  /** National holidays, substitute days and adjusted days off, in date order. */
  holidays: CalendarDay[]
  makeupWorkdays: CalendarDay[]
  longWeekends: LongWeekend[]
}

const MINIMUM_LONG_WEEKEND_DAYS = 3

export function isDayOff(day: CalendarDay) {
  return day.official.kind !== 'workday' && day.official.kind !== 'makeup-workday'
}

function isNamedDayOff(day: CalendarDay) {
  return isDayOff(day) && day.official.kind !== 'weekend'
}

/**
 * The neighbouring years are optional because the first published year has no
 * predecessor here and the last one's successor is not announced yet.
 */
export function summarizeCalendarYear(
  calendar: CalendarYear,
  neighbours: { previous?: CalendarYear, next?: CalendarYear } = {},
): CalendarYearSummary {
  return {
    daysOff: calendar.days.filter(isDayOff).length,
    holidays: calendar.days.filter(isNamedDayOff),
    makeupWorkdays: calendar.days.filter(day => day.official.kind === 'makeup-workday'),
    longWeekends: findLongWeekends(calendar, neighbours),
  }
}

function findLongWeekends(
  calendar: CalendarYear,
  { previous, next }: { previous?: CalendarYear, next?: CalendarYear },
): LongWeekend[] {
  const days = [...previous?.days ?? [], ...calendar.days, ...next?.days ?? []]
  const longWeekends: LongWeekend[] = []
  let run: CalendarDay[] = []

  const close = (reachesUnannouncedYear: boolean) => {
    const named = run.filter(isNamedDayOff)
    const touchesYear = run.some(day => day.date.startsWith(`${calendar.year}-`))
    const longEnough = run.length >= MINIMUM_LONG_WEEKEND_DAYS

    if (touchesYear && named.length && (longEnough || reachesUnannouncedYear)) {
      longWeekends.push({
        start: run[0]!,
        end: run.at(-1)!,
        length: run.length,
        named,
        continuesIntoUnannouncedYear: reachesUnannouncedYear,
      })
    }
    run = []
  }

  for (const day of days) {
    if (isDayOff(day)) run.push(day)
    else if (run.length) close(false)
  }
  if (run.length) close(!next)

  return longWeekends
}
