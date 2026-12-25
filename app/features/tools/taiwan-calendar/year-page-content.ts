import { hasLocalizedCopy, type LocaleCode, type LocalizedCopy } from '../catalog'
import { describeDayFlag, describeDayMark, weekdayFullNames } from './content'
import type { CalendarDay } from './domain/calendar'
import { rocEpochOffset } from './domain/reference'
import type { CalendarYearSummary, LongWeekend } from './domain/year-summary'

/**
 * The words of a year page (ADR-0027). A year page is a public document, not
 * the interactive calendar, so it never repeats that tool's promise that the
 * year you pick stays on this device: opening the page asks the site for it.
 */
const yearPageCopyEntries = {
  allTools: { 'zh-tw': '全部工具', en: 'All tools' },
  longWeekendsTitle: { 'zh-tw': '連假一覽', en: 'Long weekends' },
  longWeekendsIntro: {
    'zh-tw': '連續三天以上放假，而且不只是一般週末，才列在這裡。',
    en: 'Runs of three or more days off that are more than an ordinary weekend.',
  },
  periodColumn: { 'zh-tw': '期間', en: 'Dates' },
  lengthColumn: { 'zh-tw': '天數', en: 'Days' },
  reasonColumn: { 'zh-tw': '放假原因', en: 'Why' },
  holidaysTitle: { 'zh-tw': '國定假日與補假', en: 'Public holidays and substitute days off' },
  dateColumn: { 'zh-tw': '日期', en: 'Date' },
  weekdayColumn: { 'zh-tw': '星期', en: 'Weekday' },
  nameColumn: { 'zh-tw': '名稱', en: 'Holiday' },
  makeupTitle: { 'zh-tw': '補班日', en: 'Makeup workdays' },
  makeupIntro: { 'zh-tw': '這些週六要上班：', en: 'These Saturdays are workdays:' },
  gridTitle: { 'zh-tw': '整年月曆', en: 'The whole year' },
  gridIntro: {
    'zh-tw': '日期下方是農曆或節氣；「休」是國定假日、補假或調整放假，「班」是補班日。',
    en: 'Under each date is its lunar date or solar term. “Off” marks a national, substitute, or adjusted holiday; “Work” marks a makeup workday.',
  },
  sourcesTitle: { 'zh-tw': '資料來源與適用範圍', en: 'Sources and scope' },
  toolLinkPrefix: { 'zh-tw': '想查某一天的農曆、節氣或放假狀況，請用', en: 'To look up a single day, use the interactive ' },
  toolLinkText: { 'zh-tw': '台灣行事曆', en: 'Taiwan Calendar' },
  toolLinkMiddle: { 'zh-tw': '；要算第幾個工作天，請用', en: '; to count working days, use the ' },
  workingDayLinkText: { 'zh-tw': '工作天計算', en: 'Working Day Calculator' },
  toolLinkSuffix: { 'zh-tw': '。', en: '.' },
  yearLinksTitle: { 'zh-tw': '各年度的放假日與連假', en: 'Holidays and long weekends by year' },
} satisfies Record<string, LocalizedCopy>

export type CalendarYearPageCopyKey = keyof typeof yearPageCopyEntries

const yearPageIssues = Object.entries(yearPageCopyEntries)
  .filter(([, value]) => !hasLocalizedCopy(value))
  .map(([key]) => `[year-page:${key}] requires both locales`)
if (yearPageIssues.length) throw new Error(`Invalid calendar year page copy:\n${yearPageIssues.join('\n')}`)

export function getCalendarYearPageCopy(locale: LocaleCode) {
  return Object.fromEntries(
    Object.entries(yearPageCopyEntries).map(([key, value]) => [key, value[locale]]),
  ) as Record<CalendarYearPageCopyKey, string>
}

export function calendarYearHeading(year: number, locale: LocaleCode) {
  return locale === 'en'
    ? `Taiwan Calendar ${year} (ROC ${year - rocEpochOffset})`
    : `${year} 年行事曆（民國 ${year - rocEpochOffset} 年）`
}

export function calendarYearTitle(year: number, locale: LocaleCode) {
  return locale === 'en'
    ? `Taiwan Calendar ${year}: Public Holidays and Long Weekends`
    : `${calendarYearHeading(year, locale)}：國定假日與連假`
}

