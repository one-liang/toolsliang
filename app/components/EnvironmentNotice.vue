<script setup lang="ts">
import type { DeployEnvironment } from '@/features/deploy/environment'

/** Tells a tester which site they are on; production never renders it. */
const props = defineProps<{ environment: Exclude<DeployEnvironment, 'production'> }>()
const { locale } = useAppLocale()

const label = computed(() => ({
  preview: { 'zh-tw': '功能預覽', en: 'Feature preview' },
  staging: { 'zh-tw': '測試站', en: 'Staging' },
  'release-candidate': { 'zh-tw': '發布候選', en: 'Release candidate' },
})[props.environment][locale.value])
</script>

<template>
  <p class="environment-notice" :data-environment="environment">
    {{ locale === 'en' ? `${label}: this is not the live site.` : `${label}：這不是正式網站。` }}
  </p>
</template>
