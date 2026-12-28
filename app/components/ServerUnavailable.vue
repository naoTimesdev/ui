<template>
  <div class="flex h-screen flex-col items-center justify-center px-2">
    <!-- Main "Screen" -->
    <div
      ref="mouseArea"
      class="absolute top-0 left-0 -z-10 h-screen w-screen overflow-hidden"
    >
      <!-- This will follow mouse cursor -->
      <div ref="mouseTrail" class="absolute rounded-full bg-primary/40" />
    </div>
    <!-- The clock is where the loading screen has it, the text goes below without moving it -->
    <div class="relative flex flex-col items-center gap-6 select-none">
      <LogoClock broken class="size-48" />
      <span class="text-5xl leading-none font-variable"
        >nao<span class="font-variable variation-weight-bold">Times</span></span
      >
      <div class="absolute top-full mt-8 w-max max-w-[calc(100vw-2rem)] text-center">
        <h1 class="text-xl font-semibold">{{ $t("app.unavailable.header") }}</h1>
        <p class="mt-2 text-sm text-muted-foreground">
          {{ $t("app.unavailable.message") }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
const offline = useOffline();
const { apiUrl } = useRuntimeConfig().public;

// Try again until it is back, a bit slower each time
let delay = 2000;
let timer: ReturnType<typeof setTimeout>;

async function check() {
  try {
    await postGraphQL(apiUrl, PingQuery, {});
    offline.value = false;
    // Also asks for the session again
    reloadNuxtApp();
  } catch {
    delay = Math.min(delay * 2, 60_000);
    timer = setTimeout(check, delay);
  }
}

timer = setTimeout(check, delay);

const PETALS = [
  "bg-primary",
  "bg-[#7fa32b] dark:bg-[#c8ea76]",
  "bg-[#ebc3c4] dark:bg-[#6b4f4a]",
];
const mouseArea = ref<HTMLElement | null>(null);
const mouseTrail = ref<HTMLElement | null>(null);
const { x, y } = useMouse({ touch: false });
const { pressed } = useMousePressed({
  touch: false,
  drag: false,
});

const unwatchMouseTrail = watch(
  [x, y],
  () => {
    if (mouseTrail.value) {
      // Set size, the more "center" the bigger
      // Range from 40px to 300px and bigger blur the more close to center
      // Drops are linear

      // Center is a boxed area
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;

      const distanceX = Math.abs(centerX - x.value);
      const distanceY = Math.abs(centerY - y.value);

      const maxDistance = Math.sqrt(centerX ** 2 + centerY ** 2);
      const currentDistance = Math.sqrt(distanceX ** 2 + distanceY ** 2);

      const size = 40 + (1 - currentDistance / maxDistance) * 260; // Size ranges from 40px to 300px

      const mouseX = x.value - size / 2;
      const mouseY = y.value - size / 2;

      mouseTrail.value.style.left = `${mouseX}px`;
      mouseTrail.value.style.top = `${mouseY}px`;

      mouseTrail.value.style.width = `${size}px`;
      mouseTrail.value.style.height = `${size}px`;

      const blurSize = Math.ceil(size / 3);

      mouseTrail.value.style.filter = `blur(${blurSize}px)`;
    }
  },
  {
    immediate: true,
  },
);

const unwatchMouseClick = watch(pressed, (mClick) => {
  if (mClick && mouseArea.value) {
    const posX = x.value;
    const posY = y.value;

    const drop = document.createElement("div");

    // A petal of the logo
    const color = PETALS[Math.floor(Math.random() * PETALS.length)]!;
    const width = 24 + Math.random() * 24;
    const height = width * 1.75;

    drop.className = `absolute rounded-[50%] animate-shrink ${color}`;
    drop.style.width = `${width}px`;
    drop.style.height = `${height}px`;
    drop.style.left = `${posX - width / 2}px`;
    drop.style.top = `${posY - height / 2}px`;
    drop.style.rotate = `${Math.random() * 360}deg`;

    mouseArea.value.appendChild(drop);

    setTimeout(() => {
      drop.remove();
    }, 1600);
  }
});

onBeforeUnmount(() => {
  clearTimeout(timer);
  unwatchMouseTrail();
  unwatchMouseClick();
});
</script>

<style>
.animate-shrink {
  animation: shrink 1.5s forwards;
}

@keyframes shrink {
  0% {
    transform: scale(1);
    opacity: 1;
  }
  100% {
    transform: scale(0);
    opacity: 0;
  }
}
</style>
