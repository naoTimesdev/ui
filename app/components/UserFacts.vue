<template>
  <p class="text-xs wrap-anywhere text-muted-foreground">
    <template v-if="user.discord">{{ user.discord.id }} · </template>
    {{ $t(user.registered ? "user.joined" : "user.ghost", { date: day(user.created) }) }}
    <template v-if="user.lastActive">
      · {{ $t("user.lastActive", { date: day(user.lastActive) }) }}
    </template>
  </p>
  <p class="text-xs text-muted-foreground">
    <template v-if="user.work">{{ $t("user.work", { ...user.work }) }}</template>
    <span v-if="logins.length">
      · <span class="sr-only">{{ $t("user.logins") }}</span> {{ logins.join(", ") }}
    </span>
  </p>
</template>

<script setup lang="ts">
const { user } = defineProps<{ user: ListedUser }>();

const { t, locale } = useI18n();
const day = (date: string) => new Date(date).toLocaleDateString(locale.value);
/** How they can log in, a placeholder has a Discord user too */
const logins = computed(() =>
  user.registered
    ? [
        ...(user.discord ? ["Discord"] : []),
        ...(user.hasPassword ? [t("account.password")] : []),
        ...(user.passkeys?.length ? [t("passkey.header")] : []),
      ]
    : [],
);
</script>
