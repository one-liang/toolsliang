<script setup lang="ts">
import type { LocaleCode } from '@/features/tools/catalog'
import { describeYearOption } from '@/features/tools/taiwan-calendar/content'
import { calendarPageYears, calendarYearPath } from '@/features/tools/taiwan-calendar/domain/year-pages'
import { getCalendarYearPageCopy } from '@/features/tools/taiwan-calendar/year-page-content'

/**
 * Plain links to the year pages, newest first. They live outside the
 * interactive calendar on purpose: picking a year there stays in the tab, and
 * following one of these is an ordinary visit to another page (ADR-0027).
 */
const props = defineProps<{ locale: LocaleCode; current?: number }>()
const title = computed(() => getCalendarYearPageCopy(props.locale).yearLinksTitle)
const years = [...calendarPageYears].reverse()
</script>

<template>
  <nav class="tool-contract calendar-year-links" aria-labelledby="calendar-year-links-title">
    <div class="tool-section-heading">
      <h2 id="calendar-year-links-title">{{ title }}</h2>
    </div>
    <ul>
      <li v-for="year in years" :key="year">
        <NuxtLink :to="`/${locale}${calendarYearPath(year)}`" :aria-current="year === current ? 'page' : undefined">{{ describeYearOption(year, locale) }}</NuxtLink>
      </li>
    </ul>
  </nav>
</template>
