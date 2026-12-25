<template>
  <template v-if="server">
    <div>
      <h1 class="text-xl font-semibold wrap-anywhere">{{ server.name }}</h1>
      <p class="text-xs text-muted-foreground">
        {{ $t("server.id") }}: <span class="select-all">{{ server.id }}</span>
        <template v-if="stats"> · {{ $t("server.stats", stats) }}</template>
      </p>
    </div>

    <div class="grid items-start gap-6 lg:grid-cols-2">
      <div v-if="canEdit" class="flex min-w-0 flex-col gap-6">
        <UIPanel>
          <form class="flex flex-col gap-4" @submit.prevent="general.submit">
            <div class="flex items-start gap-4">
              <ImagePicker
                v-model="avatar"
                :label="$t('common.picture')"
                :current="avatarUrl(server.avatar)"
              />
              <UIField
                v-model="name"
                class="min-w-0 grow"
                :label="$t('server.name')"
                minlength="2"
                maxlength="128"
                required
              />
            </div>
            <FormError :text="general.error.value" />
            <UIButton
              icon="check"
              type="submit"
              variant="outline"
              class="self-start"
              :disabled="general.pending.value || (!avatar && name === server.name)"
            >
              {{ $t("common.save") }}
            </UIButton>
          </form>
        </UIPanel>

        <UIPanel title="Discord">
          <form
            v-if="guild"
            class="flex flex-col gap-4"
            @submit.prevent="announcements.submit"
          >
            <ChannelPicker v-model="channel" :label="$t('server.channel')" :channels />
            <FormError :text="announcements.error.value" />
            <div class="flex flex-wrap gap-2">
              <UIButton
                icon="check"
                type="submit"
                variant="outline"
                :disabled="
                  announcements.pending.value || channel.trim() === (channelId ?? '')
                "
              >
                {{ $t("common.save") }}
              </UIButton>
              <ConfirmDialog
                :title="$t('server.unlinkTitle')"
                :text="$t('server.unlinkText')"
                :action="$t('discord.disconnect')"
                :run="unlink"
              >
                <UIButton icon="unlink" variant="ghost">{{
                  $t("discord.disconnect")
                }}</UIButton>
              </ConfirmDialog>
            </div>
          </form>
          <template v-else-if="isLinking">
            <DiscordGuildPicker
              :action="$t('discord.connect')"
              :pending="link.pending.value"
              @choose="choose"
            />
            <FormError :text="link.error.value" />
          </template>
          <UIButton
            icon="link"
            v-else
            variant="outline"
            class="self-start"
            @click="isLinking = true"
          >
            {{ $t("discord.connect") }}
          </UIButton>
        </UIPanel>
      </div>

      <div class="flex min-w-0 flex-col gap-6">
        <ServerMembers :server @change="refresh" />
        <EmbedCode :server-id="server.id" />
        <ConfirmDialog
          v-if="servers.isAtLeast(server.id, 'OWNER')"
          :title="$t('server.deleteTitle', { name: server.name })"
          :text="$t('server.deleteText')"
          :typed="server.name"
          :action="$t('server.delete')"
          :run="remove"
        >
          <UIButton variant="danger" class="self-start" icon="trash-2">
            {{ $t("server.delete") }}
          </UIButton>
        </ConfirmDialog>
      </div>
    </div>
  </template>
  <EmptyState v-else-if="missing" icon="i-lucide-server" :text="$t('server.missing')" />
  <LoadingBlocks v-else class="lg:grid-cols-2" :count="4" block="h-56" />
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

type IntegrationChange = NonNullable<
  VariablesOf<typeof UpdateServerMutation>["input"]["integrations"]
>[number];

const id = useRoute().params.id as string;
const { t } = useI18n();
const auth = useAuth();
const servers = useServers();
const { tell, fail } = useNotice();

const server = shallowRef<ServerDetail>();
const stats = shallowRef<{ total: number; finished: number }>();
const missing = ref(false);
const name = ref("");
const avatar = shallowRef<File>();
const channel = ref("");
const isLinking = ref(false);
const { channels, load: loadChannels } = useChannels(id);
let chosen: DiscordGuild | undefined;

const canEdit = computed(() => servers.isAtLeast(id, "ADMIN"));
const integration = (kind: string) =>
  server.value?.integrations.find((item) => item.kind === kind)?.id;
const guild = computed(() => integration("DISCORD_GUILD"));
const channelId = computed(() => integration("DISCORD_TEXT_CHANNEL"));

watch([guild, canEdit], () => {
  if (guild.value && canEdit.value) {
    void loadChannels();
  }
});

function show(value: ServerDetail) {
  server.value = { ...value, people: server.value?.people };
  name.value = value.name;
  channel.value = channelId.value ?? "";
}

async function update(input: VariablesOf<typeof UpdateServerMutation>["input"]) {
  show((await auth.request(UpdateServerMutation, { id, input })).updateServer);
  tell(t("common.saved"));
}

const general = useSubmit(async () => {
  await update({ name: name.value, avatar: avatar.value });
  avatar.value = undefined;
  // The name is in the header too
  await servers.load();
});

const announcements = useSubmit(async () => {
  const kind = "DISCORD_TEXT_CHANNEL";
  const integrations: IntegrationChange[] = [];

  if (channelId.value) {
    integrations.push({ id: channelId.value, kind, action: "REMOVE" });
  }

  if (channel.value.trim()) {
    integrations.push({ id: channel.value.trim(), kind, action: "ADD" });
  }

  await update({ integrations });
});

const link = useSubmit(async () => {
  if (chosen) {
    await update({
      integrations: [{ id: chosen.id, kind: "DISCORD_GUILD", action: "ADD" }],
    });
    isLinking.value = false;
  }
});

function choose(guildToLink: DiscordGuild) {
  chosen = guildToLink;
  link.submit();
}

async function unlink() {
  // Without the Discord server the bot cannot reach the channel either
  await update({
    integrations: server.value?.integrations
      .filter(({ kind }) => kind === "DISCORD_GUILD" || kind === "DISCORD_TEXT_CHANNEL")
      .map((item) => ({ id: item.id, kind: item.kind, action: "REMOVE" as const })),
  });
}

async function remove() {
  await auth.request(DeleteServerMutation, { id });
  servers.activeId = "";
  await servers.load();
  await navigateTo("/dashboard");
}

async function load() {
  const [found] = (await auth.request(ServerQuery, { id })).servers.nodes;

  missing.value = !found;

  if (found) {
    show(found);
    servers.activeId = id;
    stats.value = (await auth.request(StatsQuery, { id })).stats.projects;
  }

  // Only admins add members, and the server knows best who is one
  const people = await auth.request(PeopleQuery, { id }).catch(() => undefined);

  if (server.value) {
    server.value = { ...server.value, people: people?.servers.nodes[0]?.people };
  }
}

/** The own rights can be different too, after passing on the server */
const refresh = () => Promise.all([load(), servers.load()]).catch(fail);

onMounted(() => load().catch(fail));
useHead({ title: () => server.value?.name });
</script>
