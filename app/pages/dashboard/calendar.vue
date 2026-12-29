<template>
  <div class="flex flex-wrap items-center gap-2">
    <h1 class="me-auto text-xl font-semibold">{{ $t("nav.calendar") }}</h1>
    <UIButton variant="outline" size="sm" :disabled="isThisWeek" @click="show()">
      {{ $t("calendar.thisWeek") }}
    </UIButton>
    <CalendarDialog>
      <UIButton
        icon="calendar-plus"
        variant="outline"
        size="sm"
        :aria-label="$t('calendar.app')"
      >
        <span class="hidden sm:inline">{{ $t("calendar.app") }}</span>
      </UIButton>
    </CalendarDialog>
    <div class="flex w-full items-center gap-2 sm:w-auto">
      <UIButton
        size="icon"
        variant="outline"
        class="size-9"
        :aria-label="$t('calendar.previous')"
        @click="show(addDays(start, -7))"
      >
        <Icon name="i-lucide-chevron-left" class="size-4 rtl:-scale-x-100" />
      </UIButton>
      <!-- A week belongs to the month that has most of it, where its fourth day is -->
      <MonthPicker
        :date="addDays(start, 3)"
        class="min-w-0 shrink grow px-2 text-xs sm:min-w-64 sm:text-sm"
        @choose="show(addDays($event, 3))"
      >
        {{ weekName }}
      </MonthPicker>
      <UIButton
        size="icon"
        variant="outline"
        class="size-9"
        :aria-label="$t('calendar.next')"
        @click="show(addDays(start, 7))"
      >
        <Icon name="i-lucide-chevron-right" class="size-4 rtl:-scale-x-100" />
      </UIButton>
    </div>
  </div>
  <EmptyState v-if="failed" icon="i-lucide-triangle-alert" :text="$t('project.failed')">
    <UIButton icon="refresh-cw" variant="outline" @click="load">
      {{ $t("common.retry") }}
    </UIButton>
  </EmptyState>
  <div
    v-else
    class="grid gap-3 transition-opacity lg:grid-cols-7"
    :class="{ 'opacity-60': pending }"
    :aria-busy="pending"
  >
    <section
      v-for="day in days"
      :key="day.date.getTime()"
      class="min-w-0 rounded-lg border bg-card p-3"
      :class="day.isToday && 'border-primary'"
    >
      <h2 class="mb-2 text-sm font-semibold" :class="day.isToday && 'text-primary'">
        {{ dayName(day.date) }}
      </h2>
      <ul v-if="day.items.length" class="flex flex-col gap-3 text-sm">
        <li v-for="item in day.items" :key="`${item.project.id} ${item.progress.number}`">
          <NuxtLink
            :to="`/dashboard/projects/${item.project.id}`"
            class="font-medium wrap-anywhere underline-offset-4 hover:underline"
          >
            {{ fullName(item.project, item.progress) }}
          </NuxtLink>
          <p class="text-xs text-muted-foreground">
            <time :datetime="item.progress.scheduledAt!">
              {{ time(item.progress.scheduledAt!) }}
            </time>
            <template v-if="!servers.active"> · {{ item.project.creator.name }}</template>
            <template v-if="item.progress.finished">
              ·
              <Icon name="i-lucide-check" class="inline size-3" />
              {{ $t("calendar.released") }}
            </template>
          </p>
        </li>
      </ul>
      <p v-else class="text-sm text-muted-foreground">-</p>
    </section>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const { t, locale } = useI18n();
const auth = useAuth();
const servers = useServers();
const { fail } = useNotice();

/** With the calendar, since a day can have 23 or 25 hours */
function addDays(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function monday(date: Date) {
  return addDays(date, -((date.getDay() + 6) % 7));
}

// In the address, so that going back from a project shows the same week
const route = useRoute();
const router = useRouter();
const start = computed(() => {
  const chosen = new Date(`${String(route.query.week)}T00:00`);

  return monday(Number.isNaN(chosen.getTime()) ? new Date() : chosen);
});
const isThisWeek = computed(() => start.value.getTime() === monday(new Date()).getTime());
const weekName = computed(() =>
  new Intl.DateTimeFormat(locale.value, { dateStyle: "medium" }).formatRange(
    start.value,
    addDays(start.value, 6),
  ),
);

/** The week that has this day, or this week */
function show(date?: Date) {
  router.replace({
    query: date && { week: toLocalInput(monday(date).toISOString()).slice(0, 10) },
  });
}

const items = shallowRef<EpisodeItem[]>([]);
const pending = ref(true);
const failed = ref(false);
const days = computed(() => {
  const today = addDays(new Date(), 0).getTime();

  return [0, 1, 2, 3, 4, 5, 6].map((index) => {
    const date = addDays(start.value, index);

    return {
      date,
      isToday: date.getTime() === today,
      items: items.value.filter(
        ({ progress }) =>
          progress.scheduledAt &&
          addDays(new Date(progress.scheduledAt), 0).getTime() === date.getTime(),
      ),
    };
  });
});

const dayName = (date: Date) =>
  date.toLocaleDateString(locale.value, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
const time = (date: string) =>
  new Date(date).toLocaleTimeString(locale.value, { hour: "2-digit", minute: "2-digit" });

let latest = 0;

async function load() {
  const current = ++latest;

  pending.value = true;

  try {
    const { episodes } = await auth.request(EpisodesQuery, {
      serverIds: servers.activeId ? [servers.activeId] : null,
      from: start.value.toISOString(),
      until: addDays(start.value, 7).toISOString(),
      limit: 500,
    });

    if (current === latest) {
      items.value = episodes.nodes;
      failed.value = false;
    }
  } catch (error) {
    if (current === latest) {
      failed.value = true;
      fail(error);
    }
  } finally {
    if (current === latest) {
      pending.value = false;
    }
  }
}

watch([() => servers.activeId, () => start.value.getTime()], load);
onMounted(load);

useHead({ title: () => t("nav.calendar") });
</script>
