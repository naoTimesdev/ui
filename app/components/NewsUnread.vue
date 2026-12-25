<template>
  <div
    v-if="unread"
    class="flex items-center gap-x-4 rounded-lg border bg-card p-4 text-sm"
  >
    <Icon name="i-lucide-megaphone" class="size-5 shrink-0 text-primary" />
    <div class="min-w-0 grow wrap-anywhere">
      <p class="font-semibold">{{ unread.title }}</p>
      <NewsDate :date="unread.publishedAt" class="text-xs text-muted-foreground" />
    </div>
    <UIButton :as="NuxtLink" :to="`/dashboard/news/${unread.id}`" size="sm">
      {{ $t("news.read") }}
    </UIButton>
    <button
      type="button"
      class="shrink-0"
      :aria-label="$t('common.close')"
      @click="markSeen"
    >
      <Icon name="i-lucide-x" class="block size-4" />
    </button>
  </div>
</template>

<script setup lang="ts">
import { NuxtLink } from "#components";

const { unread, markSeen } = useNews();
</script>
