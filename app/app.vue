<script setup lang="ts">
import { deployTarget } from '@/features/deploy/environment'

const { environment } = deployTarget
</script>

<template>
  <NuxtLoadingIndicator color="var(--color-primary)" :height="3" />
  <EnvironmentNotice v-if="environment !== 'production'" :environment="environment" />
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
