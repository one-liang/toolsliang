import { supportedLocales } from '../../catalog'
import { taiwanCalendarPublishableYears } from './sources'

/**
 * The page each announced year has of its own (ADR-0027). The years come from
 * the reviewed coverage rather than from the data files, because the build
 * configuration reads this list too and cannot resolve the year modules; a unit
 * test holds the two to the same years.
 */
export const calendarPageYears = Array.from(
  { length: taiwanCalendarPublishableYears.lastYear - taiwanCalendarPublishableYears.firstYear + 1 },
  (_, index) => taiwanCalendarPublishableYears.firstYear + index,
)

export function hasCalendarYearPage(year: number) {
  return calendarPageYears.includes(year)
}

/** The locale-free path, as canonical and hreflang links are built from it. */
export function calendarYearPath(year: number) {
  return `/tools/taiwan-calendar/${year}/`
}

export function getCalendarYearRoutes() {
  return supportedLocales.flatMap(locale => calendarPageYears.map(year => `/${locale}${calendarYearPath(year)}`))
}