export function calendarYearDescription(year: number, summary: CalendarYearSummary, locale: LocaleCode) {
  const settled = settledLongWeekends(summary).length

  return locale === 'en'
    ? `Taiwan's government offices have ${summary.daysOff} days off in ${year}, with ${count(settled, 'long weekend')} of three days or more. See every public holiday, substitute day off, and lunar date, from the official office calendar.`
    : `${year} 年（民國 ${year - rocEpochOffset} 年）政府機關放假 ${summary.daysOff} 天，三天以上連假 ${settled} 個。國定假日、補假、補班日、農曆與節氣一頁看完，依人事行政總處公告的辦公日曆表整理。`
}

/** The answer the page opens with, computed from the year so it can never disagree with the tables below it. */
export function calendarYearSummarySentences(year: number, summary: CalendarYearSummary, locale: LocaleCode): string[] {
  const en = locale === 'en'
  const settled = settledLongWeekends(summary)
  const longest = settled.reduce<LongWeekend | undefined>(
    (best, candidate) => !best || candidate.length > best.length ? candidate : best, undefined)
  const makeup = summary.makeupWorkdays.length
  const open = summary.longWeekends.find(run => run.continuesIntoUnannouncedYear)

  return [
    en
      ? `Government offices have ${summary.daysOff} days off in ${year}, weekends included, with ${count(settled.length, 'long weekend')} of three days or more.`
      : `${year} 年政府行政機關連同週末共放假 ${summary.daysOff} 天，三天以上的連假有 ${settled.length} 個。`,
    longest
      ? en
        ? `The longest runs from ${describePeriod(longest, year, locale)}, ${longest.length} days.`
        : `最長的是 ${describePeriod(longest, year, locale)}，共 ${longest.length} 天。`
      : '',
    en
      ? makeup ? `The year has ${count(makeup, 'makeup workday')}.` : 'There is no makeup workday this year.'
      : makeup ? `這一年有 ${makeup} 個補班日。` : '這一年沒有補班日。',
    open
      ? en
        ? `The days off from ${describeShortDate(open.start, year, locale)} run into ${year + 1}, whose office calendar has not been announced yet.`
        : `${describeShortDate(open.start, year, locale)}起的假期會接到 ${year + 1} 年，那一年的辦公日曆表還沒公告。`
      : '',
  ].filter(Boolean)
}

export function settledLongWeekends(summary: CalendarYearSummary) {
  return summary.longWeekends.filter(run => !run.continuesIntoUnannouncedYear)
}

/** A date inside the page's own year; one that belongs to a neighbour carries its year. */
export function describeShortDate(day: CalendarDay, pageYear: number, locale: LocaleCode) {
  const year = Number(day.date.slice(0, 4))
  const written = locale === 'en'
    ? new Date(`${day.date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
    : `${day.month} 月 ${day.dayOfMonth} 日`
  if (year === pageYear) return written

  return locale === 'en' ? `${written} ${year}` : `${year} 年 ${written}`
}

export function describeWeekday(day: CalendarDay, locale: LocaleCode) {
  return weekdayFullNames[locale][day.isoWeekday % 7]!
}

/** A period in the two pieces a narrow column may break between, so a date itself never splits. */
export function describePeriodParts(run: LongWeekend, pageYear: number, locale: LocaleCode): [string, string] {
  const start = describeShortDate(run.start, pageYear, locale)
  return [locale === 'en' ? `${start} to` : `${start}到`, describeShortDate(run.end, pageYear, locale)]
}

export function describePeriod(run: LongWeekend, pageYear: number, locale: LocaleCode) {
  return describePeriodParts(run, pageYear, locale).join(' ')
}

/**
 * What makes a run more than a weekend, each reason once and in date order. A
 * substitute day only follows from the holiday beside it, so it is named when
 * it is the whole reason and left to the holiday table otherwise.
 */
export function describeRunReasons(run: LongWeekend, locale: LocaleCode) {
  const holidays = run.named.filter(day => day.official.kind === 'national-holiday')
  const reasons = holidays.length ? holidays : run.named
  return [...new Set(reasons.map(day => describeDayMark(day.official, locale)))].join(locale === 'en' ? ', ' : '、')
}

export { describeDayFlag, describeDayMark }

function count(value: number, noun: string) {
  return `${value} ${noun}${value === 1 ? '' : 's'}`
}
