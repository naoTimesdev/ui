<template>
  <h1 class="text-center text-xl font-semibold">{{ $t("login.header") }}</h1>
  <UIButton size="lg" variant="discord" :disabled="pending" @click="discord">
    <Icon name="i-simple-icons-discord" class="size-5" />
    {{ $t("login.discord") }}
  </UIButton>
  <UISplitText>{{ $t("login.connect") }}</UISplitText>
  <form class="flex flex-col gap-4" @submit.prevent="submit">
    <UIField
      v-model="email"
      :label="$t('account.email')"
      type="email"
      autocomplete="username"
      required
    />
    <UIField
      v-model="password"
      :label="$t('account.password')"
      type="password"
      autocomplete="current-password"
      required
    />
    <FormError :text="error ?? passkey.error.value" />
    <UIButton type="submit" size="lg" :disabled="pending">
      {{ $t("login.submit") }}
    </UIButton>
  </form>
  <div class="flex flex-wrap justify-center gap-x-6 gap-y-3 text-sm">
    <button
      v-if="hasPasskeys"
      type="button"
      class="underline-offset-4 hover:underline"
      @click="passkey.submit"
    >
      {{ $t("login.passkey") }}
    </button>
    <NuxtLink to="/forgot-password" class="underline-offset-4 hover:underline">
      {{ $t("login.forgot") }}
    </NuxtLink>
    <NuxtLink
      :to="{ path: '/register', query: route.query }"
      class="underline-offset-4 hover:underline"
    >
      {{ $t("login.register") }}
    </NuxtLink>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: "auth" });

const { t } = useI18n();
const route = useRoute();
const auth = useAuth();
const { apiUrl } = useRuntimeConfig().public;

const email = ref("");
const password = ref("");
const hasPasskeys = supportsPasskeys();
const redirect = computed(() => safeRedirect(route.query.redirect));

const { pending, error, submit } = useSubmit(async () => {
  const { session } = await auth.request(LoginMutation, {
    email: email.value,
    password: password.value,
  });

  auth.start(session);
  await navigateTo(redirect.value);
});

const passkey = useSubmit(async () => {
  const { challenge } = await auth.request(StartPasskeyLoginMutation);
  const credential = await getPasskey(challenge.options);

  if (credential) {
    const { token } = challenge;
    const { session } = await auth.request(PasskeyLoginMutation, { token, credential });

    auth.start(session);
    await navigateTo(redirect.value);
  }
});

function discord() {
  const url = new URL("/oauth2/discord/authorize", apiUrl);

  url.searchParams.set("redirect_url", redirect.value);
  leaveForDiscord(url.toString(), "login", redirect.value);
}

useHead({ title: () => t("login.header") });
</script>
