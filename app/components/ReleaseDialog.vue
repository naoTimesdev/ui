<template>
  <UIDialog
    v-model:open="open"
    :title="
      $t('progress.releaseSure', { title: episode ? fullName(project, episode) : '' })
    "
  >
    <form class="flex flex-col gap-4" @submit.prevent="submit">
      <UIField
        v-model="url"
        :label="$t('progress.releaseUrl')"
        :hint="$t('progress.releaseUrlHint')"
        type="url"
        placeholder="https://"
        :pattern="LINK_PATTERN"
        maxlength="512"
      />
      <DialogActions :pending :action="$t('progress.release')" @cancel="open = false" />
    </form>
  </UIDialog>
</template>

<script setup lang="ts">
const { episode, release } = defineProps<{
  project: Project;
  episode?: Episode;
  pending: boolean;
  /** From `useProgress` */
  release: ReturnType<typeof useProgress>["release"];
}>();

const open = defineModel<boolean>("open", { required: true });
const url = ref("");

async function submit() {
  // It stays open if that failed, to not lose the link
  if (episode && (await release(episode, true, url.value.trim()))) {
    open.value = false;
  }
}

watch(open, () => {
  url.value = "";
});
</script>
