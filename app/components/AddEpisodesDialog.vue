<template>
  <UIDialog v-model:open="open" :title="$t('episode.add', { unit: unitInText })">
    <template #trigger><slot /></template>
    <form class="flex flex-col gap-4" @submit.prevent="submit">
      <UIField
        v-model="count"
        :label="$t('episode.count', { unit: unitInText })"
        type="number"
        min="1"
        max="100"
        required
      />
      <FormError :text="error" />
      <DialogActions :pending :action="$t('common.add')" @cancel="open = false" />
    </form>
  </UIDialog>
</template>

<script setup lang="ts">
const { project } = defineProps<{ project: ProjectDetail }>();
const emit = defineEmits<{ change: [project: ProjectDetail] }>();

const auth = useAuth();
const { unitInText } = useUnit(() => project);
const open = ref(false);
const count = ref("1");

const { pending, error, submit } = useSubmit(async () => {
  const total = Number(count.value);
  const { updated } = project.progress.length
    ? await auth.request(AddNextEpisodesMutation, { id: project.id, total })
    : await auth.request(AddEpisodesMutation, {
        id: project.id,
        episodes: Array.from({ length: total }, (_, i) => ({ number: i + 1 })),
      });

  emit("change", updated);
  open.value = false;
});

watch(open, () => {
  error.value = undefined;
  count.value = "1";
});
</script>
