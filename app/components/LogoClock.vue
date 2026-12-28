<template>
  <!-- `logo.svg`, but it runs: the short hand goes to the next petal after each turn of the long one -->
  <svg viewBox="0 0 440 440" aria-hidden="true">
    <clipPath :id="clip"><ellipse v-bind="PETAL" /></clipPath>
    <!-- Around 0, so that everything turns around the middle -->
    <g transform="translate(220 220)">
      <g v-for="n in 12" :key="n" :transform="`rotate(${n * 30 - 15})`">
        <ellipse v-bind="PETAL" class="fill-[#ebc3c4] dark:fill-[#6b4f4a]" />
        <g
          :clip-path="`url(#${clip})`"
          class="transition-opacity duration-300"
          :class="{ 'opacity-0': n !== pending }"
        >
          <path d="M-34-218h68v120h-68z" class="fill-[#d5e3ae] dark:fill-[#59653c]" />
          <path
            d="M-52-158 52-210M-52-116 52-168M-52-74 52-126"
            stroke-width="21"
            class="stroke-[#7fa32b] dark:stroke-[#c8ea76]"
          />
        </g>
        <ellipse
          v-bind="PETAL"
          class="fill-primary transition-opacity duration-300"
          :class="{ 'opacity-0': n >= pending }"
        />
      </g>
      <g
        class="stroke-[#46302c] dark:stroke-[#fbdbcb]"
        stroke-width="34"
        stroke-linecap="round"
      >
        <path
          d="M0 0V-46"
          class="hand"
          :class="{ 'mad-short': broken }"
          :style="{ transform: `rotate(${hour * 30 - 15}deg)` }"
        />
        <path
          d="M0 0V-64"
          class="hand"
          :class="{ 'mad-long': broken }"
          :style="{ transform: `rotate(${tick * 30 - 15}deg)` }"
        />
      </g>
    </g>
  </svg>
</template>

<script setup lang="ts">
const { broken } = defineProps<{ broken?: boolean }>();

const PETAL = { cy: -158, rx: 34, ry: 60 };

const clip = useId();
// Eight o'clock, as in the logo. They only count up, a hand must not turn back
const tick = ref(8 * 12);
const hour = computed(() => Math.floor(tick.value / 12));
const pending = computed(() => hour.value % 12 || 12);

if (!broken) {
  useAmbientInterval(() => tick.value++, 1000);
}
</script>

<style scoped>
/* A little too far and back, like the hand of a real clock */
.hand {
  transition: transform 0.25s cubic-bezier(0.4, 2.2, 0.6, 1);
}

/* Each hand its own way. The same as in `spa-loading-template.html` */
@media (prefers-reduced-motion: no-preference) {
  .mad-short {
    animation: mad-short 2.3s ease-in-out infinite;
  }

  .mad-long {
    animation: mad-long 1.7s ease-in-out infinite;
  }
}

@keyframes mad-long {
  from {
    transform: rotate(-15deg);
  }
  40% {
    transform: rotate(585deg);
  }
  55% {
    transform: rotate(625deg);
  }
  to {
    transform: rotate(1065deg);
  }
}
@keyframes mad-short {
  from {
    transform: rotate(225deg);
  }
  30% {
    transform: rotate(-75deg);
  }
  45% {
    transform: rotate(-105deg);
  }
  to {
    transform: rotate(-495deg);
  }
}
</style>
