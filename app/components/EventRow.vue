<template>
  <component :is="hasMore ? 'details' : 'div'">
    <component
      :is="hasMore ? 'summary' : 'div'"
      class="flex w-full items-center px-4 py-3 text-sm font-normal sm:px-5"
    >
      <span class="flex min-w-0 grow flex-wrap items-center gap-x-3 gap-y-1">
        <span class="min-w-0 grow basis-60">
          <span class="block font-semibold wrap-anywhere">{{ title }}</span>
          <span class="block text-xs wrap-anywhere text-muted-foreground">{{
            subject
          }}</span>
        </span>
        <span class="text-xs text-muted-foreground sm:text-end">
          <span class="block wrap-anywhere">{{ actor }}</span>
          <time :datetime="event.timestamp">
            {{ new Date(event.timestamp).toLocaleString(locale) }}
          </time>
        </span>
      </span>
    </component>
    <div v-if="hasMore" class="flex flex-col gap-3 px-4 pb-4 text-sm sm:px-5">
      <dl v-if="changes.length" class="flex flex-col gap-3">
        <div v-for="change in changes" :key="change.field">
          <dt class="text-xs text-muted-foreground">{{ fieldName(change.field) }}</dt>
          <dd class="mt-1 flex flex-col gap-1">
            <del
              v-for="(item, index) in change.before"
              :key="index"
              class="flex gap-2 rounded-sm bg-red-500/10 px-2 py-1 wrap-anywhere text-red-800 no-underline dark:text-red-300"
            >
              <span aria-hidden="true">−</span>{{ text(change.field, item) }}
            </del>
            <template v-for="(item, index) in change.after" :key="index">
              <ins
                v-if="change.before"
                class="flex gap-2 rounded-sm bg-green-500/10 px-2 py-1 wrap-anywhere text-green-800 no-underline dark:text-green-300"
              >
                <span aria-hidden="true">+</span>{{ text(change.field, item) }}
              </ins>
              <span v-else class="wrap-anywhere">{{ text(change.field, item) }}</span>
            </template>
          </dd>
        </div>
      </dl>
      <NuxtLink
        v-if="event.project"
        :to="`/dashboard/projects/${event.project.id}`"
        class="self-start underline underline-offset-4"
      >
        {{ event.project.title }}
      </NuxtLink>
      <NuxtLink
        v-if="everything && event.server"
        :to="`/dashboard/servers/${event.server.id}`"
        class="self-start underline underline-offset-4"
      >
        {{ event.server.name }}
      </NuxtLink>
      <details v-if="everything">
        <summary class="text-xs">{{ $t("event.raw") }}</summary>
        <pre
          class="mt-2 max-h-96 overflow-auto rounded-md bg-muted p-3 text-xs"
          dir="ltr"
          tabindex="0"
          >{{ JSON.stringify(event.data, null, 2) }}</pre>
      </details>
    </div>
  </component>
</template>

<script setup lang="ts">
const { event, everything } = defineProps<{
  event: LoggedEvent;
  /** For admins of Showtimes: also the server, and the data as it was saved */
  everything?: boolean;
}>();

const { t, te, locale, locales } = useI18n();

const data = computed(() => event.data as Record<string, unknown>);
const changes = computed<EventChange[]>(() => [
  // The API only tells the names of other servers
  ...(event.partners.length ? [{ field: "partners", after: event.partners }] : []),
  ...eventChanges(data.value),
]);
const hasMore = computed(() => everything || changes.value.length > 0 || !!event.project);

const title = computed(() => {
  const { type, number, key, role = key, finished, released, added_seconds } = data.value;
  const item = number === undefined ? "" : `#${String(number)}`;

  if (type === "progress_role_changed") {
    const name = t(finished ? "progress.roleDone" : "progress.roleUndone", { role });

    return `${name} · ${item}`;
  }

  if (type === "progress_release_changed") {
    return t(released ? "progress.released" : "progress.unreleased", { title: item });
  }

  if (event.kind === "SERVER_PREMIUM_CHANGED" && added_seconds === null) {
    return t("event.premiumEnded");
  }

  const change = `event.changes.${String(type)}`;
  const name = type && te(change) ? t(change) : t(`event.kinds.${event.kind}`);

  return [name, role, item].filter(Boolean).join(" · ");
});

