<template>
  <div class="font-embed-display tracking-tight">
    <div
      class="relative grid gap-2 bg-transparent px-1 pb-2 sm:grid-cols-2 sm:px-2 sm:py-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      <EmbedErrorCard v-if="!serverData">
        {{ $t("embed.error.notFound") }}
      </EmbedErrorCard>
      <EmbedErrorCard v-else-if="!projectsData">
        {{ $t("embed.error.failedProjects") }}
      </EmbedErrorCard>
      <EmbedErrorCard v-else-if="latestProjects.length === 0">
        {{ $t("embed.error.noProjects") }}
      </EmbedErrorCard>
      <EmbedCard
        v-for="project in latestProjects"
        v-else-if="latestProjects.length > 0"
        :key="project.id"
        :project="project"
        :language="embedLang"
        :accent="embedAccent"
        @toggle-dropdown="dispatchNewHeight"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { LocationQueryValue } from "vue-router";

const defaultParams = { lang: "id", accent: "green", dark: "false" };

const route = useRoute();
const router = useRouter();
const runtimeConfig = useRuntimeConfig();
const { id, accent, dark, lang } = route.query;
const { loadLocaleMessages } = useI18n();

const getFirst = (
  value: string | string[] | LocationQueryValue | LocationQueryValue[] | undefined,
): string | undefined => {
  if (value === undefined || value === null) {
    return;
  }

  if (Array.isArray(value)) {
    return value[0] ?? undefined;
  }

  return value ?? "";
};

const mergedConfig = Object.assign({}, defaultParams, {
  lang: getFirst(lang) ?? defaultParams.lang,
  accent: getFirst(accent) ?? defaultParams.accent,
  dark: getFirst(dark) ?? defaultParams.dark,
});

function oneOf<T extends string>(valid: readonly T[], value: string) {
  return valid.find((item) => item === value);
}

const embedLang = ref(oneOf(ValidLocales, mergedConfig.lang) ?? "id");
const embedAccent = ref(oneOf(ValidAccent, mergedConfig.accent) ?? "green");

// Only the language of the page itself is loaded otherwise
await loadLocaleMessages(embedLang.value);
watch(embedLang, (value) => loadLocaleMessages(value));

const serverId = computed(() => {
  const srvId = getFirst(id);

  if (srvId && isDiscordSnowflake(srvId)) {
    return { id: srvId, kind: "discord" };
  }

  return { id: srvId, kind: "ulid" };
});

function isDiscordSnowflake(value: string): boolean {
  // Check if have alphabet
  if (value.match(/[a-zA-Z]/)) {
    return false;
  }

  const parseBigInt = Number.parseInt(value, 10);

  if (Number.isNaN(parseBigInt)) {
    return false;
  }

  const discordEpoch = 1420070400000;

  return parseBigInt > discordEpoch;
}

const { data: embed } = await useAsyncData(
  `embed-${serverId.value.kind}-${serverId.value.id}`,
  async () => {
    const { id: wanted, kind } = serverId.value;

    // Only the server may use the key, and the browser gets its answer with the page
    if (!import.meta.server || !wanted) {
      return null;
    }

    const { apiPrivateKey, apiPrivateUrl } = runtimeConfig;
    const headers = { Authorization: `Token ${apiPrivateKey}` };
    const data = await postGraphQL(
      apiPrivateUrl,
      EmbedServerQuery,
      kind === "discord"
        ? { integration: { id: wanted, kind: "DISCORD_GUILD" } }
        : { ids: [wanted] },
      headers,
    );
    const server = data.servers.nodes[0];

    if (!server) {
      return null;
    }

    const projects = await postGraphQL(
      apiPrivateUrl,
      EmbedProjectsQuery,
      { id: server.id },
      headers,
    )
      .then((result) => result.projects.nodes)
      .catch(() => null);

    return { server, projects };
  },
);
const serverData = computed(() => embed.value?.server);
const projectsData = computed(() => embed.value?.projects);

const latestProjects = computed(() => {
  const projects = projectsData.value ?? [];

  // Include project with debt
  return projects.filter((project) => project.progress.length > 0);
});

function getHeadInfo(server?: {
  id: string;
  name: string;
}): Parameters<typeof useHeadSafe>[0] {
  if (server) {
    const ogAPI = new URL("https://og-api.naoti.me/large");

    const searchParams = new URLSearchParams();

    searchParams.set("name", server.name);
    searchParams.set("count", latestProjects.value.length.toString());
    searchParams.set("total", projectsData.value?.length.toString() ?? "0");

    ogAPI.search = searchParams.toString();

    const embedUrlBase = new URL(runtimeConfig.public.domainUrl);
    const embedSearch = new URLSearchParams();

    embedSearch.set("id", server.id);
    embedUrlBase.pathname = "/embed";
    embedUrlBase.search = embedSearch.toString();

    const title = `Utang - ${server.name}`;
    const description = projectsData.value
      ? `${latestProjects.value.length} dari ${projectsData.value.length} garapan masih utang.`
      : `Sebuah daftar utang untuk ${server.name}`;

    return {
      title,
      meta: [
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:image", content: ogAPI.toString() },
        { property: "og:image:width", content: "1280" },
        { property: "og:image:height", content: "720" },
        { property: "og:image:alt", content: title },
        { property: "og:url", content: embedUrlBase.toString() },
      ],
    };
  }

  return {
    title: "Tidak ditemukan",
    meta: [{ name: "description", content: "Server tidak ditemukan" }],
  };
}

