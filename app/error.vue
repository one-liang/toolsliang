<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const { locale } = useAppLocale()
const kind = computed(() => props.error.statusCode === 404 ? 'missing' as const : 'failed' as const)

useHead(() => ({
  title: kind.value === 'missing'
    ? (locale.value === 'en' ? 'Page not found' : '找不到這個頁面')
    : (locale.value === 'en' ? 'This page could not be shown' : '這個頁面無法顯示'),
  meta: [{ name: 'robots', content: 'noindex, follow' }],
}))
</script>

<template>
  <SiteMessage :kind="kind" />
</template>
