<template>
  <div class="grid min-h-screen lg:grid-cols-2">
    <div
      class="hidden flex-col justify-between border-e border-zinc-300 bg-zinc-100 p-8 lg:flex dark:border-zinc-800 dark:bg-zinc-900"
    >
      <AppLogo class="text-2xl" />
      <p class="text-sm text-muted-foreground">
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
