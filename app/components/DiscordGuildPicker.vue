<template>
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
        :disabled="pending"
        :aria-label="`${action} ${guild.name}`"
        @click="$emit('choose', guild)"
      >
        {{ action }}
      </UIButton>
    </li>
  </ul>
  <FormError
    :text="connect.error.value ?? (needsDiscord ? undefined : list.error.value)"
  />
</template>

<script setup lang="ts">
defineProps<{ action: string; pending: boolean }>();
defineEmits<{ choose: [guild: DiscordGuild] }>();

const auth = useAuth();
const route = useRoute();
const guilds = shallowRef<DiscordGuild[]>();
const needsDiscord = ref(false);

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

  leaveForDiscord(discordConnectUrl, "connect", route.path);
});

onMounted(list.submit);
</script>
