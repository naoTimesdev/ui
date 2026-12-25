<template>
  <main
    class="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center"
  >
    <h1 class="text-3xl font-semibold">{{ error.status }}</h1>
    <p class="text-sm">
      {{ $t(error.status === 404 ? "app.notFound" : "app.failed") }}
    </p>
    <UIButton variant="outline" @click="clearError({ redirect: '/' })">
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
