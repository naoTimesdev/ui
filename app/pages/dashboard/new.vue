<template>
  <h1 class="text-xl font-semibold">{{ $t("server.add") }}</h1>

  <DiscordGuildPicker
    :action="$t('server.submit')"
    :pending="add.pending.value"
    @choose="choose"
  />
  <FormError :text="add.error.value" />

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
const name = ref("");
let chosen: DiscordGuild | undefined;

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

useHead({ title: () => t("server.add") });
</script>
