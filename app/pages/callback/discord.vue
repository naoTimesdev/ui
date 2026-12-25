<template>
  <template v-if="merge">
    <h1 class="text-center text-xl font-semibold">{{ $t("merge.header") }}</h1>
    <p class="text-sm">{{ $t("merge.text", { name: merge.user.username }) }}</p>
    <ul v-if="merge.user.servers.nodes.length" class="list-inside list-disc text-sm">
      <li v-for="server in merge.user.servers.nodes" :key="server.id">
        {{ server.name }}
      </li>
    </ul>
    <FormError :text="confirm.error.value" />
    <div class="flex justify-end gap-2">
      <UIButton variant="outline" :as="NuxtLink" to="/dashboard/profile">
        {{ $t("common.cancel") }}
      </UIButton>
      <UIButton :disabled="confirm.pending.value" @click="confirm.submit">
        {{ $t("merge.submit") }}
      </UIButton>
    </div>
  </template>
  <template v-else>
    <Icon
      name="i-simple-icons-discord"
      class="size-12 self-center"
      :class="{ 'animate-bounce': !error }"
    />
    <h1 class="text-center text-xl font-semibold">
      {{ error ? $t("auth.fails.loading") : $t("auth.loading") }}
    </h1>
    <FormError class="text-center" :text="error" />
    <NuxtLink
      v-if="error"
      to="/"
      class="self-center text-sm underline underline-offset-4"
    >
      {{ $t("common.back") }}
    </NuxtLink>
  </template>
</template>

<script setup lang="ts">
import { NuxtLink } from "#components";

definePageMeta({ layout: "auth" });

const { t } = useI18n();
const auth = useAuth();
const { code, state } = useSecretQuery("code", "state");
const merge = ref<AccountMerge>();

const { error, submit } = useSubmit(async () => {
  const trip = returnFromDiscord();

  if (!trip) {
    throw new Error(t("auth.fails.started"));
  }

  if (!code || !state) {
    // They pressed cancel on the page of Discord
    return navigateTo(trip.action === "connect" ? trip.redirect : "/");
  }

  if (trip.action === "login") {
    const { session } = await auth.request(DiscordLoginMutation, { code, state });

    auth.start(session);

    return navigateTo(trip.redirect);
  }

  const { connectDiscord } = await auth.request(ConnectDiscordMutation, { code, state });

  if (connectDiscord.merge) {
    merge.value = connectDiscord.merge;
  } else {
    auth.user = connectDiscord.user;
    await navigateTo(trip.redirect);
  }
});

const confirm = useSubmit(async () => {
  if (merge.value) {
    auth.user = (
      await auth.request(ConfirmMergeMutation, { token: merge.value.token })
    ).user;
    await navigateTo("/dashboard");
  }
});

onMounted(submit);
useHead({ title: "Discord" });
</script>
