<template>
  <UIDialog v-model:open="open" :title="$t('episode.add', { unit: unitInText })">
    <template #trigger><slot /></template>
    <form class="flex flex-col gap-4" @submit.prevent="submit">
      <div
        class="inline-flex self-start rounded-md border bg-muted/50 p-0.5 text-xs font-medium"
        role="group"
      >
        <button
          v-for="option in ['count', 'list'] as const"
          :key="option"
          type="button"
          class="rounded-sm px-2.5 py-1 transition-colors"
          :class="
            mode === option
              ? 'bg-background text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground'
          "
          :aria-pressed="mode === option"
          @click="mode = option"
        >
          {{ $t(`episode.mode.${option}`) }}
        </button>
      </div>

      <template v-if="mode === 'count'">
        <UIField
          v-model="count"
          :label="$t('episode.count', { unit: unitInText })"
          type="number"
          min="1"
          max="100"
          required
        />
        <UIField
          v-model="prefix"
          :label="$t('episode.titlePrefix')"
          :hint="prefixPreview"
          maxlength="100"
        />
      </template>

      <template v-else>
        <label class="flex flex-col gap-1.5 text-sm">
          <span class="font-medium">{{ $t("episode.listLabel") }}</span>
          <textarea
            v-model="listText"
            rows="6"
            class="w-full rounded-md border bg-background px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
            :placeholder="$t('episode.listPlaceholder')"
          />
          <span class="text-xs text-muted-foreground">
            {{ $t("episode.listCount", { count: parsedLines.length }) }}
          </span>
        </label>
      </template>

      <UIField
        v-if="canNameFirst"
        v-model="firstTitle"
        :label="$t('episode.firstTitle', { n: onlyItem!.number })"
        maxlength="128"
      />

      <FormError :text="error" />
      <DialogActions
        :pending
        :disabled="mode === 'list' && parsedLines.length === 0"
        :action="$t('common.add')"
        @cancel="open = false"
      />
    </form>
  </UIDialog>
</template>

<script setup lang="ts">
const { project } = defineProps<{ project: ProjectDetail }>();
const emit = defineEmits<{ change: [project: ProjectDetail] }>();

const auth = useAuth();
const { unitInText } = useUnit(() => project);
const open = ref(false);
const mode = ref<"count" | "list">("count");
const count = ref("1");
const prefix = ref("");
const listText = ref("");
const firstTitle = ref("");

const maxNumber = computed(() =>
  project.progress.reduce((max, item) => Math.max(max, item.number), 0),
);
const onlyItem = computed(() =>
  project.progress.length === 1 ? project.progress[0] : undefined,
);
const canNameFirst = computed(
  () => onlyItem.value !== undefined && !onlyItem.value.title,
);
const parsedLines = computed(() =>
  listText.value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 100),
);
const prefixPreview = computed(() => {
  const clean = prefix.value.trim();

  if (!clean) {
    return undefined;
  }

  const start = maxNumber.value + 1;
  const total = Math.max(1, Math.min(100, Number(count.value) || 1));
  const samples = Array.from(
    { length: Math.min(total, 3) },
    (_, i) => `${clean} ${start + i}`,
  );

  return total > 3 ? `${samples.join(", ")}, …` : samples.join(", ");
});

const { pending, error, submit } = useSubmit(async () => {
  let latest: ProjectDetail;
  const trimmedFirst = firstTitle.value.trim();

  if (mode.value === "list") {
    const start = maxNumber.value + 1;
    const items = parsedLines.value.map((title, i) => ({
      number: start + i,
      title,
    }));

    if (items.length === 0) {
      return;
    }

    const { updated } = await auth.request(AddEpisodesMutation, {
      id: project.id,
      items,
    });

    latest = updated;
  } else {
    const total = Number(count.value);
    const cleanPrefix = prefix.value.trim();

    if (cleanPrefix) {
      const start = maxNumber.value + 1;
      const { updated } = await auth.request(AddEpisodesMutation, {
        id: project.id,
        items: Array.from({ length: total }, (_, i) => ({
          number: start + i,
          title: `${cleanPrefix} ${start + i}`,
        })),
      });

      latest = updated;
    } else if (project.progress.length) {
      const { updated } = await auth.request(AddNextEpisodesMutation, {
        id: project.id,
        total,
      });

      latest = updated;
    } else {
      const { updated } = await auth.request(AddEpisodesMutation, {
        id: project.id,
        items: Array.from({ length: total }, (_, i) => ({ number: i + 1 })),
      });

      latest = updated;
    }
  }

  if (canNameFirst.value && trimmedFirst && onlyItem.value) {
    const { updateProject } = await auth.request(UpdateProjectMutation, {
      id: project.id,
      input: {
        progress: [{ number: onlyItem.value.number, title: trimmedFirst }],
      },
    });

    latest = updateProject;
  }

  emit("change", latest);
  open.value = false;
});

watch(open, (isOpen) => {
  if (!isOpen) {
    return;
  }

  error.value = undefined;
  mode.value = "count";
  count.value = "1";
  prefix.value = "";
  listText.value = "";
  firstTitle.value = "";
});
</script>
