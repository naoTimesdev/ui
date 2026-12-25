<template>
  <header class="border-b">
    <nav class="mx-auto flex h-14 max-w-screen-2xl items-center gap-3 px-4 sm:px-8">
      <NuxtLink to="/dashboard" class="shrink-0"><AppLogo /></NuxtLink>
      <UIDropdownMenu v-if="servers.servers.length > 0">
        <UIDropdownMenuTrigger as-child>
          <UIButton variant="ghost" size="sm" class="min-w-0 shrink">
            <span class="truncate">{{
              servers.active?.name ?? $t("nav.allServers")
            }}</span>
            <Icon name="i-lucide-chevrons-up-down" class="size-4 shrink-0" />
          </UIButton>
        </UIDropdownMenuTrigger>
        <UIDropdownMenuContent align="start" class="max-h-96 max-w-80 overflow-y-auto">
          <UIDropdownMenuRadioGroup v-model="servers.activeId">
            <UIDropdownMenuRadioItem value="" @select="toProjects">
              {{ $t("nav.allServers") }}
            </UIDropdownMenuRadioItem>
            <UIDropdownMenuRadioItem
              v-for="server in servers.servers"
              :key="server.id"
              :value="server.id"
              @select="toProjects"
            >
              {{ server.name }}
            </UIDropdownMenuRadioItem>
          </UIDropdownMenuRadioGroup>
          <UIDropdownMenuSeparator />
          <UIDropdownMenuItem @select="navigateTo('/dashboard/new')">
            <Icon name="i-lucide-plus" class="mr-2 size-4" />
            {{ $t("server.add") }}
          </UIDropdownMenuItem>
        </UIDropdownMenuContent>
      </UIDropdownMenu>
      <div class="ml-auto flex items-center gap-3">
        <DarkToggle />
        <UIDropdownMenu v-if="auth.user">
          <UIDropdownMenuTrigger as-child>
            <button type="button" class="rounded-full" :aria-label="$t('nav.account')">
              <UIAvatar class="size-9">
                <UIAvatarImage
                  v-if="auth.user.avatar"
                  :src="imageUrl(auth.user.avatar.url)"
                  alt=""
                />
                <UIAvatarFallback>{{ initials(auth.user.username) }}</UIAvatarFallback>
              </UIAvatar>
            </button>
          </UIDropdownMenuTrigger>
          <UIDropdownMenuContent align="end" class="w-52">
            <UIDropdownMenuLabel class="truncate">{{
              auth.user.username
            }}</UIDropdownMenuLabel>
            <UIDropdownMenuSeparator />
            <UIDropdownMenuItem @select="navigateTo('/dashboard/profile')">
              {{ $t("nav.account") }}
            </UIDropdownMenuItem>
            <UIDropdownMenuItem
              v-if="auth.user.kind !== 'USER'"
              @select="navigateTo('/dashboard/servers')"
            >
              {{ $t("nav.allServers") }}
            </UIDropdownMenuItem>
            <UIDropdownMenuItem
              v-if="auth.user.kind !== 'USER'"
              @select="navigateTo('/dashboard/users')"
            >
              {{ $t("nav.users") }}
            </UIDropdownMenuItem>
            <UIDropdownMenuItem @select="navigateTo('/about')">
              {{ $t("about.header") }}
            </UIDropdownMenuItem>
            <UIDropdownMenuItem @select="auth.logout().catch(fail)">
              {{ $t("nav.logout") }}
            </UIDropdownMenuItem>
          </UIDropdownMenuContent>
        </UIDropdownMenu>
      </div>
    </nav>
    <nav
      v-if="servers.active"
      class="mx-auto flex max-w-screen-2xl gap-6 overflow-x-auto px-4 text-sm sm:px-8"
      :aria-label="servers.active.name"
    >
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.to"
        :to="tab.to"
        class="shrink-0 border-b-2 border-transparent pb-2.5 text-muted-foreground hover:text-foreground"
        exact-active-class="border-foreground! font-semibold text-foreground!"
      >
        {{ tab.name }}
      </NuxtLink>
    </nav>
  </header>
  <div
    v-if="auth.user?.discord?.reconnect && !isLater"
    class="border-b bg-muted px-4 py-2 text-sm sm:px-8"
  >
    <div class="mx-auto flex max-w-screen-2xl flex-wrap items-center gap-x-4 gap-y-2">
      <span>{{ connect.error.value ?? $t("discord.reconnectText") }}</span>
      <button
        type="button"
        class="font-semibold underline underline-offset-4"
        :disabled="connect.pending.value"
        @click="connect.submit"
      >
        {{ $t("discord.reconnect") }}
      </button>
      <button
        type="button"
        class="ml-auto"
        :aria-label="$t('common.close')"
        @click="isLater = true"
      >
        <Icon name="i-lucide-x" class="block size-4" />
      </button>
    </div>
  </div>
  <div class="mx-auto flex max-w-screen-2xl flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
    <slot />
  </div>
</template>

<script setup lang="ts">
const auth = useAuth();
const servers = useServers();
const { fail } = useNotice();
const { t } = useI18n();
const route = useRoute();
const connect = useDiscordConnect();
const isLater = useSessionStorage("naotimesui.reconnect-later", false);
const tabs = computed(() => [
  { to: "/dashboard", name: t("nav.projects") },
  ...(servers.active && servers.isAtLeast(servers.active.id, "ADMIN")
    ? [{ to: `/dashboard/servers/${servers.active.id}/rss`, name: "RSS" }]
    : []),
  { to: `/dashboard/servers/${servers.active?.id}`, name: t("nav.settings") },
]);

function toProjects() {
  if (route.path !== "/dashboard") {
    navigateTo("/dashboard");
  }
}

onMounted(() => servers.load().catch(fail));
</script>
