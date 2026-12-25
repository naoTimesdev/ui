<template>
  <div class="flex items-center justify-between gap-3">
    <h1 class="text-xl font-semibold">{{ $t("news.header") }}</h1>
    <UIButton icon="plus" @click="edit()">{{ $t("news.add") }}</UIButton>
  </div>
  <LoadingBlocks v-if="!news && !failed" :count="3" block="h-16" />
  <ul v-if="news?.length" class="divide-y rounded-lg border bg-card">
    <li
      v-for="item in news"
      :key="item.id"
      class="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5"
    >
      <div class="min-w-0 grow basis-60 text-sm wrap-anywhere">
        <p class="font-semibold">{{ item.message }}</p>
        <p class="text-xs text-muted-foreground">
          {{ new Date(item.created).toLocaleDateString(locale, { dateStyle: "long" }) }}
          <template v-if="item.link">
            ·
            <a
              :href="item.link"
              target="_blank"
              rel="noopener noreferrer"
              class="underline underline-offset-4"
              >{{ item.link }}</a
            >
          </template>
        </p>
      </div>
      <div class="ms-auto flex gap-1">
        <UIButton
          icon="pencil"
          size="sm"
          variant="outline"
          :aria-label="$t('member.editName', { name: item.message })"
          @click="edit(item)"
        >
          {{ $t("common.edit") }}
        </UIButton>
        <ConfirmDialog
          :title="$t('news.deleteTitle')"
          :text="item.message"
          :action="$t('common.remove')"
          :run="() => remove(item.id)"
        >
          <UIButton
            icon="trash-2"
            size="sm"
            variant="ghost"
            :aria-label="$t('user.deleteName', { name: item.message })"
          >
            {{ $t("common.remove") }}
          </UIButton>
        </ConfirmDialog>
      </div>
    </li>
  </ul>
  <EmptyState
    v-else-if="news || failed"
    :icon="failed ? 'i-lucide-triangle-alert' : 'i-lucide-megaphone'"
    :text="failed ?? $t('news.none')"
  />

  <UIDialog v-model:open="isEditing" :title="$t(editing ? 'news.edit' : 'news.add')">
    <form class="flex flex-col gap-4" @submit.prevent="save.submit">
      <UIField :label="$t('news.message')" :hint="$t('news.text')">
        <UITextarea v-model="message" maxlength="300" required />
      </UIField>
      <UIField
        v-model="link"
        :label="$t('news.link')"
        type="url"
        pattern="\s*[hH][tT][tT][pP][sS]?://.+"
        maxlength="512"
        placeholder="https://"
      />
      <FormError :text="save.error.value" />
      <DialogActions
        :pending="save.pending.value"
        :action="editing ? undefined : $t('news.publish')"
        @cancel="isEditing = false"
      />
    </form>
  </UIDialog>
</template>

<script setup lang="ts">
definePageMeta({
  layout: "dashboard",
  middleware: () =>
    useAuth().user?.kind === "USER" ? navigateTo("/dashboard") : undefined,
});

const { t, locale } = useI18n();
const auth = useAuth();
const { news, load } = useNews();
const { errorText } = useNotice();

const failed = ref<string>();
const isEditing = ref(false);
const editing = ref<string>();
const message = ref("");
const link = ref("");

function edit(item?: News) {
  editing.value = item?.id;
  message.value = item?.message ?? "";
  link.value = item?.link ?? "";
  save.error.value = undefined;
  isEditing.value = true;
}

const save = useSubmit(async () => {
  const input = { message: message.value, link: link.value.trim() || null };

  await (editing.value
    ? auth.request(UpdateNewsMutation, { ...input, id: editing.value })
    : auth.request(CreateNewsMutation, input));
  await load();
  isEditing.value = false;
});

async function remove(id: string) {
  await auth.request(DeleteNewsMutation, { id });
  await load();
}

onMounted(() => load().catch((cause) => (failed.value = errorText(cause))));
useHead({ title: () => t("news.header") });
</script>