const isFeed = event.kind.startsWith("FEED_");

/** What it is about. Something that is deleted only has what was saved about it */
const subject = computed(() => {
  const { title: project, name, username, url, id } = data.value;
  const about = event.project?.title ?? project ?? (isFeed ? url : undefined);

  return about && event.server && everything
    ? `${String(about)} · ${event.server.name}`
    : (about ?? event.server?.name ?? event.user?.username ?? name ?? username ?? id);
});

const actor = computed(() => {
  // Someone who deleted their own account is only known from the event
  const { id, username } = data.value;
  const own = event.actor === id ? (username as string | undefined) : undefined;
  const name = event.byOutsider
    ? t("event.outsider")
    : (event.actorUser?.username ?? own ?? event.actor);

  if (event.orchestrated) {
    return name ? t("event.viaBot", { name }) : t("event.bot");
  }

  return name ?? t("event.system");
});

/** Mostly called the same as where it is changed */
const FIELDS: Record<string, string> = {
  title: "project.title",
  aliases: "project.aliases",
  status: "project.status",
  user: "project.staff",
  poster: "project.poster",
  integrations: "event.links",
  owners: "member.header",
  kind: "member.privilege",
  avatar: "common.picture",
  api_key: "apiKey.header",
  added_seconds: "premium.header",
  ends_at: "event.until",
  scheduled_at: "project.releaseDate",
  reason: "episode.delay",
  url: "progress.releaseUrl",
  name: "server.name",
  translations: "staff.translations",
  order: "event.order",
  enabled: "rss.enabled",
  message: "rss.message",
  embed: "rss.embed",
  login: "login.submit",
  merged_username: "event.merged",
  partners: "event.partners",
  body: "news.body",
  link: "event.links",
  published_at: "news.date",
};

/** How a new account was made, the rest is Discord */
const LOGINS: Record<string, string> = {
  password: "account.login",
  passkey: "passkey.header",
  placeholder: "user.ghost",
};

const fieldName = (field: string) =>
  isFeed && field === "url"
    ? t("rss.address")
    : FIELDS[field]
      ? t(FIELDS[field])
      : field.replaceAll("_", " ");

/** The API hides who is not in the server */
const personName = (id: unknown) =>
  event.people.find((person) => person.id === id)?.username ??
  (id === "hidden" ? t("event.outsider") : String(id));

function text(field: string, value: unknown): string {
  const item = value as Record<string, unknown>;

  switch (field) {
    case "user":
      return personName(value);
    case "owners": {
      const projects = item.extras as string[];
      const rights = [
        t(`member.privileges.${String(item.privilege).toUpperCase()}`),
        ...(projects.length ? [t("member.projectCount", { n: projects.length })] : []),
      ];

      return `${personName(item.id)} (${rights.join(", ")})`;
    }
    case "integrations":
      return `${String(item.kind).replaceAll("_", " ")}: ${String(item.id)}`;
    case "status":
      return t(`project.statuses.${String(value).toUpperCase()}`);
    case "scheduled_at":
    case "ends_at":
    case "published_at":
      return new Date(String(value)).toLocaleString(locale.value);
    case "added_seconds":
      return new Intl.NumberFormat(locale.value, {
        style: "unit",
        unit: "day",
        unitDisplay: "long",
        maximumFractionDigits: 1,
      }).format(Number(value) / 86_400);
    case "translations": {
      const language = locales.value.find(({ code }) => code === item.locale);

      return `${language?.name ?? String(item.locale)}: ${String(item.name)}`;
    }
    case "enabled":
      return t(value ? "event.yes" : "event.no");
    case "avatar":
    case "embed":
    case "poster":
      return t("event.changed");
    case "api_key": {
      const rights = (item.capabilities as string[]).map((right) =>
        t(`apiKey.can.${right.toUpperCase()}`),
      );

      return `${String(item.name)} (${rights.join(", ")})`;
    }
    case "login":
      return LOGINS[String(value)] ? t(LOGINS[String(value)]!) : "Discord";
    case "discord_meta":
      return String(item.username);
    default:
      return typeof value === "object" ? JSON.stringify(value) : String(value);
  }
}
</script>
