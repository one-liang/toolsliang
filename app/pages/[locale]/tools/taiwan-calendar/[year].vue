<script setup lang="ts">
import { isSupportedLocale, localeUrl } from '@/features/tools/catalog'
import {
  describeLunarDayMark,
  describeMonthName,
  taiwanCalendarCaveats,
  taiwanCalendarViewErrorMessage,
  weekdayFullNames,
  weekdayNames,
} from '@/features/tools/taiwan-calendar/content'
import { citedEditions, getMonthGrid, type CalendarDay } from '@/features/tools/taiwan-calendar/domain/calendar'
import { taiwanCalendarDatasets } from '@/features/tools/taiwan-calendar/domain/sources'
import { calendarYearPath, hasCalendarYearPage } from '@/features/tools/taiwan-calendar/domain/year-pages'
import { summarizeCalendarYear } from '@/features/tools/taiwan-calendar/domain/year-summary'
import { loadCalendarYear } from '@/features/tools/taiwan-calendar/domain/years'
import {
  calendarYearDescription,
  calendarYearHeading,
  calendarYearSummarySentences,
  calendarYearTitle,
  describeDayFlag,
  describeDayMark,
  describePeriodParts,
  describeRunReasons,
  describeShortDate,
  describeWeekday,
  getCalendarYearPageCopy,
  settledLongWeekends,
} from '@/features/tools/taiwan-calendar/year-page-content'

/**
 * One announced year as a public page (ADR-0027). Everything on it is computed
 * from that year's dataset, so the page has no wording of its own to go stale.
 */
definePageMeta({
  layout: 'app-shell',
  validate: route => isSupportedLocale(String(route.params.locale))
    && /^\d{4}$/.test(String(route.params.year))
    && hasCalendarYearPage(Number(route.params.year)),
})

const route = useRoute()
const { locale, withLocale } = useAppLocale()
const year = Number(route.params.year)
const text = computed(() => getCalendarYearPageCopy(locale.value))

// A long weekend can cross New Year, so the neighbours are read as well.
const [load, previous, next] = await Promise.all([
  loadCalendarYear(year),
  loadNeighbour(year - 1),
  loadNeighbour(year + 1),
])
const calendar = load.ok ? load.calendar : undefined
const summary = calendar ? summarizeCalendarYear(calendar, { previous, next }) : undefined
const refusal = !load.ok && 'refusal' in load ? load.refusal : undefined
const months = calendar
  ? Array.from({ length: 12 }, (_, index) => ({ month: index + 1, weeks: getMonthGrid(calendar, index + 1) }))
  : []

const heading = computed(() => calendarYearHeading(year, locale.value))
const sentences = computed(() => summary ? calendarYearSummarySentences(year, summary, locale.value) : [])
const longWeekends = computed(() => summary ? settledLongWeekends(summary) : [])
const sources = computed(() => {
  const editions = calendar ? citedEditions(calendar.layers) : []
  return taiwanCalendarDatasets
    .map(dataset => ({ dataset, editions: editions.filter(edition => edition.datasetId === dataset.id) }))
    .filter(cited => cited.editions.length)
})

usePageSeo({
  locale,
  path: calendarYearPath(year),
  title: computed(() => calendarYearTitle(year, locale.value)),
  description: computed(() => summary ? calendarYearDescription(year, summary, locale.value) : heading.value),
  image: 'taiwan-calendar',
  structuredData: computed(() => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: text.value.allTools, item: localeUrl(locale.value, '/tools/') },
      { '@type': 'ListItem', position: 2, name: text.value.toolLinkText, item: localeUrl(locale.value, '/tools/taiwan-calendar/') },
      { '@type': 'ListItem', position: 3, name: heading.value, item: localeUrl(locale.value, calendarYearPath(year)) },
    ],
  })),
})

/** A neighbour that is out of range, unannounced or not on this device is simply absent. */
async function loadNeighbour(neighbour: number) {
  const result = await loadCalendarYear(neighbour)
  return result.ok ? result.calendar : undefined
}

function dayFootnote(day: CalendarDay) {
  return day.solarTerm ? day.solarTerm.name : describeLunarDayMark(day.lunar, locale.value)
}
</script>

