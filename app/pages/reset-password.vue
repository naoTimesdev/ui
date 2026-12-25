<template>
  <h1 class="text-center text-xl font-semibold">{{ $t("reset.header") }}</h1>
  <form class="flex flex-col gap-4" @submit.prevent="submit">
    <UIField
      v-model="password"
      :label="$t('account.newPassword')"
      :hint="$t('account.passwordHint')"
      type="password"
      autocomplete="new-password"
      minlength="10"
      maxlength="128"
      required
    />
    <FormError :text="error" />
    <UIButton type="submit" size="lg" :disabled="pending">
      {{ $t("common.save") }}
    </UIButton>
  </form>
</template>

<script setup lang="ts">
definePageMeta({ layout: "auth" });

const { t } = useI18n();
const auth = useAuth();
const { token } = useSecretQuery("token");
const password = ref("");

const { pending, error, submit } = useSubmit(async () => {
  const { session } = await auth.request(ResetPasswordMutation, {
    token,
    password: password.value,
  });

  auth.start(session);
  await navigateTo("/dashboard");
});

useHead({ title: () => t("reset.header") });
</script>
