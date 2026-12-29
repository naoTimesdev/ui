<template>
  <div v-if="siteKey" class="flex flex-col gap-2">
    <!-- As high as the widget, so that nothing moves -->
    <div ref="box" class="min-h-16.25" />
    <FormError :text="failed ? $t('app.captchaFailed') : undefined" />
  </div>
</template>

<script setup lang="ts">
const token = defineModel<string | null>();

const { locale } = useI18n();
const colorMode = useColorMode();
const auth = useAuth();

const box = useTemplateRef("box");
const siteKey = ref<string | null>();
const failed = ref(false);
let widget: string | undefined;
let isGone = false;

/** The closest one that Turnstile has */
const languages: Record<string, string> = { jv: "id", su: "id", "ms-Arab": "ms" };

async function render() {
  try {
    const turnstile = await loadTurnstile();

    if (isGone || !box.value) {
      return;
    }

    if (widget) {
      turnstile.remove(widget);
    }

    token.value = undefined;
    widget = turnstile.render(box.value, {
      sitekey: siteKey.value,
      language: languages[locale.value] ?? locale.value,
      theme: colorMode.value === "dark" ? "dark" : "light",
      // The flexible one needs 300 pixels
      size: box.value.clientWidth < 300 ? "compact" : "flexible",
      // Only `token` starts it again
      "refresh-expired": "manual",
      callback: (answer: string) => {
        failed.value = false;
        token.value = answer;
      },
      "expired-callback": () => {
        token.value = undefined;
      },
      "error-callback": () => {
        failed.value = true;
      },
    });
  } catch {
    failed.value = true;
  }
}

watch(token, async (now, before) => {
  if (before && now === undefined && widget) {
    (await loadTurnstile()).reset(widget);
  }
});
watch([locale, () => colorMode.value], () => {
  if (siteKey.value) {
    render();
  }
});
onMounted(async () => {
  token.value = undefined;

  try {
    siteKey.value = (await auth.request(TurnstileQuery)).turnstileSiteKey;
  } catch {
    // Sending the form tells what is wrong
    siteKey.value = null;
  }

  if (siteKey.value) {
    await nextTick();
    await render();
  } else {
    token.value = null;
  }
});
onBeforeUnmount(async () => {
  isGone = true;

  if (widget) {
    (await loadTurnstile()).remove(widget);
  }
});
</script>