<template>
  <main id="main-content" class="workspace-page tool-page calendar-year-page" tabindex="-1">
    <nav class="breadcrumbs" :aria-label="locale === 'en' ? 'Breadcrumb' : '麵包屑導覽'">
      <NuxtLink :to="withLocale('/tools/')">{{ text.allTools }}</NuxtLink>
      <span aria-hidden="true">/</span>
      <NuxtLink :to="withLocale('/tools/taiwan-calendar/')">{{ text.toolLinkText }}</NuxtLink>
      <span aria-hidden="true">/</span>
      <span aria-current="page">{{ year }}</span>
    </nav>

    <header class="tool-heading tool-heading--filled category-fill--time-calendar">
      <div class="tool-heading__copy">
        <h1>{{ heading }}</h1>
        <p v-if="sentences.length">{{ sentences.join(locale === 'en' ? ' ' : '') }}</p>
      </div>
    </header>

    <p v-if="refusal" class="calendar-refusal" role="status">{{ taiwanCalendarViewErrorMessage(refusal.code, refusal.year, locale) }}</p>

    <template v-if="calendar && summary">
      <section class="tool-contract" aria-labelledby="year-long-weekends">
        <h2 id="year-long-weekends">{{ text.longWeekendsTitle }}</h2>
        <p>{{ text.longWeekendsIntro }}</p>
        <table class="calendar-year-table" data-long-weekends>
          <thead>
            <tr>
              <th scope="col">{{ text.periodColumn }}</th>
              <th scope="col">{{ text.lengthColumn }}</th>
              <th scope="col">{{ text.reasonColumn }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="run in longWeekends" :key="run.start.date">
              <th scope="row"><template v-for="(part, index) in describePeriodParts(run, year, locale)" :key="part">{{ index ? ' ' : '' }}<span class="calendar-year-table__unbroken">{{ part }}</span></template></th>
              <td>{{ run.length }}</td>
              <td>{{ describeRunReasons(run, locale) }}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section class="tool-contract" aria-labelledby="year-holidays">
        <h2 id="year-holidays">{{ text.holidaysTitle }}</h2>
        <table class="calendar-year-table" data-holidays>
          <thead>
            <tr>
              <th scope="col">{{ text.dateColumn }}</th>
              <th scope="col">{{ text.weekdayColumn }}</th>
              <th scope="col">{{ text.nameColumn }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="day in summary.holidays" :key="day.date">
              <th scope="row"><time class="calendar-year-table__unbroken" :datetime="day.date">{{ describeShortDate(day, year, locale) }}</time></th>
              <td class="calendar-year-table__unbroken">{{ describeWeekday(day, locale) }}</td>
              <td>{{ describeDayMark(day.official, locale) }}</td>
            </tr>
          </tbody>
        </table>
      </section>

      <section v-if="summary.makeupWorkdays.length" class="tool-contract" aria-labelledby="year-makeup">
        <h2 id="year-makeup">{{ text.makeupTitle }}</h2>
        <p>{{ text.makeupIntro }}</p>
        <ul class="calendar-year-makeup">
          <li v-for="day in summary.makeupWorkdays" :key="day.date">
            <time :datetime="day.date">{{ describeShortDate(day, year, locale) }}</time>
          </li>
        </ul>
      </section>

      <section class="tool-contract" aria-labelledby="year-grid">
        <h2 id="year-grid">{{ text.gridTitle }}</h2>
        <p>{{ text.gridIntro }}</p>
        <div class="calendar-year-view">
          <div class="calendar-months">
            <table v-for="item in months" :key="item.month" class="calendar-mini" :data-month="item.month">
              <caption>{{ describeMonthName(item.month, locale) }}</caption>
              <thead>
                <tr>
                  <th v-for="(name, index) in weekdayNames[locale]" :key="name" scope="col">
                    <abbr :title="weekdayFullNames[locale][index]">{{ name }}</abbr>
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(week, index) in item.weeks" :key="index">
                  <td v-for="(day, position) in week" :key="position">
                    <div v-if="day" class="calendar-day calendar-day--compact calendar-day--static" :data-kind="day.official.kind">
                      <span class="calendar-day__number">{{ day.dayOfMonth }}</span>
                      <span class="calendar-day__lunar">{{ dayFootnote(day) }}</span>
                      <span
                        v-if="describeDayFlag(day.official, locale)"
                        class="calendar-day__flag"
                        :data-flag="day.official.kind === 'makeup-workday' ? 'work' : 'off'"
                      >{{ describeDayFlag(day.official, locale) }}</span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="tool-contract tool-contract--sources" aria-labelledby="year-sources">
        <h2 id="year-sources">{{ text.sourcesTitle }}</h2>
        <p>{{ taiwanCalendarCaveats['government-agency-scope'][locale] }}</p>
        <p>{{ taiwanCalendarCaveats['edition-may-change'][locale] }}</p>
        <ul class="tool-contract__source-list">
          <li v-for="cited in sources" :key="cited.dataset.id">
            <a :href="cited.dataset.url" target="_blank" rel="noopener noreferrer">{{ cited.dataset.name[locale] }}</a>
            <span>{{ cited.dataset.publisher[locale] }}</span>
            <span v-for="edition in cited.editions" :key="edition.checksum">{{ edition.edition }} · <time :datetime="edition.publishedAt">{{ edition.publishedAt }}</time></span>
            <span><a :href="cited.dataset.licenceUrl" target="_blank" rel="noopener noreferrer">{{ cited.dataset.licence[locale] }}</a></span>
          </li>
        </ul>
      </section>
    </template>

    <p class="calendar-year-page__tools">
      {{ text.toolLinkPrefix }}<NuxtLink :to="withLocale('/tools/taiwan-calendar/')">{{ text.toolLinkText }}</NuxtLink>{{ text.toolLinkMiddle }}<NuxtLink :to="withLocale('/tools/working-day-calculator/')">{{ text.workingDayLinkText }}</NuxtLink>{{ text.toolLinkSuffix }}
    </p>

    <CalendarYearLinks :locale="locale" :current="year" />
  </main>
</template>
