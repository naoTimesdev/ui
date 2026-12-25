<template>
  <section class="flex flex-col gap-4">
    <h2 class="font-semibold">{{ $t("embedCode.header") }}</h2>
    <div class="flex flex-wrap items-end gap-3">
      <UIField :label="$t('common.language')">
        <UISelect v-model="lang">
          <option v-for="item in locales" :key="item.code" :value="item.code">
            {{ item.name }}
          </option>
        </UISelect>
      </UIField>
      <UIField :label="$t('embedCode.color')">
        <UISelect v-model="accent">
          <option v-for="item in ValidAccent" :key="item" :value="item">
            {{ $t(`embedCode.colors.${item}`) }}
          </option>
        </UISelect>
      </UIField>
      <UIField :label="$t('embedCode.theme')">
        <UISelect v-model="theme">
          <option value="false">{{ $t("embedCode.light") }}</option>
          <option value="true">{{ $t("embedCode.dark") }}</option>
        </UISelect>
      </UIField>
    </div>
    <pre
      class="overflow-x-auto rounded-md border bg-muted p-3 text-xs"
    ><code>{{ code }}</code></pre>
    <div class="flex gap-2">
      <UIButton variant="outline" size="sm" @click="copy">
        {{ $t("common.copy") }}
      </UIButton>
      <UIButton variant="ghost" size="sm" as="a" :href="url" target="_blank">
        {{ $t("embedCode.open") }}
      </UIButton>
    </div>
  </section>
</template>

<script setup lang="ts">
const { serverId } = defineProps<{ serverId: string }>();

const { locale, locales, t } = useI18n();
const { tell, fail } = useNotice();
const { domainUrl } = useRuntimeConfig().public;

const lang = ref<string>(locale.value);
const accent = ref<ColorAccent>("green");
const theme = ref("false");

const url = computed(() => {
  const address = new URL("/embed", domainUrl);
  const options = { lang: lang.value, accent: accent.value, dark: theme.value };

  address.searchParams.set("id", serverId);
  address.hash = new URLSearchParams(options).toString();

  return address.toString();
});
const code = computed(
  () =>
    `<iframe src="${url.value}" title="naoTimes" width="100%" height="600" style="border: 0"></iframe>`,
);

async function copy() {
  try {
    await navigator.clipboard.writeText(code.value);
    tell(t("common.copied"));
  } catch (error) {
    fail(error);
  }
}
</script>
