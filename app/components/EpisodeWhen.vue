<template>
  <time
    v-if="episode.airDate"
    :datetime="episode.airDate"
    :title="new Date(episode.airDate).toLocaleString(locale)"
  >
    {{
      $t(aired ? "embed.card.aired" : "embed.card.airing", [
        timeAgo(new Date(episode.airDate), locale, now),
      ])
    }}
  </time>
</template>

<script setup lang="ts">
const { episode } = defineProps<{ episode: Episode }>();

const { locale } = useI18n();
const now = useMinute();
const aired = computed(
  () => episode.airDate !== null && new Date(episode.airDate) <= now.value,
);
</script>
