import { describe, expect, it } from 'vitest'
import { supportedLocales, type LocaleCode } from '@/features/tools/catalog'
import type { CalendarYear } from '@/features/tools/taiwan-calendar/domain/calendar'
import { calendarPageYears, calendarYearPath, getCalendarYearRoutes, hasCalendarYearPage } from '@/features/tools/taiwan-calendar/domain/year-pages'
import { summarizeCalendarYear } from '@/features/tools/taiwan-calendar/domain/year-summary'
import { availableYears, loadCalendarYear } from '@/features/tools/taiwan-calendar/domain/years'
import {
  calendarYearDescription,
  calendarYearHeading,
  calendarYearSummarySentences,
  calendarYearTitle,
  describePeriod,
  describeRunReasons,
  getCalendarYearPageCopy,
  settledLongWeekends,
} from '@/features/tools/taiwan-calendar/year-page-content'
import { technicalTermsIn } from './support/technical-terms'

async function openYear(year: number): Promise<CalendarYear | undefined> {
  const load = await loadCalendarYear(year)
  return load.ok ? load.calendar : undefined
}

async function summaryOf(year: number) {
  const [calendar, previous, next] = await Promise.all([openYear(year), openYear(year - 1), openYear(year + 1)])
  return summarizeCalendarYear(calendar!, { previous, next })
}

describe('which years have a page (ADR-0027)', () => {
  it('is exactly the years whose data ships with the build', () => {
    expect(calendarPageYears).toEqual(availableYears)
  })

  it('gives each of them one address per locale, and none to an unannounced year', () => {
    expect(getCalendarYearRoutes()).toHaveLength(calendarPageYears.length * supportedLocales.length)
    expect(getCalendarYearRoutes()).toContain('/zh-tw/tools/taiwan-calendar/2027/')
    expect(getCalendarYearRoutes()).toContain('/en/tools/taiwan-calendar/2027/')
    expect(calendarYearPath(2027)).toBe('/tools/taiwan-calendar/2027/')
    expect(hasCalendarYearPage(calendarPageYears.at(-1)! + 1)).toBe(false)
    expect(hasCalendarYearPage(calendarPageYears[0]! - 1)).toBe(false)
  })
})

describe('what a year page computes', () => {
  /**
   * The DGPA's own announcement of the ROC 116 calendar: 121 days off and nine
   * runs of three days or more, the ninth of which crosses into 2028.
   */
  it('agrees with the announced totals of 2027', async () => {
    const summary = await summaryOf(2027)

    expect(summary.daysOff).toBe(121)
    expect(summary.makeupWorkdays).toEqual([])
    expect(settledLongWeekends(summary).map(run => [run.start.date, run.end.date, run.length])).toEqual([
      ['2027-01-01', '2027-01-03', 3],
      ['2027-02-04', '2027-02-10', 7],
      ['2027-02-27', '2027-03-01', 3],
      ['2027-04-03', '2027-04-06', 4],
      ['2027-04-30', '2027-05-02', 3],
      ['2027-10-09', '2027-10-11', 3],
      ['2027-10-23', '2027-10-25', 3],
      ['2027-12-24', '2027-12-26', 3],
    ])
    expect(summary.longWeekends.filter(run => run.continuesIntoUnannouncedYear).map(run => run.start.date)).toEqual(['2027-12-31'])
  })

  it('agrees with the announced totals of 2026', async () => {
    const summary = await summaryOf(2026)

    expect(summary.daysOff).toBe(120)
    expect(settledLongWeekends(summary)).toHaveLength(9)
    expect(Math.max(...settledLongWeekends(summary).map(run => run.length))).toBe(9)
  })

  it('joins a long weekend across New Year when both years are known, on both pages', async () => {
    const crossing = ['2022-12-31', '2023-01-02', 3]

    for (const year of [2022, 2023]) {
      const summary = await summaryOf(year)
      expect(summary.longWeekends.map(run => [run.start.date, run.end.date, run.length]), String(year)).toContainEqual(crossing)
    }
  })

  it('never lists an ordinary weekend, and keeps a makeup workday out of every run', async () => {
    for (const year of calendarPageYears) {
      const summary = await summaryOf(year)
      const makeup = new Set(summary.makeupWorkdays.map(day => day.date))
      for (const run of summary.longWeekends) {
        expect(run.named.length, run.start.date).toBeGreaterThan(0)
        expect([...makeup].some(date => date >= run.start.date && date <= run.end.date), run.start.date).toBe(false)
      }
    }
  })
})

describe('what a year page says', () => {
  it('puts the year people search for in the title, with its ROC year', () => {
    expect(calendarYearTitle(2027, 'zh-tw')).toBe('2027 年行事曆（民國 116 年）：國定假日與連假')
    expect(calendarYearTitle(2027, 'en')).toBe('Taiwan Calendar 2027: Public Holidays and Long Weekends')
    expect(calendarYearHeading(2027, 'en')).toContain('ROC 116')
  })

  it('answers with the numbers of that year, and admits what 2028 has not settled', async () => {
    const summary = await summaryOf(2027)

    expect(calendarYearSummarySentences(2027, summary, 'zh-tw').join('')).toBe(
      '2027 年政府行政機關連同週末共放假 121 天，三天以上的連假有 8 個。最長的是 2 月 4 日到 2 月 10 日，共 7 天。這一年沒有補班日。12 月 31 日起的假期會接到 2028 年，那一年的辦公日曆表還沒公告。',
    )
    expect(calendarYearSummarySentences(2027, summary, 'en').join(' ')).toContain('has not been announced yet')
    expect(describeRunReasons(settledLongWeekends(summary)[1]!, 'zh-tw')).toBe('小年夜、農曆除夕、春節')
    expect(describeRunReasons(summary.longWeekends.at(-1)!, 'zh-tw')).toBe('補假')
  })

  it('names the other year when a run starts or ends outside the page', async () => {
    const run = (await summaryOf(2023)).longWeekends[0]!

    expect(describePeriod(run, 2023, 'zh-tw')).toBe('2022 年 12 月 31 日到 1 月 2 日')
    expect(describePeriod(run, 2022, 'en')).toBe('31 December to 2 January 2023')
  })

  it('never repeats the promise that the year stays on the device, which a public address cannot keep', () => {
    const promises = /只留在(?:這台|此)?裝置|不會寫進網址|stays? on this device|never written into the URL/

    for (const locale of supportedLocales) {
      for (const text of Object.values(getCalendarYearPageCopy(locale))) expect(text).not.toMatch(promises)
    }
  })

  it('is written in plain language in both locales', async () => {
    const summary = await summaryOf(2025)
    const spoken = (locale: LocaleCode) => [
      ...Object.values(getCalendarYearPageCopy(locale)),
      calendarYearTitle(2025, locale),
      calendarYearDescription(2025, summary, locale),
      ...calendarYearSummarySentences(2025, summary, locale),
    ]

    for (const locale of supportedLocales) {
      for (const text of spoken(locale)) {
        expect(text.trim()).not.toBe('')
        expect(technicalTermsIn('taiwan-calendar', text, locale), text).toEqual([])
      }
    }
  })
})
