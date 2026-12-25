<template>
  <h1 class="text-xl font-semibold">{{ $t("server.add") }}</h1>
  <form class="flex max-w-sm flex-col gap-4" @submit.prevent="submit">
    <UIField
      v-model="name"
      :label="$t('server.name')"
      minlength="2"
      maxlength="128"
      required
    />
    <UIField
      v-model="guild"
      :label="$t('server.discord')"
      :hint="$t('server.discordHint')"
      inputmode="numeric"
      pattern="[0-9]{17,20}"
    />
    <FormError :text="error" />
    <UIButton type="submit" class="self-start" :disabled="pending">
      {{ $t("server.submit") }}
    </UIButton>
  </form>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

const { t } = useI18n();
const auth = useAuth();
const servers = useServers();
const name = ref("");
const guild = ref("");

const { pending, error, submit } = useSubmit(async () => {
  const { createServer } = await auth.request(CreateServerMutation, {
    input: {
      name: name.value,
      integrations: guild.value
        ? [{ id: guild.value, kind: "DISCORD_GUILD", action: "ADD" }]
        : null,
    },
  });

  await servers.load();
  servers.activeId = createServer.id;
  await navigateTo("/dashboard");
});

useHead({ title: () => t("server.add") });
</script>
