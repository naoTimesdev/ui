<template>
  <header class="sticky top-0 z-30 border-b bg-card">
    <nav
      class="mx-auto flex max-w-screen-2xl flex-wrap items-center gap-x-1 px-4 sm:gap-x-3 sm:px-8"
    >
      <NuxtLink to="/dashboard" class="flex h-14 shrink-0 items-center">
        <AppLogo />
      </NuxtLink>
      <UIDropdownMenu v-if="servers.servers.length > 0">
        <UIDropdownMenuTrigger as-child>
          <UIButton
            variant="ghost"
            size="sm"
            class="max-w-60 min-w-0 flex-1 justify-start sm:flex-none"
          >
            <NameAvatar
              v-if="servers.active"
              :name="servers.active.name"
              :image="servers.active.avatar"
              class="size-6 rounded-sm text-[0.625rem]"
            />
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
              <NameAvatar
                :name="server.name"
                :image="server.avatar"
                class="size-6 rounded-sm text-[0.625rem]"
              />
              {{ server.name }}
            </UIDropdownMenuRadioItem>
          </UIDropdownMenuRadioGroup>
          <UIDropdownMenuSeparator />
          <UIDropdownMenuItem @select="navigateTo('/dashboard/new')">
            <Icon name="i-lucide-plus" class="size-4" />
            {{ $t("server.add") }}
          </UIDropdownMenuItem>
        </UIDropdownMenuContent>
      </UIDropdownMenu>
      <!-- Under the rest if there is no space next to it -->
      <div
        v-if="servers.servers.length > 0"
        class="order-last flex w-full scrollbar-none justify-between gap-4 overflow-x-auto text-sm sm:justify-start sm:gap-6 lg:order-0 lg:ms-4 lg:w-auto lg:gap-5 2xl:gap-6"
      >
        <NuxtLink
          v-for="tab in tabs"
          :key="tab.to"
          :to="tab.to"
          class="flex shrink-0 items-center gap-2 border-b-2 pt-1 pb-2.5 transition-colors lg:h-14 lg:pt-0.5 lg:pb-0"
          :class="
            tab.active
              ? 'border-primary font-semibold text-foreground'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          "
        >
          <Icon :name="tab.icon" class="hidden size-4 sm:block" />
          {{ tab.name }}
        </NuxtLink>
      </div>
      <div class="ms-auto flex items-center gap-1 sm:gap-2">
        <CommandPalette v-if="auth.user" :pages="[...tabs, ...account, ...others]" />
        <div v-if="auth.user" class="hidden sm:block"><NewsMenu /></div>
        <DarkToggle />
        <UIDropdownMenu v-if="auth.user">
          <UIDropdownMenuTrigger as-child>
            <button
              type="button"
              class="relative rounded-full focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden"
              :aria-label="$t('nav.account')"
            >
              <NameAvatar :name="auth.user.username" :image="auth.user.avatar" />
              <span
                v-if="news.unread.value"
                class="absolute inset-e-0 top-0 size-2.5 rounded-full border-2 border-card bg-primary sm:hidden"
              />
            </button>
          </UIDropdownMenuTrigger>
          <UIDropdownMenuContent align="end" class="w-64">
            <UIDropdownMenuLabel class="truncate">{{
              auth.user.username
            }}</UIDropdownMenuLabel>
            <UIDropdownMenuSeparator />
            <UIDropdownMenuItem
              v-for="page in account"
              :key="page.to"
              @select="navigateTo(page.to)"
            >
              <Icon :name="page.icon" class="size-4" />
              {{ page.name }}
            </UIDropdownMenuItem>
            <!-- Next to this menu on a wider screen -->
            <UIDropdownMenuItem class="sm:hidden" @select="navigateTo('/dashboard/news')">
              <Icon name="i-lucide-megaphone" class="size-4" />
              {{ $t("news.header") }}
              <span
                v-if="news.unread.value"
                class="ms-auto size-2 rounded-full bg-primary"
              />
            </UIDropdownMenuItem>
            <UIDropdownMenuItem @select="navigateTo('/dashboard/changelog')">
              <Icon name="i-lucide-sparkles" class="size-4" />
              {{ $t("changelog.header") }}
              <span
                class="ms-auto ps-2 text-xs whitespace-nowrap text-muted-foreground"
                >{{ version }}</span
              >
            </UIDropdownMenuItem>
            <UIDropdownMenuItem @select="navigateTo('/about')">
              <Icon name="i-lucide-info" class="size-4" />
              {{ $t("about.header") }}
            </UIDropdownMenuItem>
            <UIDropdownMenuItem @select="auth.logout().catch(fail)">
              <Icon name="i-lucide-log-out" class="size-4" />
              {{ $t("nav.logout") }}
            </UIDropdownMenuItem>
          </UIDropdownMenuContent>
        </UIDropdownMenu>
      </div>
    </nav>
  </header>
  <PageBar
    v-if="auth.user?.discord?.reconnect && !isLater"
    class="bg-primary/10"
    @close="isLater = true"
  >
    <span>{{ connect.error.value ?? $t("discord.reconnectText") }}</span>
    <button
      type="button"
      class="font-semibold underline underline-offset-4"
      :disabled="connect.pending.value"
      @click="connect.submit"
    >
      {{ $t("discord.reconnect") }}
    </button>
  </PageBar>
  <div class="mx-auto flex max-w-screen-2xl flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
    <slot />
  </div>
