<template>
  <div class="flex flex-wrap items-center gap-3">
    <component :is="userId ? 'h2' : 'h1'" class="me-auto text-xl font-semibold">
      {{ $t("nav.events") }}
    </component>
    <UISelect v-model="kind" :aria-label="$t('event.kind')">
      <option value="">{{ $t("event.all") }}</option>
      <option v-for="item in kinds" :key="item" :value="item">
        {{ $t(`event.kinds.${item}`) }}
      </option>
    </UISelect>
    <UIButton
      size="sm"
      variant="outline"
      icon="refresh-cw"
      :class="{ '[&_svg]:motion-safe:animate-spin': pending }"
      :disabled="pending"
      @click="open()"
    >
      {{ $t("status.refresh") }}
    </UIButton>
  </div>
  <LoadingBlocks v-if="pending && events.length === 0" :count="6" block="h-16" />
  <ul
    v-if="events.length"
    class="divide-y rounded-lg border bg-card transition-opacity"
    :class="{ 'opacity-60': pending }"
    :aria-busy="pending"
  >
    <li v-for="event in events" :key="event.id">
      <EventRow :event :everything="!serverId" />
    </li>
  </ul>
  <EmptyState v-else-if="!pending" icon="i-lucide-scroll-text" :text="$t('event.none')" />
  <PageButtons :page :count :has-next="hasNext" :pending @open="open" />
</template>

<script setup lang="ts">
/** Of one server, or of one user. Everything but the log of a server is only for admins of Showtimes */
const { serverId, userId } = defineProps<{ serverId?: string; userId?: string }>();

const { t } = useI18n();
const auth = useAuth();

const kind = ref<EventKind | "">("");
// Accounts and news do not belong to a server
const kinds = EVENT_KINDS.filter((item) => !serverId || !/^(USER|NEWS)_/.test(item));

const {
  rows: events,
  page,
  count,
  hasNext,
  pending,
  open,
} = usePages(async (cursor) => {
  const filter = { kind: kind.value || null, cursor };

  return serverId
    ? (await auth.request(ServerEventsQuery, { id: serverId, ...filter })).serverEvents
    : (await auth.request(EventLogQuery, { user: userId, ...filter })).events.log;
});

watch(kind, () => open());
onMounted(() => open());

if (!userId) {
  useHead({ title: () => t("nav.events") });
}
</script>
