<template>
  <!-- What this is about: episodes, and who still has to do something -->
  <div class="absolute inset-0 overflow-hidden select-none" aria-hidden="true" dir="ltr">
    <!-- Only `transform` and `opacity` move in here, the graphics card does that by itself -->
    <div
      class="absolute inset-y-0 -left-1/4 flex w-3/2 -rotate-12 flex-col justify-center gap-4"
    >
      <div
        v-for="row in rows"
        :key="row"
        v-memo="[done[row], pressed?.row === row ? pressed : null]"
        class="slide flex w-max gap-4 pe-4"
        :style="{
          animationDuration: `${90 + ((row * 37) % 60)}s`,
          animationDirection: row % 2 ? 'reverse' : 'normal',
        }"
      >
        <span
          v-for="n in COLUMNS * COPIES"
          :key="n"
          class="relative shrink-0 rounded-md border px-4 py-2 font-semibold"
          :class="[
            RoleColorPalette[role(n)],
            { press: pressed?.row === row && pressed.column === n % COLUMNS },
          ]"
        >
          {{ role(n) }}
          <span
            class="absolute -inset-px flex items-center justify-center gap-1 rounded-md border bg-card text-muted-foreground/60 transition-opacity duration-300"
            :class="{ 'opacity-0': !isDone(row, n) }"
            ><span class="text-xs">✓</span>{{ role(n) }}</span
          >
        </span>
      </div>
    </div>
    <!-- Cheaper than a mask, which would be drawn again for every frame. The logo is in the middle -->
    <div
      class="absolute inset-0 bg-radial from-card from-30% via-card/25 via-60% to-card"
    />
    <!-- For the text at the bottom -->
    <div
      class="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-card from-40% to-card/0"
    />
  </div>
</template>

<script setup lang="ts">
const ROLES = ["TL", "TLC", "ENC", "ED", "TM", "TS", "QC"] as const;
// Twice the roles, so that it does not repeat right next to itself
const COLUMNS = ROLES.length * 2;
// One of them slides out of view until it starts over
const COPIES = 3;

const { width, height } = useWindowSize();
// It is turned, so the width of the panel needs rows too
const rows = computed(() => Math.ceil((height.value + width.value * 0.12) / 56) + 1);
const role = (n: number) => ROLES[n % ROLES.length]!;

/** The columns that are done, for every row that differs from how it started */
const done = shallowReactive<Record<number, Set<number>>>({});
const pressed = shallowRef<{ row: number; column: number }>();
const startsDone = (row: number) =>
  new Set(
    Array.from({ length: COLUMNS }, (_, column) => column).filter(
      (column) => (row * 5 + column * 3) % 7 < 4,
    ),
  );
const isDone = (row: number, n: number) =>
  (done[row] ?? startsDone(row)).has(n % COLUMNS);

useAmbientInterval(() => {
  // The ones in the middle, the others are hardly visible
  const row = Math.ceil(rows.value * (0.2 + Math.random() * 0.6));
  const column = Math.floor(Math.random() * COLUMNS);
  const next = new Set(done[row] ?? startsDone(row));

  if (!next.delete(column)) {
    next.add(column);
  }

  done[row] = next;
  pressed.value = { row, column };
}, 900);
</script>

<style scoped>
.slide {
  animation: slide linear infinite;
  will-change: transform;
}

.press {
  animation: press 0.35s ease-out;
}

@keyframes slide {
  to {
    transform: translateX(calc(-100% / 3));
  }
}

@keyframes press {
  40% {
    transform: scale(0.85);
  }
}

@media (prefers-reduced-motion: reduce) {
  .slide,
  .press {
    animation: none;
  }
}
</style>
