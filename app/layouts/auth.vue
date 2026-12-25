<template>
  <div class="grid min-h-screen lg:grid-cols-2">
    <div
      class="relative hidden flex-col justify-between overflow-hidden border-e bg-card p-8 lg:flex"
    >
      <!-- What this is about: episodes, and who still has to do something -->
      <div
        class="absolute inset-0 flex scale-125 -rotate-12 flex-col justify-center gap-4 mask-radial-from-10% mask-radial-to-65% opacity-70 select-none"
        aria-hidden="true"
      >
        <div
          v-for="row in 16"
          :key="row"
          class="flex justify-center gap-3"
          :class="{ 'translate-x-10': row % 2 }"
        >
          <span
            v-for="(role, column) in [...ROLES, ...ROLES]"
            :key="column"
            class="rounded-md border px-3 py-1.5 text-sm font-semibold"
            :class="
              (row * 5 + column * 3) % 7 < 4
                ? 'text-muted-foreground/50'
                : RoleColorPalette[role]
            "
            >{{ role }}</span
          >
        </div>
      </div>
      <AppLogo class="relative text-2xl" />
      <p class="relative text-sm text-muted-foreground">
        © {{ romanizeNumber(new Date().getFullYear()) }} naoTimes ·
        <a
          href="https://github.com/naoTimesdev/ui"
          class="underline-offset-4 hover:underline"
          >{{ $t("app.source") }}</a
        >
      </p>
    </div>
    <div class="flex flex-col items-center justify-center p-6">
      <div class="flex w-full max-w-md grow flex-col justify-center gap-6">
        <AppLogo class="self-center text-2xl lg:hidden" />
        <slot />
      </div>
      <div class="mt-8 flex items-center gap-4">
        <NuxtLink
          v-if="$route.path !== '/about'"
          to="/about"
          class="text-sm underline-offset-4 hover:underline"
        >
          {{ $t("about.header") }}
        </NuxtLink>
        <LangSelect />
        <DarkToggle />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const ROLES = ["TL", "TLC", "ENC", "ED", "TM", "TS", "QC"] as const;
</script>
