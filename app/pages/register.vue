<template>
  <h1 class="text-center text-xl font-semibold">{{ $t("register.header") }}</h1>
  <div
    v-if="passkeysOk"
    role="group"
    :aria-label="$t('register.method')"
    class="grid grid-cols-2 rounded-md border bg-muted/60 p-0.5 text-sm"
  >
    <button
      v-for="option in ['password', 'passkey'] as const"
      :key="option"
      type="button"
      :aria-pressed="mode === option"
      class="rounded-sm px-3 py-1.5 font-medium transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
      :class="
        mode === option
          ? 'bg-card text-foreground shadow-xs'
          : 'text-muted-foreground hover:text-foreground'
      "
      @click="mode = option"
    >
      {{ $t(`register.modes.${option}`) }}
    </button>
  </div>
  <form
    v-if="mode === 'password'"
    class="flex flex-col gap-4"
    @submit.prevent="submitPassword"
  >
    <UIField
      v-model="username"
      :label="$t('account.username')"
      autocomplete="nickname"
      minlength="3"
      maxlength="128"
      required
    />
    <UIField
      v-model="email"
      :label="$t('account.email')"
      type="email"
      autocomplete="username"
      maxlength="254"
      required
    />
    <UIField
      v-model="password"
      :label="$t('account.password')"
      :hint="$t('account.passwordHint')"
      type="password"
      autocomplete="new-password"
      minlength="10"
      maxlength="128"
      required
    />
    <CaptchaCheck v-model="captcha" />
    <FormError :text="passwordForm.error.value" />
    <UIButton
      type="submit"
      size="lg"
      :disabled="passwordForm.pending.value || captcha === undefined"
    >
      {{ $t("register.submit") }}
    </UIButton>
  </form>
  <form v-else class="flex flex-col gap-4" @submit.prevent="submitPasskey">
    <UIField
      v-model="username"
      :label="$t('account.username')"
      autocomplete="nickname"
      minlength="3"
      maxlength="128"
      required
    />
    <UIField
      v-model="email"
      :label="$t('account.emailOptional')"
      :hint="$t('account.emailOptionalHint')"
      type="email"
      autocomplete="username"
      maxlength="254"
    />
    <UIField
      v-model="passkeyName"
      :label="$t('passkey.name')"
      :placeholder="$t('passkey.defaultName')"
      maxlength="64"
    />
    <CaptchaCheck v-model="captcha" />
    <FormError :text="passkeyForm.error.value" />
    <UIButton
      type="submit"
      size="lg"
      icon="key-round"
      :disabled="passkeyForm.pending.value || captcha === undefined"
    >
      {{ $t("register.submitPasskey") }}
    </UIButton>
  </form>
  <NuxtLink
    :to="{ path: '/', query: route.query }"
    class="self-center text-sm underline-offset-4 hover:underline"
  >
    {{ $t("register.login") }}
  </NuxtLink>
</template>

<script setup lang="ts">
definePageMeta({ layout: "auth" });

const { t, locale } = useI18n();
const route = useRoute();
const auth = useAuth();

const passkeysOk = ref(false);
const mode = ref<"password" | "passkey">("password");
const username = ref("");
const email = ref("");
const password = ref("");
const passkeyName = ref("");
const { token: captcha, take: takeCaptcha } = useCaptcha();

const passwordForm = useSubmit(async () => {
  const input = {
    username: username.value,
    email: email.value,
    password: password.value,
    captcha: takeCaptcha(),
  };
  const { session } = await auth.request(RegisterMutation, { input });

  auth.start(session);
  await navigateTo(safeRedirect(route.query.redirect));
});

const passkeyForm = useSubmit(async () => {
  const trimmedEmail = email.value.trim();
  const { challenge } = await auth.request(StartPasskeySignupMutation, {
    input: {
      username: username.value.trim(),
      email: trimmedEmail || null,
      locale: locale.value,
      captcha: takeCaptcha(),
    },
  });

  const credential = await createPasskey(challenge.options);

  if (!credential) {
    return;
  }

  const { session } = await auth.request(FinishPasskeySignupMutation, {
    token: challenge.token,
    credential,
    name: passkeyName.value.trim() || t("passkey.defaultName"),
  });

  auth.start(session);
  await navigateTo(safeRedirect(route.query.redirect));
});

const submitPassword = () => passwordForm.submit();
const submitPasskey = () => passkeyForm.submit();

watch(mode, () => {
  passwordForm.error.value = undefined;
  passkeyForm.error.value = undefined;
});
onMounted(() => {
  passkeysOk.value = supportsPasskeys();
});
useHead({ title: () => t("register.header") });
</script>
