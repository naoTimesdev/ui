<template>
  <div class="relative">
    <Icon
      name="i-lucide-globe"
      class="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2"
    />
    <select
      :value="locale"
      :aria-label="$t('common.language')"
      class="h-10 cursor-pointer rounded-md border border-muted-foreground/60 bg-background ps-9 pe-2 text-sm text-foreground hover:bg-accent"
      @change="choose"
    >
      <option v-for="item in locales" :key="item.code" :value="item.code">
        {{ item.name }}
      </option>
    </select>
  </div>
</template>

<script setup lang="ts">
const { locale, locales, setLocale } = useI18n();

function choose(event: Event) {
  setLocale((event.target as HTMLSelectElement).value as typeof locale.value);
}
</script>
