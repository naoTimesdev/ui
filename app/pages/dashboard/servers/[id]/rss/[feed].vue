<template>
  <NuxtLink
    :to="list"
    class="flex items-center gap-1.5 self-start text-sm text-muted-foreground underline-offset-4 hover:underline"
  >
    <Icon name="i-lucide-arrow-left" class="size-4 rtl:rotate-180" />
    {{ $t("rss.header") }}
  </NuxtLink>
  <div v-if="feed" class="grid items-start gap-6 lg:grid-cols-2">
    <form
      ref="form"
      class="flex min-w-0 flex-col gap-4 rounded-lg border bg-card p-4 sm:p-5"
      @submit.prevent="save.submit"
      @focusin="remember"
    >
      <UIField v-model="url" :label="$t('rss.address')" type="url" required />
      <ChannelPicker v-model="channel" :label="$t('rss.channel')" :channels required />
      <UIField :label="$t('rss.message')">
        <UITextarea
          v-model="message"
          data-template
          rows="4"
          maxlength="1500"
          :required="!hasEmbed"
        />
      </UIField>

      <label class="flex items-center gap-2 text-sm font-medium">
        <input v-model="hasEmbed" type="checkbox" class="size-4 accent-primary" />
        {{ $t("rss.embed") }}
      </label>
      <template v-if="hasEmbed">
        <UIField v-model="embed.title" data-template :label="$t('project.title')" />
        <UIField :label="$t('rss.description')">
          <UITextarea v-model="embed.description" data-template rows="4" />
        </UIField>
        <div class="grid gap-4 sm:grid-cols-2">
          <UIField
            v-for="key in SMALL_FIELDS"
            :key
            v-model="embed[key]"
            data-template
            :label="$t(`rss.${key}`)"
          />
          <UIField :label="$t('rss.color')">
            <span class="flex gap-2">
              <UIInput
                v-model="color"
                placeholder="#1ABC9C"
                pattern="\s*#?[0-9a-fA-F]{6}\s*"
              />
              <input
                type="color"
                class="h-10 w-12 shrink-0 cursor-pointer rounded-md border border-input bg-card p-1"
                :aria-label="$t('rss.pickColor')"
                :value="hexColor(colorNumber ?? 0)"
                @input="color = ($event.target as HTMLInputElement).value"
              />
            </span>
          </UIField>
        </div>
        <label class="flex items-center gap-2 text-sm">
          <input v-model="timestamped" type="checkbox" class="size-4 accent-primary" />
          {{ $t("rss.timestamped") }}
        </label>
      </template>

      <FormError :text="save.error.value" />
      <UIButton
        icon="check"
        type="submit"
        class="self-start"
        :disabled="save.pending.value"
      >
        {{ $t("common.save") }}
      </UIButton>
    </form>

    <div class="flex min-w-0 flex-col gap-6 lg:sticky lg:top-20 lg:self-start">
      <template v-if="values">
        <UIPanel :title="$t('rss.insert')">
          <ul class="flex flex-wrap gap-2">
            <li v-for="[key, value] in values" :key>
              <UIButton size="sm" variant="outline" :title="value" @click="insert(key)">
                {{ key }}
              </UIButton>
            </li>
          </ul>
        </UIPanel>
        <UIPanel :title="$t('rss.preview')">
          <FeedPreview
            :message="fill(message)"
            :embed="hasEmbed ? filledEmbed : undefined"
            :color="colorNumber"
            :time="
              timestamped ? (values.get('published') ?? values.get('updated')) : undefined
            "
          />
        </UIPanel>
      </template>
      <p v-else class="text-sm text-muted-foreground">
        {{ previewError ?? $t(isLoading ? "common.loading" : "rss.empty") }}
      </p>
    </div>
  </div>
  <EmptyState v-else-if="missing" icon="i-lucide-rss" :text="$t('errors.7001')" />
  <LoadingBlocks v-else class="lg:grid-cols-2" :count="2" block="h-96" />
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const SMALL_FIELDS = [
  "url",
  "image",
  "thumbnail",
  "author",
  "authorImage",
  "footer",
  "footerImage",
] as const;
const TEXT_FIELDS = ["title", "description", ...SMALL_FIELDS] as const;

const { id, feed: feedId } = useRoute().params as { id: string; feed: string };
const list = `/dashboard/servers/${id}/rss`;
const { t } = useI18n();
const auth = useAuth();
const servers = useServers();
const { tell, fail, errorText } = useNotice();

const form = useTemplateRef("form");
const feed = shallowRef<Feed>();
const missing = ref(false);
const url = ref("");
const channel = ref("");
const { channels, load: loadChannels } = useChannels(id);
const message = ref("");
const hasEmbed = ref(false);
const embed = reactive<FeedEmbedText>(emptyEmbed());
const color = ref("");
const timestamped = ref(true);
/** What a template can use, from the newest post */
const values = shallowRef<Map<string, string>>();
const isLoading = ref(true);
const previewError = ref<string>();
let field: HTMLInputElement | HTMLTextAreaElement | undefined;

