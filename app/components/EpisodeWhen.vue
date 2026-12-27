<template>
  <time
    v-if="episode.scheduledAt"
    :datetime="episode.scheduledAt"
    :title="new Date(episode.scheduledAt).toLocaleString(locale)"
  >
    {{
      $t(aired ? "embed.card.aired" : "embed.card.airing", [
        timeAgo(new Date(episode.scheduledAt), locale, now),
      ])
    }}
  </time>
</template>

<script setup lang="ts">
const { episode } = defineProps<{ episode: Episode }>();

const { locale } = useI18n();
const now = useMinute();
const aired = computed(
  () => episode.scheduledAt !== null && new Date(episode.scheduledAt) <= now.value,
);
</script>
