<template>
  <div class="flex flex-col gap-3 px-4 py-3 sm:px-5">
    <div class="flex flex-wrap items-center gap-3">
      <div class="me-auto min-w-0">
        <p class="font-medium">{{ $t(`status.images.${kind}`) }}</p>
        <p class="text-sm text-muted-foreground tabular-nums" role="status">
          {{ text }}
        </p>
      </div>
      <UIButton
        size="sm"
        variant="outline"
        icon="image-down"
        :disabled="refresh.pending.value"
        :aria-label="$t(`status.images.${kind}`)"
        @click="refresh.submit"
      >
        {{ $t("status.images.refresh") }}
      </UIButton>
    </div>
    <FormError :text="refresh.error.value" />
    <ul v-if="failed.length > 0" class="flex max-h-64 flex-col gap-1 overflow-y-auto">
      <li
        v-for="item in failed"
        :key="item.id"
        class="flex flex-wrap items-baseline gap-x-3 text-sm"
      >
        <!-- Users have no page of their own -->
        <span v-if="kind === 'users'" class="me-auto">{{ item.name }}</span>
        <NuxtLink
          v-else
          :to="`/dashboard/${kind}/${item.id}`"
          class="me-auto hover:underline"
        >
          {{ item.name }}
        </NuxtLink>
        <span class="text-muted-foreground">
          {{ $t(`status.images.reasons.${item.reason}`) }}
        </span>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
const { kind, total } = defineProps<{
  kind: "projects" | "servers" | "users";
  /** How many there are, to show how far it is */
  total: number;
}>();

const { t } = useI18n();
const auth = useAuth();

const checked = ref(0);
const updated = ref(0);
const failed = shallowRef<ImageRefresh["failed"]>([]);
const isDone = ref(false);

const text = computed(() => {
  if (refresh.pending.value) {
    return t("status.images.progress", { checked: checked.value, total });
  }

  return isDone.value
    ? t("status.images.result", { updated: updated.value, failed: failed.value.length })
    : t(`status.images.${kind}Hint`);
});

/** The server does a few at once, so this asks until there are none left */
const refresh = useSubmit(async () => {
  checked.value = 0;
  updated.value = 0;
  failed.value = [];
  isDone.value = false;

  let cursor: string | null = null;

  do {
    const result: ImageRefresh = await next(cursor);

    checked.value += result.checked;
    updated.value += result.updated;
    failed.value = [...failed.value, ...result.failed];
    cursor = result.nextCursor;
  } while (cursor);

  isDone.value = true;
});

async function next(cursor: string | null) {
  switch (kind) {
    case "projects":
      return (await auth.request(RefreshCoversMutation, { cursor })).refreshCovers;
    case "servers":
      return (await auth.request(RefreshServerAvatarsMutation, { cursor }))
        .refreshServerAvatars;
    case "users":
      return (await auth.request(RefreshUserAvatarsMutation, { cursor }))
        .refreshUserAvatars;
  }
}
</script>
