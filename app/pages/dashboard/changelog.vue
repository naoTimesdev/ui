<template>
  <h1 class="text-xl font-semibold">
    {{ $t("changelog.header") }}
    <span class="ms-1 text-sm font-normal text-muted-foreground">{{ version }}</span>
  </h1>
  <!-- Only written in Indonesian -->
  <div lang="id" dir="ltr" class="flex max-w-3xl flex-col gap-4">
    <UIPanel v-for="{ name, text } in versions" :key="name" :title="name">
      <DiscordText :text class="text-sm leading-relaxed" />
    </UIPanel>
  </div>
</template>

<script setup lang="ts">
import changelog from "~~/CHANGELOG.md?raw";
import { version } from "~~/package.json";

definePageMeta({ layout: "dashboard" });

const { t } = useI18n();
const versions = changelog
  .split(/^## /m)
  .slice(1)
  .map((part) => {
    const [name = "", ...lines] = part.split("\n");

    return { name, text: lines.join("\n").trim() };
  });

useHead({ title: () => t("changelog.header") });
</script>
