<template>
  <template v-if="feeds">
    <div>
      <h1 class="text-xl font-semibold">{{ $t("rss.header") }}</h1>
      <p v-if="premiumEnd" class="text-xs text-muted-foreground">
        {{ $t("rss.premium", { date: premiumEnd }) }}
      </p>
    </div>

    <UIPanel>
      <form class="flex flex-col gap-3" @submit.prevent="add.submit">
        <div class="flex flex-wrap items-start gap-3">
          <UIField
            v-model="url"
            class="min-w-60 grow"
            :label="$t('rss.address')"
            type="url"
            placeholder="https://"
            required
            @input="($event as InputEvent).inputType === 'insertFromPaste' && lookUp()"
            @change="lookUp"
          />
          <ChannelPicker
            v-model="channel"
            :label="$t('rss.channel')"
            :channels
            required
          />
          <UIButton
            icon="plus"
            type="submit"
            class="sm:mt-6.5"
            :disabled="add.pending.value"
          >
            {{ $t("common.add") }}
          </UIButton>
        </div>
        <FormError :text="add.error.value ?? look.error.value" />
        <p
          v-if="look.pending.value"
          role="status"
          class="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <Icon
            name="i-lucide-loader-circle"
            class="size-4 shrink-0 motion-safe:animate-spin"
          />
          {{ $t("common.loading") }}
        </p>
        <section v-else-if="newest !== undefined" class="flex flex-col gap-1.5 text-sm">
          <h2 class="font-medium">{{ $t("rss.preview") }}</h2>
          <div class="rounded-md border bg-muted/50 p-3">
            <FeedPreview v-if="newest" :message="newest" />
            <template v-else>{{ $t("rss.empty") }}</template>
          </div>
        </section>
      </form>
    </UIPanel>

    <ul v-if="feeds.length" class="divide-y rounded-lg border bg-card text-sm">
      <li
        v-for="feed in feeds"
        :key="feed.id"
        class="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5"
      >
        <!-- Only the text opens it, not the space next to it -->
        <div class="min-w-48 flex-1">
          <NuxtLink
            :to="`/dashboard/servers/${id}/rss/${feed.id}`"
            class="font-medium wrap-anywhere underline-offset-4 hover:underline"
          >
            {{ feed.url }}
          </NuxtLink>
          <p v-if="channelName(feed)" class="text-xs text-muted-foreground">
            #{{ channelName(feed) }}
          </p>
        </div>
        <label class="flex items-center gap-2">
          <!-- It only changes once the server has saved it -->
          <input
            type="checkbox"
            role="switch"
            class="switch"
            :checked="feed.enabled"
            :disabled="pending"
            @click.prevent="toggle(feed)"
          />
          {{ $t("rss.enabled") }}
        </label>
        <ConfirmDialog
          :title="$t('rss.deleteTitle')"
          :text="feed.url"
          :action="$t('common.remove')"
          :run="() => remove(feed.id)"
        >
          <UIButton icon="trash-2" size="sm" variant="ghost">{{
            $t("common.remove")
          }}</UIButton>
        </ConfirmDialog>
      </li>
    </ul>
    <EmptyState v-else icon="i-lucide-rss" :text="$t('rss.none')" />
  </template>
  <LoadingBlocks v-else :count="3" />
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const id = useRoute().params.id as string;
const { t, locale } = useI18n();
const auth = useAuth();
const servers = useServers();
const { tell, fail } = useNotice();

const feeds = shallowRef<Feed[]>();
const premiums = shallowRef<{ endsAt: string }[]>([]);
const url = ref("");
const channel = ref("");
const pending = ref(false);
const { channels, load: loadChannels } = useChannels(id);

function channelName({ integrations }: Feed) {
  return channels.value?.find((item) =>
    integrations.some(({ id: linked }) => linked === item.id),
  )?.name;
}

const premiumEnd = computed(() => {
  const last = Math.max(...premiums.value.map(({ endsAt }) => Date.parse(endsAt)));

  return Number.isFinite(last)
    ? new Date(last).toLocaleDateString(locale.value, { dateStyle: "long" })
    : undefined;
});

/** The message for the newest post, or nothing if there is no post */
const newest = ref<string | null>();
let looked = "";
const look = useSubmit(async () => {
  const wanted = (looked = url.value.trim());
  const { previewRssUrl: found } = await auth.request(PreviewUrlMutation, {
    server: id,
    url: wanted,
  });

  // Someone can type another one in the meantime
  if (wanted === url.value.trim()) {
    newest.value = found?.message.markdown ?? null;
  }
});

async function lookUp() {
  const wanted = url.value.trim();

  // Leaving the field after pasting is not another address
  if (!look.pending.value && wanted !== looked && /^https?:\/\/./.test(wanted)) {
    await look.submit();
    await lookUp();
  }
}

const add = useSubmit(async () => {
  const { createRssFeed: feed } = await auth.request(CreateFeedMutation, {
    input: {
      server: id,
      url: url.value.trim(),
      integrations: [
        { id: channel.value.trim(), kind: "DISCORD_TEXT_CHANNEL", action: "ADD" },
      ],
    },
  });

  feeds.value = [...(feeds.value ?? []), feed];
  url.value = "";
  looked = "";
  tell(t(feed.enabled ? "common.saved" : "rss.savedDisabled"));
});

watch(url, () => {
  newest.value = undefined;
  look.error.value = undefined;
});

async function toggle(feed: Feed) {
  pending.value = true;

  try {
    const { updateRssFeed: updated } = await auth.request(UpdateFeedMutation, {
      id: feed.id,
      input: { enable: !feed.enabled },
    });

    feeds.value = feeds.value?.map((item) => (item.id === feed.id ? updated : item));
  } catch (error) {
    fail(error);
  } finally {
    pending.value = false;
  }
}

async function remove(feedId: string) {
  await auth.request(DeleteFeedMutation, { id: feedId });
  feeds.value = feeds.value?.filter((feed) => feed.id !== feedId);
}

onMounted(async () => {
  try {
    const [server] = (await auth.request(FeedsQuery, { id })).servers.nodes;

    if (server) {
      feeds.value = server.rssFeeds;
      premiums.value = server.premiums;
      // Most groups have one channel for everything
      channel.value =
        server.integrations.find(({ kind }) => kind === "DISCORD_TEXT_CHANNEL")?.id ?? "";
      servers.activeId = id;
      void loadChannels();
    }
  } catch (error) {
    fail(error);
  }
});
useHead({ title: () => t("rss.header") });
</script>
