<template>
  <select
    :value="shown"
    :aria-label="$t('common.language')"
    class="rounded-sm bg-background text-sm text-muted-foreground"
    @change="choose"
  >
    <option v-for="item in complete" :key="item.code" :value="item.code">
      {{ item.name }}
    </option>
  </select>
</template>

<script setup lang="ts">
const { locale, locales, setLocale } = useI18n();

// The other languages only have the texts of the embed
const complete = computed(() =>
  locales.value.filter(({ code }) => code === "id" || code === "en"),
);
// Same as `fallbackLocale`
const shown = computed(() => (["en", "ja"].includes(locale.value) ? "en" : "id"));

function choose(event: Event) {
  setLocale((event.target as HTMLSelectElement).value as typeof locale.value);
}
</script>
