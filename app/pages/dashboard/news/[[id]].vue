<template>
  <div class="flex min-h-10 items-center justify-between gap-3">
    <h1 class="text-xl font-semibold" :class="{ 'hidden lg:block': id }">
      {{ $t("news.header") }}
    </h1>
    <UIButton
      v-if="id"
      :as="NuxtLink"
      to="/dashboard/news"
      variant="ghost"
      size="sm"
      class="lg:hidden"
    >
      <Icon name="i-lucide-arrow-left" class="size-4 rtl:rotate-180" />
      {{ $t("news.all") }}
    </UIButton>
    <UIButton v-if="isAdmin" icon="plus" @click="edit()">{{ $t("news.add") }}</UIButton>
  </div>

  <LoadingBlocks v-if="!news && !failed" :count="3" />
  <EmptyState
    v-else-if="!news?.length"
    :icon="failed ? 'i-lucide-triangle-alert' : 'i-lucide-megaphone'"
    :text="failed ?? $t('news.none')"
  />
  <!-- Next to each other, or on a phone one after the other -->
  <div v-else class="grid items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
    <nav
      class="divide-y overflow-hidden rounded-lg border bg-card lg:sticky lg:top-20 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto"
      :class="{ 'hidden lg:block': id }"
      :aria-label="$t('news.all')"
    >
      <NuxtLink
        v-for="item in news"
        :key="item.id"
        :to="`/dashboard/news/${item.id}`"
        class="block border-s-2 px-4 py-3 text-sm wrap-anywhere transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:outline-hidden"
        :class="
          item === shown
            ? 'border-s-transparent lg:border-s-primary'
            : 'border-s-transparent'
        "
        :aria-current="item === shown ? 'page' : undefined"
      >
        <span class="font-semibold">{{ item.title }}</span>
        <span
          class="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground"
        >
          <NewsDate :date="item.publishedAt" />
          <UIBadge v-if="isUpcoming(item)">{{ $t("news.upcoming") }}</UIBadge>
        </span>
      </NuxtLink>
    </nav>
    <div
      class="min-w-0 rounded-lg border bg-card p-4 sm:p-6"
      :class="{ 'hidden lg:block': !id }"
    >
      <NewsArticle v-if="shown" v-bind="shown">
        <template v-if="isAdmin" #actions>
          <div class="flex gap-1">
            <UIButton icon="pencil" size="sm" variant="outline" @click="edit(shown)">
              {{ $t("common.edit") }}
            </UIButton>
            <ConfirmDialog
              :title="$t('news.deleteTitle')"
              :text="shown.title"
              :action="$t('common.remove')"
              :run="remove"
            >
              <UIButton icon="trash-2" size="sm" variant="ghost">
                {{ $t("common.remove") }}
              </UIButton>
            </ConfirmDialog>
          </div>
        </template>
      </NewsArticle>
      <p v-else class="text-sm">{{ $t("errors.8001") }}</p>
    </div>
  </div>

  <NewsEditor v-if="isAdmin" v-model:open="isEditing" :item="editing" @saved="show" />
</template>

<script setup lang="ts">
import { NuxtLink } from "#components";

// The same page for all of them, so the list stays where it is
definePageMeta({ layout: "dashboard", key: "news" });

const { t } = useI18n();
const auth = useAuth();
const route = useRoute();
const { errorText } = useNotice();
const latest = useNews();

const news = shallowRef<News[]>();
const failed = ref<string>();
const isEditing = ref(false);
const editing = shallowRef<News>();

const isAdmin = computed(() => auth.user !== undefined && auth.user.kind !== "USER");
const id = computed(() => String(route.params.id ?? ""));
/** Without a chosen one it is the newest, which only a wide screen shows */
const shown = computed(() =>
  id.value
    ? news.value?.find((item) => item.id === id.value)
    : (news.value?.find((item) => !isUpcoming(item)) ?? news.value?.[0]),
);

const isUpcoming = (item: News) => Date.parse(item.publishedAt) > Date.now();

async function load() {
  // shortcut: all of them at once, add pages if there are ever more than 100
  news.value = (await auth.request(NewsQuery)).news;
}

function edit(item?: News) {
  editing.value = item;
  isEditing.value = true;
}

/** After a change, the titles in the header may be old too */
async function reload() {
  await Promise.all([load(), latest.load()]).catch((cause) => {
    failed.value = errorText(cause);
  });
  latest.markSeen();
}

async function show(saved: string) {
  await reload();
  await navigateTo(`/dashboard/news/${saved}`);
}

async function remove() {
  if (shown.value) {
    await auth.request(DeleteNewsMutation, { id: shown.value.id });
    await navigateTo("/dashboard/news");
    await reload();
  }
}

onMounted(reload);
useHead({ title: () => (id.value && shown.value?.title) || t("news.header") });
</script>
