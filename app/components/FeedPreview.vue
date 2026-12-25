<template>
  <div class="flex flex-col gap-2 rounded-md border p-4 text-sm wrap-anywhere">
    <DiscordText v-if="message.trim()" :text="message.slice(0, 2000)" />
    <div
      v-if="embed"
      class="flex max-w-lg flex-col gap-2 rounded-sm border border-s-4 bg-muted p-3"
      :style="{ borderLeftColor: border }"
    >
      <div class="flex gap-3">
        <div class="flex min-w-0 grow flex-col gap-1.5">
          <p v-if="embed.author" class="flex items-center gap-2 text-xs font-semibold">
            <img
              v-if="isWeb(embed.authorImage)"
              :src="embed.authorImage"
              alt=""
              referrerpolicy="no-referrer"
              class="size-5 rounded-full object-cover"
            />
            {{ embed.author }}
          </p>
          <div
            v-if="embed.title"
            class="font-semibold"
            :class="{ 'text-blue-700 dark:text-blue-400': embed.url }"
          >
            <DiscordText :text="embed.title.slice(0, 256)" />
          </div>
          <DiscordText
            v-if="embed.description"
            class="max-h-72 overflow-y-auto"
            :text="embed.description.slice(0, 4096)"
          />
        </div>
        <img
          v-if="isWeb(embed.thumbnail)"
          :src="embed.thumbnail"
          alt=""
          referrerpolicy="no-referrer"
          class="size-16 shrink-0 rounded-sm object-cover"
        />
      </div>
      <img
        v-if="isWeb(embed.image)"
        :src="embed.image"
        alt=""
        referrerpolicy="no-referrer"
        class="max-h-72 self-start rounded-sm"
      />
      <p
        v-if="embed.footer || date"
        class="flex items-center gap-2 text-xs text-muted-foreground"
      >
        <img
          v-if="embed.footer && isWeb(embed.footerImage)"
          :src="embed.footerImage"
          alt=""
          referrerpolicy="no-referrer"
          class="size-4 rounded-full object-cover"
        />
        {{ [embed.footer, date].filter(Boolean).join(" • ") }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
// Cut where the bot cuts it, Discord refuses anything longer
const { color, time } = defineProps<{
  message: string;
  embed?: FeedEmbedText;
  color?: number;
  time?: string;
}>();

const { locale } = useI18n();
const border = computed(() =>
  color === undefined ? undefined : `#${color.toString(16).padStart(6, "0")}`,
);
const date = computed(() => {
  const parsed = new Date(time ?? "");

  return Number.isNaN(parsed.getTime())
    ? undefined
    : parsed.toLocaleString(locale.value, { dateStyle: "short", timeStyle: "short" });
});
const isWeb = (address: string) => /^https?:\/\//.test(address);
</script>
