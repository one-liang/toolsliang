<script setup lang="ts">
import type { LocaleCode } from '@/features/tools/catalog'
import { getRelatedTools } from '@/features/tools/related'

const props = defineProps<{ slug: string; locale: LocaleCode }>()
const tools = computed(() => getRelatedTools(props.slug))
</script>

<template>
  <section v-if="tools.length" class="related-tools" aria-labelledby="related-tools-title">
    <h2 id="related-tools-title">{{ locale === 'en' ? 'Related tools' : '相關工具' }}</h2>
    <div class="related-tools__grid">
      <ToolCard v-for="tool in tools" :key="tool.slug" :tool="tool" :locale="locale" />
    </div>
  </section>
</template>
