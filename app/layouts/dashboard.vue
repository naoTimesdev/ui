<template>
  <header class="border-b">
    <nav class="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4">
      <NuxtLink to="/dashboard"><AppLogo /></NuxtLink>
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
                <UIAvatarFallback>{{ initials }}</UIAvatarFallback>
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
            <UIDropdownMenuItem @select="auth.logout()">
              {{ $t("nav.logout") }}
            </UIDropdownMenuItem>
          </UIDropdownMenuContent>
        </UIDropdownMenu>
      </div>
    </nav>
  </header>
  <div class="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-6">
    <slot />
  </div>
</template>

<script setup lang="ts">
const auth = useAuth();
const servers = useServers();
const { fail } = useNotice();
const route = useRoute();

const initials = computed(() =>
  (auth.user?.username ?? "?").slice(0, 2).toLocaleUpperCase(),
);

function toProjects() {
  if (route.path !== "/dashboard") {
    navigateTo("/dashboard");
  }
}

onMounted(() => servers.load().catch(fail));
</script>
