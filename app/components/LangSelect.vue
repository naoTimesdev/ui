<template>
  <div class="relative">
    <Icon
      name="i-lucide-globe"
      class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
    />
    <select
      :value="shown"
      :aria-label="$t('common.language')"
      class="h-10 cursor-pointer rounded-md border border-muted-foreground/60 bg-background pr-2 pl-9 text-sm text-foreground hover:bg-accent"
      @change="choose"
    >
      <option v-for="item in complete" :key="item.code" :value="item.code">
        {{ item.name }}
      </option>
    </select>
  </div>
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
