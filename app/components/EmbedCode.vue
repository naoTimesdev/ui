<template>
  <UIPanel :title="$t('embedCode.header')">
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
      <UIButton variant="outline" size="sm" @click="copy(code)">
        <Icon name="i-lucide-copy" class="size-4" />
        {{ $t("common.copy") }}
      </UIButton>
      <UIButton variant="ghost" size="sm" as="a" :href="url" target="_blank">
        <Icon name="i-lucide-external-link" class="size-4" />
        {{ $t("embedCode.open") }}
      </UIButton>
    </div>
  </UIPanel>
</template>

<script setup lang="ts">
const { serverId } = defineProps<{ serverId: string }>();

const { locale, locales } = useI18n();
const copy = useCopy();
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
</script>