function dispatchNewHeight() {
  if (window.parent) {
    const height = document.body.scrollHeight;

    window.parent.postMessage(JSON.stringify({ action: "resize", height }), "*");
  }
}

function propagateHashChange() {
  // get the hash
  const hash = window.location.hash;
  // strip out the # character
  const hashValue = hash.replace("#", "");
  // parse as query format
  const parsedHash = new URLSearchParams(hashValue);

  // apply changes
  const darkify = parsedHash.get("dark");

  if (darkify && castBooleanNull(darkify)) {
    window.document.documentElement.classList.add("dark");
  } else if (darkify && !castBooleanNull(darkify)) {
    window.document.documentElement.classList.remove("dark");
  }

  const newAccent = parsedHash.get("accent");
  const newLang = parsedHash.get("lang");

  if (
    newAccent &&
    newAccent !== embedAccent.value &&
    ValidAccent.includes(newAccent as ColorAccent)
  ) {
    embedAccent.value = newAccent as ColorAccent;
  }

  if (
    newLang &&
    newLang !== embedLang.value &&
    ValidLocales.includes(newLang as AvailableLocalesType)
  ) {
    embedLang.value = newLang as AvailableLocalesType;
  }
}

function propagateEventChange(event: MessageEvent<string>) {
  if (!event.data) {
    return;
  }

  let data: { action: string; target: string };

  try {
    data = JSON.parse(event.data);
  } catch {
    // console.error("embed.propagateEventChange: No data received");
    return;
  }

  const root = window.document.documentElement;

  if (data.action === "setDark") {
    const isDark = castBooleanNull(data.target);

    if (isDark) {
      if (!root.classList.contains("dark")) {
        root.classList.add("dark");
      }
    } else {
      if (root.classList.contains("dark")) {
        root.classList.remove("dark");
      }
    }
  } else if (
    data.action === "setAccent" &&
    ValidAccent.includes(data.target as ColorAccent)
  ) {
    embedAccent.value = data.target as ColorAccent;
  } else if (
    data.action === "setLanguage" &&
    ValidLocales.includes(data.target as AvailableLocalesType)
  ) {
    embedLang.value = data.target as AvailableLocalesType;
  }
}

onMounted(() => {
  const fromHash = new URLSearchParams(window.location.hash.replace("#", ""));
  const hashLang = fromHash.get("lang");
  const hasAccent = fromHash.get("accent");
  const hashDark = fromHash.get("dark");

  // Check dark mode
  const darkify = hashDark
    ? castBooleanNull(hashDark)
    : mergedConfig.dark || defaultParams.dark;

  if (darkify && castBooleanNull(darkify)) {
    window.document.documentElement.classList.add("dark");
  } else if (darkify && !castBooleanNull(darkify)) {
    window.document.documentElement.classList.remove("dark");
  }

  if (hasAccent && ValidAccent.includes(hasAccent as ColorAccent)) {
    embedAccent.value = hasAccent as ColorAccent;
  }

  if (hashLang && ValidLocales.includes(hashLang as AvailableLocalesType)) {
    embedLang.value = hashLang as AvailableLocalesType;
  }

  nextTick(() => {
    dispatchNewHeight();

    // Change router URL without reloading
    if (serverData.value) {
      router.replace({
        query: { id: serverData.value.id },
        // Add hash
        hash: `#lang=${mergedConfig.lang}&accent=${mergedConfig.accent}&dark=${darkify}`,
      });
    }

    window.addEventListener("hashchange", propagateHashChange);
    window.addEventListener("message", propagateEventChange);
  });
});

onBeforeUnmount(() => {
  window.removeEventListener("hashchange", propagateHashChange);
  window.removeEventListener("message", propagateEventChange);
});

// Only here: a style for `body` would stay for every other page
useHead({ bodyAttrs: { class: "bg-transparent" } });
useHeadSafe(getHeadInfo(serverData.value ?? undefined));
definePageMeta({ colorMode: "light" });
</script>

<style scoped>
.font-embed-display {
  font-family:
    "Monaspace Xenon Var VF", "M PLUS 1 Code Var VF", "Monaspace Xenon", "M PLUS 1 Code";
}
</style>
