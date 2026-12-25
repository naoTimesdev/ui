<template>
  <UIAvatar class="size-8" aria-hidden="true">
    <UIAvatarImage
      v-if="member.avatar"
      :src="member.avatar"
      alt=""
      referrerpolicy="no-referrer"
    />
    <UIAvatarFallback>{{
      initials(member.nickname ?? member.username)
    }}</UIAvatarFallback>
  </UIAvatar>
  <span class="min-w-0 wrap-anywhere">
    <span class="font-semibold">{{ member.nickname ?? member.username }}</span>
    <span v-if="member.nickname" class="block text-xs text-muted-foreground">
      {{ member.username }}
    </span>
  </span>
</template>

<script setup lang="ts">
defineProps<{ member: DiscordPerson }>();
</script>
