<template>
  <div class="flex flex-wrap items-center gap-3">
    <h1 class="me-auto text-xl font-semibold">{{ $t("nav.events") }}</h1>
    <UISelect v-model="kind" :aria-label="$t('event.kind')">
      <option value="">{{ $t("event.all") }}</option>
      <option v-for="item in EVENT_KINDS" :key="item" :value="item">
        {{ item.toLowerCase() }}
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
      <details>
        <summary class="w-full px-4 py-3 font-normal sm:px-5">
          <span class="flex min-w-0 grow flex-wrap items-center gap-x-3 gap-y-1">
            <span class="min-w-0 grow basis-60">
              <span class="font-semibold wrap-anywhere">{{ subject(event) }}</span>
              <code class="block text-xs wrap-anywhere text-muted-foreground" dir="ltr">
                {{
                  [event.kind.toLowerCase(), details(event).type]
                    .filter(Boolean)
                    .join(" · ")
                }}
              </code>
            </span>
            <span class="text-xs text-muted-foreground sm:text-end">
              <span class="block wrap-anywhere">
                {{ event.actorUser?.username ?? event.actor ?? $t("event.system") }}
              </span>
              <time :datetime="event.timestamp">
                {{ new Date(event.timestamp).toLocaleString(locale) }}
              </time>
            </span>
          </span>
        </summary>
        <div class="flex flex-col gap-3 px-4 pb-4 text-sm sm:px-5">
          <NuxtLink
            v-if="event.project"
            :to="`/dashboard/projects/${event.project.id}`"
            class="self-start underline underline-offset-4"
          >
            {{ event.project.title }}
          </NuxtLink>
          <NuxtLink
            v-if="event.server"
            :to="`/dashboard/servers/${event.server.id}`"
            class="self-start underline underline-offset-4"
          >
            {{ event.server.name }}
          </NuxtLink>
          <pre
            class="max-h-96 overflow-auto rounded-md bg-muted p-3 text-xs"
            dir="ltr"
            tabindex="0"
            >{{ JSON.stringify(event.data, null, 2) }}</pre>
        </div>
      </details>
    </li>
  </ul>
  <EmptyState v-else-if="!pending" icon="i-lucide-scroll-text" :text="$t('event.none')" />
  <PageButtons :page :count :has-next="hasNext" :pending @open="open" />
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const { t, locale } = useI18n();
const auth = useAuth();

const kind = ref<EventKind | "">("");
const {
  rows: events,
  page,
  count,
  hasNext,
  pending,
  open,
} = usePages(
  async (cursor) =>
    (await auth.request(EventLogQuery, { kind: kind.value || null, cursor })).events.log,
);

/** What was saved about it, that is different for every kind */
const details = (event: LoggedEvent) => event.data as Record<string, unknown>;

/** What it is about. Something that is deleted only has what was saved about it */
function subject(event: LoggedEvent) {
  const { title, name, username, id } = details(event);

  return (
    event.project?.title ??
    event.server?.name ??
    event.user?.username ??
    title ??
    name ??
    username ??
    id
  );
}

watch(kind, () => open());
onMounted(() => open());
useHead({ title: () => t("nav.events") });
</script>
