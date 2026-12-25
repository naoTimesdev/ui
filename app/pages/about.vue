<template>
  <h1 class="text-xl font-semibold">{{ $t("about.header") }}</h1>
  <p class="text-sm">{{ $t("about.text") }}</p>
  <ul class="flex flex-col gap-3 text-sm">
    <li v-for="{ name, url, icon } in links" :key="url" class="flex items-center gap-2.5">
      <Icon :name="icon" class="size-4 text-muted-foreground" />
      <a
        :href="url"
        target="_blank"
        rel="noopener noreferrer"
        class="underline underline-offset-4"
        >{{ name }}</a
      >
    </li>
  </ul>
  <section class="flex flex-col gap-2 text-sm">
    <h2 class="font-semibold">{{ $t("about.thanks") }}</h2>
    <p>{{ $t("about.people") }}</p>
    <ul class="list-inside list-disc">
      <li v-for="{ name, url, by } in CREDITS" :key="url">
        <a
          :href="url"
          target="_blank"
          rel="noopener noreferrer"
          class="underline underline-offset-4"
          >{{ name }}</a
        >
        ({{ by }})
      </li>
    </ul>
  </section>
  <NuxtLink to="/" class="self-start text-sm underline underline-offset-4">
    {{ $t("common.back") }}
  </NuxtLink>
</template>

<script setup lang="ts">
definePageMeta({ layout: "auth" });

// What the design of the embed and of the RSS preview came from
const CREDITS = [
  {
    name: "are-we-there-yet",
    url: "https://github.com/GrygrFlzr/are-we-there-yet",
    by: "GrygrFlzr",
  },
  {
    name: "Embed Visualizer",
    url: "https://github.com/leovoel/embed-visualizer",
    by: "leovoel",
  },
];

const { t } = useI18n();
const links = computed(() => [
  {
    name: t("app.source"),
    url: "https://github.com/naoTimesdev/ui",
    icon: "i-lucide-code-xml",
  },
  { name: t("about.docs"), url: "https://naoti.me/docs", icon: "i-lucide-book-open" },
  {
    name: t("about.support"),
    url: "https://trakteer.id/noaione",
    icon: "i-lucide-heart",
  },
]);

useHead({ title: () => t("about.header") });
</script>
