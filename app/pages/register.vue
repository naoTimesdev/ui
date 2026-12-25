<template>
  <h1 class="text-center text-xl font-semibold">{{ $t("register.header") }}</h1>
  <form class="flex flex-col gap-4" @submit.prevent="submit">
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
    <FormError :text="error" />
    <UIButton type="submit" size="lg" :disabled="pending">
      {{ $t("register.submit") }}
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

const { t } = useI18n();
const route = useRoute();
const auth = useAuth();

const username = ref("");
const email = ref("");
const password = ref("");

const { pending, error, submit } = useSubmit(async () => {
  const input = {
    username: username.value,
    email: email.value,
    password: password.value,
  };
  const { session } = await auth.request(RegisterMutation, { input });

  auth.start(session);
  await navigateTo(safeRedirect(route.query.redirect));
});

useHead({ title: () => t("register.header") });
</script>
