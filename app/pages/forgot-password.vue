<template>
  <h1 class="text-center text-xl font-semibold">{{ $t("forgot.header") }}</h1>
  <p v-if="sent" role="status" class="text-center text-sm">
    {{ $t("forgot.sent", { email }) }}
  </p>
  <form v-else class="flex flex-col gap-4" @submit.prevent="submit">
    <UIField
      v-model="email"
      :label="$t('account.email')"
      type="email"
      autocomplete="username"
      required
    />
    <FormError :text="error" />
    <UIButton type="submit" size="lg" :disabled="pending">
      {{ $t("forgot.submit") }}
    </UIButton>
  </form>
  <NuxtLink to="/" class="text-center text-sm underline-offset-4 hover:underline">
    {{ $t("common.back") }}
  </NuxtLink>
</template>

<script setup lang="ts">
definePageMeta({ layout: "auth" });

const { t } = useI18n();
const auth = useAuth();
const email = ref("");
const sent = ref(false);

const { pending, error, submit } = useSubmit(async () => {
  await auth.request(RequestResetMutation, { email: email.value });
  sent.value = true;
});

useHead({ title: () => t("forgot.header") });
</script>
