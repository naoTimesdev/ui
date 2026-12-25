<template>
  <UIPanel :title="$t('apiKey.header')" flush>
    <template #actions>
      <UIButton icon="plus" variant="outline" size="sm" @click="start">
        {{ $t("apiKey.add") }}
      </UIButton>
    </template>
    <ul v-if="keys.length" class="divide-y text-sm">
      <li
        v-for="key in keys"
        :key="key.id"
        class="flex items-center justify-between gap-2 px-4 py-3 sm:px-5"
      >
        <span class="min-w-0 wrap-anywhere">
          {{ key.name }}
          <span class="block text-xs text-muted-foreground">
            {{ day(key.created) }} ·
            {{ key.capabilities.map((item) => $t(`apiKey.can.${item}`)).join(", ") }}
          </span>
        </span>
        <ConfirmDialog
          :title="$t('apiKey.deleteTitle', { name: key.name })"
          :text="$t('apiKey.deleteText')"
          :action="$t('common.remove')"
          :run="() => remove(key.id)"
        >
          <UIButton
            icon="trash-2"
            variant="outline"
            size="sm"
            :aria-label="$t('apiKey.removeName', { name: key.name })"
          >
            {{ $t("common.remove") }}
          </UIButton>
        </ConfirmDialog>
      </li>
    </ul>
    <UIDialog v-model:open="isOpen" :title="$t('apiKey.add')">
      <template v-if="secret">
        <p class="text-sm">{{ $t("apiKey.once") }}</p>
        <code class="rounded-md border bg-muted p-3 text-xs wrap-anywhere select-all">{{
          secret
        }}</code>
        <div class="flex justify-end gap-2">
          <UIButton variant="outline" @click="isOpen = false">
            {{ $t("common.close") }}
          </UIButton>
          <UIButton icon="copy" @click="copy(secret)">{{ $t("common.copy") }}</UIButton>
        </div>
      </template>
      <form v-else class="flex flex-col gap-4" @submit.prevent="create.submit">
        <UIField
          v-model="name"
          :label="$t('person.name')"
          maxlength="64"
          autocomplete="off"
          required
        />
        <fieldset class="flex flex-col gap-2 text-sm">
          <legend class="mb-2 font-medium">{{ $t("apiKey.capabilities") }}</legend>
          <label v-for="item in CAPABILITIES" :key="item" class="flex items-center gap-2">
            <input
              v-model="chosen"
              type="checkbox"
              class="size-4 accent-primary"
              :value="item"
            />
            {{ $t(`apiKey.can.${item}`) }}
          </label>
        </fieldset>
        <FormError :text="create.error.value" />
        <DialogActions
          :pending="create.pending.value || chosen.length === 0"
          :action="$t('common.add')"
          @cancel="isOpen = false"
        />
      </form>
    </UIDialog>
  </UIPanel>
</template>

<script setup lang="ts">
type Capability = NonNullable<CurrentUser["apiKey"]>[number]["capabilities"][number];

const QUERIES: Capability[] = [
  "QUERY_SERVERS",
  "QUERY_PROJECTS",
  "QUERY_STATS",
  "QUERY_SEARCH",
];
const CAPABILITIES: Capability[] = [
  ...QUERIES,
  "MANAGE_PROJECTS",
  "DELETE_PROJECTS",
  "MANAGE_COLLABORATION",
  "MANAGE_RSS",
  "MANAGE_SERVERS",
  "DELETE_SERVERS",
  "MANAGE_USERS",
];

const { locale } = useI18n();
const auth = useAuth();
const copy = useCopy();

const isOpen = ref(false);
const name = ref("");
const chosen = ref<Capability[]>([]);
/** The new key, the API never shows it again */
const secret = ref<string>();
const keys = computed(() => auth.user?.apiKey ?? []);
const day = (date: string) => new Date(date).toLocaleDateString(locale.value);

function start() {
  name.value = "";
  chosen.value = [...QUERIES];
  secret.value = undefined;
  create.error.value = undefined;
  isOpen.value = true;
}

async function reload() {
  auth.user = (await auth.request(CurrentQuery)).current.user;
}

const create = useSubmit(async () => {
  const { createAPIKey } = await auth.request(CreateApiKeyMutation, {
    name: name.value,
    capabilities: chosen.value,
  });

  secret.value = createAPIKey.apiKey ?? undefined;
  await reload();
});

async function remove(id: string) {
  await auth.request(DeleteApiKeyMutation, { id });
  await reload();
}

// It should not stay around in the page
watch(isOpen, (open) => {
  if (!open) {
    secret.value = undefined;
  }
});
</script>
