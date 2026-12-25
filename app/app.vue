<template>
  <NuxtLoadingIndicator :color="colorMode.value === 'dark' ? '#fff' : '#000'" />
  <main class="min-h-screen">
    <ServerUnavailable v-if="offline" />
    <NuxtLayout v-else>
      <NuxtPage />
    </NuxtLayout>
  </main>
  <NoticeBar />
</template>

<script setup lang="ts">
const colorMode = useColorMode();
const offline = useOffline();
const head = useLocaleHead();

useHead({
  // Menus are outside of the page, so the font has to be on the body
  bodyAttrs: { class: "font-monaspace-xenon" },
  titleTemplate: (title) => (title ? `${title} :: naoTimesUI` : "naoTimesUI"),
  htmlAttrs: {
    lang: () => head.value.htmlAttrs.lang,
    dir: () => head.value.htmlAttrs.dir,
  },
});
</script>
