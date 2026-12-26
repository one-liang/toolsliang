<script setup lang="ts">
import { Button } from '@/components/ui/button'

/**
 * What a visitor sees instead of a page: an address nothing answers, or a page
 * that failed. Links are plain anchors because the 404 page is sent without
 * scripts, and a failed page needs a fresh load to recover.
 */
const props = defineProps<{ kind: 'missing' | 'failed' }>()
const { locale, alternateLocale, withLocale } = useAppLocale()

const copy = computed(() => ({
  missing: {
    'zh-tw': { title: '找不到這個頁面', body: '網址可能打錯了，或這個頁面已經移除。你可以從工具目錄找到所有可用的工具。' },
    en: { title: 'Page not found', body: 'The address may be mistyped, or the page may have been removed. Every available tool is listed in the tool directory.' },
  },
  failed: {
    'zh-tw': { title: '這個頁面無法顯示', body: '頁面載入時發生問題。請重新整理；如果還是一樣，可以先從工具目錄重新開啟。' },
    en: { title: 'This page could not be shown', body: 'Something went wrong while loading the page. Refresh it, or open it again from the tool directory.' },
  },
})[props.kind][locale.value])
</script>

<template>
  <main id="main-content" class="workspace-page site-message" tabindex="-1">
    <BrandMark />
    <header class="workspace-heading">
      <h1>{{ copy.title }}</h1>
      <p>{{ copy.body }}</p>
    </header>
    <div class="site-message__actions">
      <Button as="a" :href="withLocale('/tools/')">{{ locale === 'en' ? 'Open the tool directory' : '開啟工具目錄' }}</Button>
      <a class="site-message__language" :href="`/${alternateLocale}/`" :lang="locale === 'en' ? 'zh-Hant-TW' : 'en'">
        {{ locale === 'en' ? '前往繁體中文首頁' : 'Go to the English home page' }}
      </a>
    </div>
  </main>
</template>
