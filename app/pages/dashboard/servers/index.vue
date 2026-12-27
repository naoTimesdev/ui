<template>
  <h1 class="text-xl font-semibold">{{ $t("nav.allServers") }}</h1>
  <SearchInput v-model="search" :loading="pending" :label="$t('server.search')" />
  <LoadingBlocks v-if="pending && found.length === 0" :count="6" block="h-16" />
  <ul
    v-if="found.length"
    class="divide-y rounded-lg border bg-card transition-opacity"
    :class="{ 'opacity-60': pending }"
    :aria-busy="pending"
  >
    <li
      v-for="server in found"
      :key="server.id"
      class="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-5"
    >
      <NameAvatar :name="server.name" :image="server.avatar" class="rounded-md" />
      <div class="min-w-0 grow basis-28 text-sm">
        <NuxtLink
          :to="`/dashboard/servers/${server.id}`"
          class="font-semibold wrap-anywhere underline-offset-4 hover:underline"
        >
          {{ server.name }}
        </NuxtLink>
        <p class="text-xs text-muted-foreground">
          {{ $t("server.projects", { n: server.projects.pageInfo.total }) }}
        </p>
      </div>
      <UIBadge v-if="server.premiums[0]" accent>
        {{ $t("rss.premium", { date: day(server.premiums[0].endsAt) }) }}
      </UIBadge>
      <UIButton
        icon="crown"
        size="sm"
        variant="outline"
        :aria-label="$t('premium.of', { name: server.name })"
        @click="choose(server)"
      >
        {{ $t("premium.header") }}
      </UIButton>
    </li>
  </ul>
  <EmptyState
    v-if="!pending && found.length === 0"
    icon="i-lucide-search"
    :text="$t('project.nothingFound')"
  />
  <UIButton
    :icon="pending ? 'loader-circle' : 'chevron-down'"
    v-if="cursor"
    variant="outline"
    class="self-center"
    :class="{ '[&_svg]:motion-safe:animate-spin': pending }"
    :disabled="pending"
    @click="load(cursor)"
  >
    {{ $t("project.more", { n: total - found.length }) }}
  </UIButton>

  <UIDialog
    v-model:open="isChoosing"
    :title="$t('premium.of', { name: chosen?.name ?? '' })"
  >
    <p v-if="premium" class="text-sm">
      {{ $t("rss.premium", { date: day(premium.endsAt) }) }}
    </p>
    <form class="flex flex-col gap-4" @submit.prevent="add.submit">
      <UIField
        v-model="days"
        type="number"
        min="1"
        max="3650"
        :label="$t('premium.days')"
        required
      />
      <FormError :text="add.error.value ?? end.error.value" />
      <DialogActions
        :pending="add.pending.value || end.pending.value"
        :action="$t('common.add')"
        @cancel="isChoosing = false"
      >
        <UIButton
          v-if="premium"
          variant="ghost"
          class="me-auto"
          :disabled="add.pending.value || end.pending.value"
          @click="end.submit"
        >
          {{ $t(isSure ? "premium.sure" : "premium.end") }}
        </UIButton>
      </DialogActions>
    </form>
  </UIDialog>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const { t, locale } = useI18n();
const auth = useAuth();
const { tell, fail } = useNotice();

const search = ref("");
const found = shallowRef<ListedServer[]>([]);
const total = ref(0);
const cursor = ref<string | null>(null);
const pending = ref(true);
const isChoosing = ref(false);
const chosen = shallowRef<ListedServer>();
const days = ref("30");
const isSure = ref(false);
let latest = 0;

const premium = computed(() => chosen.value?.premiums[0]);
const day = (date: string) =>
  new Date(date).toLocaleDateString(locale.value, { dateStyle: "long" });

/** Load the first page, or the one after `after` */
async function load(after?: string) {
  const current = ++latest;

  pending.value = true;

  try {
    const { servers: page } = await auth.request(ListServersQuery, {
      search: search.value,
      cursor: after,
    });

    // Typing on makes older answers useless
    if (current === latest) {
      found.value = after ? [...found.value, ...page.nodes] : page.nodes;
      total.value = page.pageInfo.total;
      cursor.value = page.pageInfo.nextCursor;
    }
  } catch (error) {
    fail(error);
  } finally {
    if (current === latest) {
      pending.value = false;
    }
  }
}

function choose(server: ListedServer) {
  chosen.value = server;
  days.value = "30";
  isSure.value = false;
  add.error.value = undefined;
  end.error.value = undefined;
  isChoosing.value = true;
}

function done(premiums: ListedServer["premiums"]) {
  found.value = found.value.map((server) =>
    server.id === chosen.value?.id ? { ...server, premiums } : server,
  );
  isChoosing.value = false;
  tell(t("common.saved"));
}

const add = useSubmit(async () => {
  if (chosen.value) {
    const { addServerPremium } = await auth.request(AddPremiumMutation, {
      id: chosen.value.id,
      seconds: Number(days.value) * 24 * 60 * 60,
    });

    done([addServerPremium]);
  }
});

/** Asks once more, because the time that is left is gone then */
const end = useSubmit(async () => {
  if (!isSure.value) {
    isSure.value = true;
  } else if (premium.value) {
    await auth.request(EndPremiumMutation, { id: premium.value.id });
    done([]);
  }
});

watchDebounced(search, () => load(), { debounce: 250 });
onMounted(() => load());
useHead({ title: () => t("nav.allServers") });
</script>
