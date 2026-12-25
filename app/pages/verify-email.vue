<template>
  <h1 class="text-center text-xl font-semibold">{{ $t("verify.header") }}</h1>
  <p v-if="done" role="status" class="text-center text-sm">{{ $t("verify.done") }}</p>
  <FormError class="text-center" :text="error" />
  <NuxtLink to="/dashboard" class="text-center text-sm underline underline-offset-4">
    {{ $t("common.continue") }}
  </NuxtLink>
</template>

<script setup lang="ts">
definePageMeta({ layout: "auth" });

const { t } = useI18n();
const auth = useAuth();
const { token } = useSecretQuery("token");
const done = ref(false);

const { error, submit } = useSubmit(async () => {
  await auth.request(VerifyEmailMutation, { token });
  done.value = true;

  if (auth.user) {
    auth.user = { ...auth.user, emailVerified: true };
  }
});

onMounted(submit);
useHead({ title: () => t("verify.header") });
</script>