</template>

<script setup lang="ts">
import { version } from "~~/package.json";

const auth = useAuth();
const servers = useServers();
const { fail } = useNotice();
const { t } = useI18n();
const route = useRoute();
const connect = useDiscordConnect();
const isLater = useSessionStorage("naotimesui.reconnect-later", false);
const news = useNews();
const tabs = computed(() => {
  const settings = `/dashboard/servers/${servers.active?.id}`;

  return [
    {
      to: "/dashboard",
      name: t("nav.projects"),
      icon: "i-lucide-clapperboard",
      active: /^\/dashboard(\/projects|\/?$)/.test(route.path),
    },
    {
      to: "/dashboard/tasks",
      name: t("nav.tasks"),
      icon: "i-lucide-list-checks",
      active: route.path === "/dashboard/tasks",
    },
    {
      to: "/dashboard/calendar",
      name: t("nav.calendar"),
      icon: "i-lucide-calendar-days",
      active: route.path === "/dashboard/calendar",
    },
    ...(servers.active && servers.isAtLeast(servers.active.id, "MANAGER")
      ? [
          {
            to: `${settings}/collaborations`,
            name: t("collab.header"),
            icon: "i-lucide-handshake",
            active: route.path === `${settings}/collaborations`,
          },
        ]
      : []),
    ...(servers.active && servers.isAtLeast(servers.active.id, "ADMIN")
      ? [
          {
            to: `${settings}/rss`,
            name: "RSS",
            icon: "i-lucide-rss",
            active: route.path.startsWith(`${settings}/rss`),
          },
          {
            to: `${settings}/events`,
            name: t("event.header"),
            icon: "i-lucide-scroll-text",
            active: route.path === `${settings}/events`,
          },
        ]
      : []),
    ...(servers.active
      ? [
          {
            to: settings,
            name: t("nav.settings"),
            icon: "i-lucide-settings",
            active: route.path === settings,
          },
        ]
      : []),
  ];
});

const account = computed(() => [
  { to: "/dashboard/profile", name: t("nav.account"), icon: "i-lucide-user" },
  ...(auth.user && auth.user.kind !== "USER"
    ? [
        {
          to: "/dashboard/servers",
          name: t("nav.allServers"),
          icon: "i-lucide-server",
        },
        { to: "/dashboard/users", name: t("nav.users"), icon: "i-lucide-users" },
        { to: "/dashboard/events", name: t("nav.events"), icon: "i-lucide-scroll-text" },
        { to: "/dashboard/status", name: t("nav.status"), icon: "i-lucide-activity" },
      ]
    : []),
]);
/** What else can be opened from the command palette */
const others = computed(() => [
  ...(servers.servers.some(({ id }) => servers.isAtLeast(id, "MANAGER"))
    ? [
        {
          to: "/dashboard/projects/new",
          name: t("project.add"),
          icon: "i-lucide-plus",
        },
      ]
    : []),
  { to: "/dashboard/new", name: t("server.add"), icon: "i-lucide-plus" },
  { to: "/dashboard/news", name: t("news.header"), icon: "i-lucide-megaphone" },
  {
    to: "/dashboard/changelog",
    name: t("changelog.header"),
    icon: "i-lucide-sparkles",
  },
  { to: "/about", name: t("about.header"), icon: "i-lucide-info" },
]);

function toProjects() {
  // These have the same list for one server and for all of them
  if (!["/dashboard", "/dashboard/tasks", "/dashboard/calendar"].includes(route.path)) {
    navigateTo("/dashboard");
  }
}

onMounted(() => {
  servers.load().catch(fail);
  // Nobody misses them if they cannot be loaded
  news.load().catch(() => undefined);
});
</script>
