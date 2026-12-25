<template>
  <article class="flex flex-col gap-4 wrap-anywhere">
    <header class="flex flex-wrap items-start gap-x-4 gap-y-3">
      <div class="min-w-0 grow basis-60">
        <h2 class="text-xl font-bold">{{ title }}</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          <NewsDate :date="publishedAt" />
        </p>
      </div>
      <slot name="actions" />
    </header>
    <DiscordText v-if="body" :text="body" class="max-w-3xl text-sm leading-relaxed" />
    <UIButton
      v-if="site"
      as="a"
      variant="outline"
      size="sm"
      class="max-w-full self-start"
      icon="external-link"
      :href="link"
      target="_blank"
      rel="noopener noreferrer"
    >
      <span class="truncate">{{ $t("news.more", { site }) }}</span>
    </UIButton>
  </article>
</template>

<script setup lang="ts">
const { link } = defineProps<{
  title: string;
  body: string;
  publishedAt: string;
  link?: string | null;
}>();

/** Where the link goes, or nothing while it is not finished in the editor */
const site = computed(() => {
  const url = link && URL.canParse(link) ? new URL(link) : undefined;

  return url && /^https?:$/.test(url.protocol)
    ? url.host.replace(/^www\./, "")
    : undefined;
});
</script>
