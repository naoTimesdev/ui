<template>
  <time
    v-if="episode.scheduledAt"
    :datetime="episode.scheduledAt"
    :title="new Date(episode.scheduledAt).toLocaleString(locale)"
  >
    {{ $t(labelKey, [timeAgo(new Date(episode.scheduledAt), locale, now)]) }}
  </time>
</template>

<script setup lang="ts">
const { episode, kind } = defineProps<{ episode: Episode; kind: Project["kind"] }>();

const { locale } = useI18n();
const now = useMinute();
const passed = computed(
  () => episode.scheduledAt !== null && new Date(episode.scheduledAt) <= now.value,
);
const labelKey = computed(() => {
  if (usesAiringWording(kind)) {
    return passed.value ? "embed.card.aired" : "embed.card.airing";
  }

  return passed.value ? "embed.card.released" : "embed.card.releasing";
});
</script>
