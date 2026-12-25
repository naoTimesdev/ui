<template>
  <h1 class="text-xl font-semibold">{{ $t("server.add") }}</h1>

  <UIButton
    v-if="needsDiscord"
    size="lg"
    class="self-start"
    :disabled="connect.pending.value"
    @click="connect.submit"
  >
    <Icon name="i-simple-icons-discord" class="size-5" />
    {{ $t("server.connect") }}
  </UIButton>
  <Icon
    v-else-if="list.pending.value"
    name="i-lucide-loader-circle"
    class="size-6 animate-spin"
    :aria-label="$t('common.loading')"
  />
  <p v-else-if="guilds?.length === 0" class="text-sm">{{ $t("server.none") }}</p>
  <ul v-else class="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
    <li
      v-for="guild in guilds"
      :key="guild.id"
      class="flex items-center gap-3 rounded-md border p-3"
    >
      <UIAvatar class="size-10">
        <UIAvatarImage v-if="guild.icon" :src="guild.icon" alt="" />
        <UIAvatarFallback>{{ initials(guild.name) }}</UIAvatarFallback>
      </UIAvatar>
      <span class="min-w-0 grow font-semibold wrap-anywhere">{{ guild.name }}</span>
      <span v-if="guild.registered" class="shrink-0 text-sm text-muted-foreground">
        {{ $t("server.registered") }}
      </span>
      <UIButton
        v-else
        size="sm"
        :disabled="add.pending.value"
        :aria-label="$t('server.addName', { name: guild.name })"
        @click="choose(guild)"
      >
        {{ $t("server.submit") }}
      </UIButton>
    </li>
  </ul>
  <FormError
    :text="
      add.error.value ??
      connect.error.value ??
      (needsDiscord ? undefined : list.error.value)
    "
  />

  <details>
    <summary class="cursor-pointer text-sm">{{ $t("server.withoutDiscord") }}</summary>
    <form class="mt-4 flex max-w-lg items-end gap-2" @submit.prevent="add.submit">
      <UIField
        v-model="name"
        class="grow"
        :label="$t('server.name')"
        minlength="2"
        maxlength="128"
        required
      />
      <UIButton type="submit" variant="outline" :disabled="add.pending.value">
        {{ $t("server.submit") }}
      </UIButton>
    </form>
  </details>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const { t } = useI18n();
const auth = useAuth();
const servers = useServers();
const guilds = shallowRef<DiscordGuild[]>();
const needsDiscord = ref(false);
const name = ref("");
let chosen: DiscordGuild | undefined;

const list = useSubmit(async () => {
  try {
    guilds.value = (await auth.request(DiscordGuildsQuery)).discordGuilds;
  } catch (error) {
    // Not connected, or the last login is too long ago. Connecting fixes both
    needsDiscord.value =
      error instanceof ApiError && error.code === ErrorCode.DiscordLoginNeeded;
    throw error;
  }
});

const connect = useSubmit(async () => {
  const { discordConnectUrl } = await auth.request(DiscordConnectUrlMutation);

  leaveForDiscord(discordConnectUrl, "connect", "/dashboard/new");
});

const add = useSubmit(async () => {
  const guild = chosen;

  chosen = undefined;

  const { createServer } = await auth.request(CreateServerMutation, {
    input: {
      name: guild?.name ?? name.value,
      integrations: guild
        ? [{ id: guild.id, kind: "DISCORD_GUILD", action: "ADD" }]
        : null,
    },
  });

  await servers.load();
  servers.activeId = createServer.id;
  await navigateTo("/dashboard");
});

function choose(guild: DiscordGuild) {
  chosen = guild;
  add.submit();
}

onMounted(list.submit);
useHead({ title: () => t("server.add") });
</script>
