<template>
  <UIDialog v-model:open="open" :title="$t('project.edit')">
    <template #trigger><slot /></template>
    <form class="flex flex-col gap-4" @submit.prevent="submit">
      <div class="flex items-start gap-4">
        <ImagePicker
          v-model="poster"
          class="h-36 w-26"
          :label="$t('project.poster')"
          :current="imageUrl(project.poster.image.url)"
        />
        <UIField
          v-model="title"
          class="min-w-0 grow"
          :label="$t('project.title')"
          required
        />
      </div>
      <UIField :label="$t('project.aliases')" :hint="$t('project.aliasesHint')">
        <UITextarea v-model="aliases" rows="4" />
      </UIField>
      <FormError :text="error" />
      <DialogActions :pending @cancel="open = false" />
    </form>
  </UIDialog>
</template>

<script setup lang="ts">
const { project } = defineProps<{ project: ProjectDetail }>();
const emit = defineEmits<{ change: [project: ProjectDetail] }>();

const auth = useAuth();
const open = ref(false);
const title = ref("");
const aliases = ref("");
const poster = shallowRef<File>();

const { pending, error, submit } = useSubmit(async () => {
  const { updateProject } = await auth.request(UpdateProjectMutation, {
    id: project.id,
    input: {
      title: title.value.trim(),
      aliases: aliases.value
        .split("\n")
        .map((alias) => alias.trim())
        .filter(Boolean),
      poster: poster.value,
    },
  });

  emit("change", updateProject);
  open.value = false;
});

watch(open, () => {
  error.value = undefined;
  title.value = project.title;
  aliases.value = project.aliases.join("\n");
  poster.value = undefined;
});
</script>
