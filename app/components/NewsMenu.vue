<template>
  <UIDropdownMenu @update:open="(isOpen: boolean) => isOpen && news.markSeen()">
    <UIDropdownMenuTrigger as-child>
      <button
        type="button"
        class="relative flex size-9 items-center justify-center rounded-md transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
        :aria-label="$t(news.unread.value ? 'news.unread' : 'news.header')"
      >
        <Icon name="i-lucide-megaphone" class="size-5" />
        <span
          v-if="news.unread.value"
          class="absolute end-1 top-1 size-2.5 rounded-full border-2 border-card bg-primary"
        />
      </button>
    </UIDropdownMenuTrigger>
    <UIDropdownMenuContent align="end" class="w-80">
      <UIDropdownMenuLabel>{{ $t("news.header") }}</UIDropdownMenuLabel>
      <UIDropdownMenuSeparator />
      <UIDropdownMenuItem
        v-for="item in news.latest.value"
        :key="item.id"
        class="flex-col items-start gap-0.5"
        @select="navigateTo(`/dashboard/news/${item.id}`)"
      >
        <span class="line-clamp-2 font-semibold wrap-anywhere">{{ item.title }}</span>
        <NewsDate :date="item.publishedAt" class="text-xs text-muted-foreground" />
      </UIDropdownMenuItem>
      <p
        v-if="news.latest.value.length === 0"
        class="px-2 py-1.5 text-sm text-muted-foreground"
      >
        {{ $t("news.none") }}
      </p>
      <UIDropdownMenuSeparator />
      <UIDropdownMenuItem @select="navigateTo('/dashboard/news')">
        {{ $t("news.all") }}
        <Icon name="i-lucide-arrow-right" class="ms-auto size-4 rtl:rotate-180" />
      </UIDropdownMenuItem>
    </UIDropdownMenuContent>
  </UIDropdownMenu>
</template>

<script setup lang="ts">
const news = useNews();
</script>
