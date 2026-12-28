<template>
  <div class="grid min-h-screen lg:grid-cols-2">
    <div class="relative hidden flex-col overflow-hidden border-e bg-card p-8 lg:flex">
      <RolePattern v-if="isWide" />
      <div
        class="relative flex grow flex-col items-center justify-center gap-6 select-none"
      >
        <LogoClock v-if="isWide" class="size-48" />
        <span class="text-5xl font-variable"
          >nao<span class="font-variable variation-weight-bold">Times</span></span
        >
      </div>
      <p class="relative text-sm text-muted-foreground">
        © {{ romanizeNumber(new Date().getFullYear()) }} naoTimes ·
        <a
          href="https://github.com/naoTimesdev"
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
// The same as `lg:`, there is no space for it on a phone
const isWide = useMediaQuery("(min-width: 64rem)");
</script>
