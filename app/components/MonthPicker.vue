<template>
  <PopoverRoot v-model:open="isOpen">
    <PopoverTrigger as-child>
      <UIButton variant="outline" size="sm" :class="$props.class">
        <slot />
        <Icon name="i-lucide-chevron-down" class="size-4" />
      </UIButton>
    </PopoverTrigger>
    <PopoverPortal>
      <PopoverContent
        :side-offset="4"
        :aria-label="$t('calendar.chooseMonth')"
        class="z-50 w-72 rounded-md border bg-popover p-3 text-popover-foreground shadow-md motion-safe:animate-in motion-safe:fade-in-0"
      >
        <div class="mb-2 flex items-center justify-between">
          <UIButton
            size="icon"
            variant="ghost"
            class="size-9"
            :aria-label="$t('calendar.previousYear')"
            @click="year--"
          >
            <Icon name="i-lucide-chevron-left" class="size-4 rtl:-scale-x-100" />
          </UIButton>
          <span class="font-semibold tabular-nums" aria-live="polite">{{ year }}</span>
          <UIButton
            size="icon"
            variant="ghost"
            class="size-9"
            :aria-label="$t('calendar.nextYear')"
            @click="year++"
          >
            <Icon name="i-lucide-chevron-right" class="size-4 rtl:-scale-x-100" />
          </UIButton>
        </div>
        <div class="grid grid-cols-3 gap-1">
          <UIButton
            v-for="month in months"
            :key="month.getMonth()"
            size="sm"
            :variant="isShown(month) ? 'default' : 'ghost'"
            :aria-pressed="isShown(month)"
            @click="choose(month)"
          >
            {{ month.toLocaleDateString(locale, { month: "short" }) }}
          </UIButton>
        </div>
      </PopoverContent>
    </PopoverPortal>
  </PopoverRoot>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from "vue";

const { date } = defineProps<{ date: Date; class?: HTMLAttributes["class"] }>();
/** The first day of a month */
const emit = defineEmits<{ choose: [date: Date] }>();

const { locale } = useI18n();
const isOpen = ref(false);
const year = ref(date.getFullYear());
const months = computed(() =>
  Array.from({ length: 12 }, (_, month) => new Date(year.value, month)),
);

const isShown = (month: Date) =>
  month.getFullYear() === date.getFullYear() && month.getMonth() === date.getMonth();

function choose(month: Date) {
  emit("choose", month);
  isOpen.value = false;
}

watch(isOpen, () => {
  year.value = date.getFullYear();
});
</script>
