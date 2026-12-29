<template>
  <div class="flex flex-col gap-3">
    <UIField
      v-for="n in count"
      :key="n"
      v-model="names[n - 1]"
      :label="`${unit} ${n}`"
      :placeholder="$t('project.optional')"
      maxlength="128"
    />
    <div v-if="unused.length" class="flex flex-col gap-1.5">
      <p class="text-xs text-muted-foreground">{{ $t("project.otherTitles") }}</p>
      <ul class="flex flex-wrap gap-1.5">
        <li v-for="title in unused" :key="title" class="max-w-full">
          <button
            type="button"
            class="min-h-8 rounded-sm border border-dashed px-2 py-1 text-start text-xs wrap-anywhere transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
            @click="use(title)"
          >
            {{ title }}
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
const { count, titles } = defineProps<{
  count: number;
  unit: string;
  /** Often has the names of the parts, to choose from */
  titles: string[];
}>();

const names = defineModel<string[]>({ required: true });

const firstEmpty = computed(() =>
  Array.from({ length: count }, (_, index) => names.value[index]?.trim()).findIndex(
    (name) => !name,
  ),
);
const unused = computed(() =>
  firstEmpty.value < 0 ? [] : titles.filter((title) => !names.value.includes(title)),
);

function use(title: string) {
  names.value[firstEmpty.value] = title;
}
</script>