const channelId = computed(
  () => feed.value?.integrations.find(({ kind }) => kind === "DISCORD_TEXT_CHANNEL")?.id,
);
const colorNumber = computed(() => {
  const hex = color.value.trim().replace("#", "");

  return /^[0-9a-f]{6}$/i.test(hex) ? Number.parseInt(hex, 16) : undefined;
});
const fill = (text: string) => fillTemplate(text, values.value ?? new Map());
const filledEmbed = computed(() => mapEmbed(fill));

function mapEmbed(change: (text: string) => string) {
  const texts = TEXT_FIELDS.map((key) => [key, change(embed[key])]);

  return Object.fromEntries(texts) as FeedEmbedText;
}

function show(value: Feed) {
  const saved = value.display.embed;

  feed.value = value;
  url.value = value.url;
  channel.value = channelId.value ?? "";
  message.value = value.display.message ?? "";
  hasEmbed.value = Boolean(saved);
  color.value =
    typeof saved?.color === "number"
      ? `#${saved.color.toString(16).padStart(6, "0")}`
      : "";
  timestamped.value = saved?.timestamped ?? true;

  for (const key of TEXT_FIELDS) {
    embed[key] = saved?.[key] ?? "";
  }
}

const save = useSubmit(async () => {
  const kind = "DISCORD_TEXT_CHANNEL";
  const wanted = channel.value.trim();
  const { title, description, image, thumbnail } = mapEmbed((text) => text.trim());

  // Discord does not show one without any of these
  if (hasEmbed.value && !title && !description && !image && !thumbnail) {
    throw new Error(t("rss.embedEmpty"));
  }

  const { updateRssFeed: updated } = await auth.request(UpdateFeedMutation, {
    id: feedId,
    input: {
      // A new address is fetched to see if it works, so leave the old one out
      ...(url.value.trim() !== feed.value?.url && { url: url.value.trim() }),
      ...(wanted !== channelId.value && {
        integrations: [
          ...(channelId.value
            ? [{ id: channelId.value, kind, action: "REMOVE" } as const]
            : []),
          { id: wanted, kind, action: "ADD" } as const,
        ],
      }),
      display: {
        message: message.value,
        ...(hasEmbed.value
          ? {
              embed: {
                ...savedEmbed(),
                color: colorNumber.value ?? null,
                timestamped: timestamped.value,
              },
            }
          : { unsetEmbed: true }),
      },
    },
  });
  const isMoved = updated.url !== feed.value?.url;

  show(updated);
  tell(t("common.saved"));

  if (isMoved) {
    await loadValues();
  }
});

/** The API keeps the author when it is left out, the others are gone then */
function savedEmbed() {
  const { author, authorImage, ...rest } = mapEmbed((text) => text.trim());
  const filled = Object.entries(rest).filter(([, text]) => text);

  return { ...Object.fromEntries(filled), author, authorImage };
}

function remember({ target }: FocusEvent) {
  const element = target as HTMLInputElement | HTMLTextAreaElement;

  if ("template" in element.dataset) {
    field = element;
  }
}

/** Put a name where the cursor is, or was before the button was clicked */
function insert(key: string) {
  const target =
    field?.isConnected === true
      ? field
      : form.value?.querySelector<HTMLTextAreaElement>("[data-template]");

  if (target) {
    const { selectionStart, selectionEnd } = target;

    target.setRangeText(
      `{${key}}`,
      selectionStart ?? target.value.length,
      selectionEnd ?? target.value.length,
      "end",
    );
    target.dispatchEvent(new Event("input", { bubbles: true }));
    target.focus();
  }
}

async function loadValues() {
  isLoading.value = true;
  previewError.value = undefined;

  try {
    const { previewRssFeed: preview } = await auth.request(FeedFieldsMutation, {
      id: feedId,
    });

    values.value = preview
      ? new Map(preview.fields.map((item) => [item.key, item.value]))
      : undefined;
  } catch (error) {
    values.value = undefined;
    previewError.value = errorText(error);
  } finally {
    isLoading.value = false;
  }
}

onMounted(async () => {
  try {
    const [server] = (await auth.request(FeedsQuery, { id })).servers.nodes;
    const found = server?.rssFeeds.find((item) => item.id === feedId);

    if (found) {
      show(found);
      servers.activeId = id;
      void loadChannels();
      await loadValues();
    } else {
      missing.value = true;
    }
  } catch (error) {
    fail(error);
  }
});
useHead({ title: () => t("rss.header") });
</script>
