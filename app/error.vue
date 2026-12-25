<template>
  <main
    class="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center"
  >
    <AppLogo class="mb-4 text-2xl" />
    <h1 class="text-6xl font-semibold text-primary">{{ error.status }}</h1>
    <p class="text-sm">
      {{ $t(error.status === 404 ? "app.notFound" : "app.failed") }}
    </p>
    <UIButton icon="arrow-left" variant="outline" @click="clearError({ redirect: '/' })">
      {{ $t("common.back") }}
    </UIButton>
  </main>
</template>

<script setup lang="ts">
import type { NuxtError } from "#app";

const { error } = defineProps<{ error: NuxtError }>();

useHead({
  title: () => String(error.status),
  bodyAttrs: { class: "font-monaspace-xenon" },
});
</script>
