<template>
  <UIDialog v-model:open="open" :title="$t(item ? 'news.edit' : 'news.add')" wide>
    <div class="grid gap-6 lg:grid-cols-2">
      <form
        :id="formId"
        class="flex min-w-0 flex-col gap-4"
        @submit.prevent="save.submit"
      >
        <UIField
          v-model="title"
          :label="$t('project.title')"
          maxlength="150"
          pattern=".*\S.*"
          required
        />
        <UIField
          v-model="date"
          :label="$t('news.date')"
          :hint="$t('news.dateHint')"
          type="datetime-local"
          :required="item !== undefined"
        />
        <UIField :label="$t('news.body')">
          <UITextarea v-model="body" class="min-h-64" maxlength="10000" />
        </UIField>
        <UIField
          v-model="link"
          :label="$t('news.link')"
          type="url"
          placeholder="https://"
          :pattern="LINK_PATTERN"
          maxlength="512"
        />
      </form>
      <section class="min-w-0" :aria-label="$t('rss.preview')">
        <p class="mb-1.5 text-sm font-medium" aria-hidden="true">
          {{ $t("rss.preview") }}
        </p>
        <NewsArticle
          class="rounded-md border bg-card p-4"
          :title="title || $t('project.title')"
          :body
          :link
          :published-at="releaseDate ?? new Date().toISOString()"
        />
      </section>
    </div>
    <FormError :text="save.error.value" />
    <DialogActions
      :form="formId"
      :pending="save.pending.value"
      :action="item ? undefined : $t('news.publish')"
      @cancel="open = false"
    />
  </UIDialog>
</template>

<script setup lang="ts">
const { item } = defineProps<{
  /** What to change, or nothing for a new one */
  item?: News;
}>();
const emit = defineEmits<{ saved: [id: string] }>();

const auth = useAuth();
const formId = useId();
const open = defineModel<boolean>("open", { required: true });
const title = ref("");
const date = ref("");
const body = ref("");
const link = ref("");
/** What is in the fields has not been saved, and is for something new */
let isDraft = false;

const releaseDate = computed(() =>
  date.value ? new Date(date.value).toISOString() : undefined,
);

const save = useSubmit(async () => {
  const input = {
    title: title.value,
    body: body.value,
    link: link.value.trim() || null,
    // The field has no seconds, so only send what was changed. Without a date it is now.
    ...(date.value !== toLocalInput(item?.publishedAt ?? null) && {
      publishedAt: releaseDate.value,
    }),
  };
  const { saved } = item
    ? await auth.request(UpdateNewsMutation, { id: item.id, input })
    : await auth.request(CreateNewsMutation, { input });

  isDraft = false;
  open.value = false;
  emit("saved", saved.id);
});

watch(open, (isOpen) => {
  // A long text should survive a click next to the dialog
  if (!isOpen || (!item && isDraft)) {
    return;
  }

  isDraft = !item;
  save.error.value = undefined;
  title.value = item?.title ?? "";
  date.value = toLocalInput(item?.publishedAt ?? null);
  body.value = item?.body ?? "";
  link.value = item?.link ?? "";
});
</script>
