<template>
  <component
    :is="as"
    :type="as === 'button' ? type : undefined"
    :class="cn(buttonVariants({ variant, size }), $props.class)"
  >
    <Icon v-if="icon" :name="`i-lucide-${icon}`" class="size-4 shrink-0" />
    <slot />
  </component>
</template>

<script setup lang="ts">
import type { Component, HTMLAttributes } from "vue";
import { cva, type VariantProps } from "class-variance-authority";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium ring-offset-background transition focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-hidden active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-input bg-card shadow-xs hover:border-muted-foreground/40 hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        danger:
          "border border-input bg-card text-red-700 hover:border-red-500 hover:bg-red-500/10 dark:text-red-400",
        discord: "bg-[#5865f2] text-white hover:bg-[#4752c4]",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 px-3",
        lg: "h-11 px-8",
        icon: "size-10",
      },
    },
  },
);

type Variants = VariantProps<typeof buttonVariants>;

const {
  as = "button",
  size = "default",
  type = "button",
  variant = "default",
} = defineProps<{
  variant?: NonNullable<Variants["variant"]>;
  size?: NonNullable<Variants["size"]>;
  as?: string | Component;
  /** The name of a Lucide icon, in front of the text */
  icon?: string;
  type?: "button" | "submit";
  class?: HTMLAttributes["class"];
}>();
</script>
