<script setup lang="ts">
import { isSupportedLocale } from '@/features/tools/catalog'

/** Prerendered once per language and served by the host as its `404.html`. */
definePageMeta({
  layout: false,
  validate: route => isSupportedLocale(String(route.params.locale)),
})

const { locale } = useAppLocale()

useHead(() => ({
  title: locale.value === 'en' ? 'Page not found' : '找不到這個頁面',
  meta: [{ name: 'robots', content: 'noindex, follow' }],
}))
</script>

<template>
  <SiteMessage kind="missing" />
</template>
