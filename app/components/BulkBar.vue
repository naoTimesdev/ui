<template>
  <div
    class="sticky top-23 z-20 flex flex-col gap-3 bg-card px-4 py-3 shadow-sm sm:px-5 lg:top-14"
  >
    <div class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <label v-if="single" class="flex items-center gap-3">
        <input
          type="checkbox"
          class="size-4 accent-primary"
          :checked="isEverythingDone"
          :disabled="own.length === 0"
          @change="markEverything"
        />
        {{ $t("bulk.done") }}
      </label>
      <label v-else class="flex items-center gap-3">
        <input
          type="checkbox"
          class="size-4 accent-primary"
          :checked="isAll"
          :indeterminate="!isAll && bulk.selected.value.length > 0"
          @change="bulk.selected.value = isAll ? [] : [...numbers]"
        />
        {{
          bulk.selected.value.length
            ? $t("bulk.selected", { n: bulk.selected.value.length })
            : $t("bulk.all")
        }}
      </label>
      <div class="ms-auto flex items-center gap-2">
        <!-- On a phone there is no space for it -->
        <span aria-live="polite" class="max-sm:sr-only">
          {{ bulk.count.value ? $t("bulk.changes", { n: bulk.count.value }) : "" }}
        </span>
        <UIButton size="sm" variant="ghost" @click="bulk.stop">
          {{ $t("common.cancel") }}
        </UIButton>
        <UIButton
          icon="check"
          size="sm"
          :disabled="bulk.pending.value || bulk.count.value === 0"
          @click="releases ? (isAsking = true) : bulk.save('')"
        >
          {{ $t("common.save") }}
        </UIButton>
      </div>
    </div>
    <!-- For everything that is chosen -->
    <div v-if="together" class="flex flex-wrap items-center gap-x-4 gap-y-2">
      <EpisodeRoles
        v-if="!single"
        :project
        :episode="together"
        @mark="(role, done) => bulk.mark(bulk.selected.value, role, done)"
      />
      <template v-if="servers.canRelease(project, together)">
        <UIInput
          v-model="delay"
          :class="cn('h-8 min-w-40 flex-1', !single && 'max-w-60')"
          :placeholder="$t('episode.delay')"
          :aria-label="$t('episode.delay')"
          @change="bulk.delay(bulk.selected.value, delay.trim())"
        />
        <UIButton
          :icon="together.finished ? 'undo-2' : 'send'"
          size="sm"
          variant="outline"
          class="ms-auto h-8"
          @click="bulk.release(bulk.selected.value, !together.finished)"
        >
          {{ $t(together.finished ? "progress.unrelease" : "progress.release") }}
        </UIButton>
      </template>
    </div>

    <UIDialog v-model:open="isAsking" :title="$t('bulk.sure', { n: bulk.count.value })">
      <form class="flex flex-col gap-4" @submit.prevent="submit">
        <p class="text-sm">{{ $t("progress.releaseSure", { title: releases }) }}</p>
        <UIField
          v-model="url"
          :label="$t('progress.releaseUrl')"
          :hint="$t('progress.releaseUrlHint')"
          type="url"
          placeholder="https://"
          :pattern="LINK_PATTERN"
          maxlength="512"
        />
        <DialogActions :pending="bulk.pending.value" @cancel="isAsking = false" />
      </form>
    </UIDialog>
  </div>
</template>

<script setup lang="ts">
const { project, bulk, numbers } = defineProps<{
  project: ProjectDetail;
  bulk: ReturnType<typeof useBulk>;
  /** The episodes that "all" stands for */
  numbers: number[];
}>();

const servers = useServers();
const isAsking = ref(false);
const url = ref("");
const delay = ref("");
const single = computed(() => isSingle(project));
const isAll = computed(
  () =>
    numbers.length > 0 && numbers.every((number) => bulk.selected.value.includes(number)),
);
/** The chosen episodes as if they were one, where something is done once it is done in all of them */
const together = computed<Episode | undefined>(() => {
  const [first, ...others] = bulk.chosen.value;

  return (
    first && {
      ...first,
      finished: bulk.chosen.value.every(({ finished }) => finished),
      statuses: first.statuses.map((status) => {
        const same = others.map(({ statuses }) =>
          statuses.find(({ role }) => role.key === status.role.key),
        );

        return {
          ...status,
          finished: status.finished && same.every((other) => other?.finished),
          substitute: same.every(
            (other) => other?.substitute?.id === status.substitute?.id,
          )
            ? status.substitute
            : null,
        };
      }),
    }
  );
});
const releases = computed(() =>
  bulk.changes.value
    .filter(({ change }) => change.finished)
    .map(({ change }) => (single.value ? project.title : `#${change.number}`))
    .join(", "),
);

// The roles of others stay as they are
const own = computed(
  () =>
    together.value?.statuses.filter((status) => servers.canMark(project, status)) ?? [],
);
const isEverythingDone = computed(() => own.value.every(({ finished }) => finished));

function markEverything() {
  const isFinished = !isEverythingDone.value;

  for (const { role } of own.value) {
    bulk.mark(bulk.selected.value, role.key, isFinished);
  }
}

async function submit() {
  if (await bulk.save(url.value.trim())) {
    isAsking.value = false;
  }
}

watch(bulk.selected, () => {
  const reasons = new Set(bulk.chosen.value.map(({ delayReason }) => delayReason));

  delay.value = (reasons.size === 1 && [...reasons][0]) || "";
});
</script>
