import tailwindcss from "@tailwindcss/vite";
import type { LocaleObject } from "@nuxtjs/i18n";

const locales: LocaleObject[] = [
  {
    code: "id",
    language: "id-ID",
    name: "Bahasa Indonesia",
    file: "id.json",
    dir: "ltr",
  },
  {
    code: "en",
    language: "en-US",
    name: "English",
    file: "en.json",
    dir: "ltr",
  },
  {
    code: "ja",
    language: "ja-JP",
    name: "日本語",
    file: "ja.json",
    dir: "ltr",
  },
  {
    code: "jv",
    language: "jv-ID",
    name: "Jawa",
    file: "jv.json",
    dir: "ltr",
  },
  {
    code: "su",
    language: "su-ID",
    name: "Sunda",
    file: "su.json",
    dir: "ltr",
  },
  {
    code: "ms",
    language: "ms-MY",
    name: "Bahasa Melayu",
    file: "ms.json",
    dir: "ltr",
  },
  {
    code: "ms-Arab",
    language: "ms-MY-Arab",
    name: "بهاس ملايو",
    file: "ms-Arab.json",
    dir: "rtl",
  },
];
const defaultLocale = "id";

const apiUrl = process.env.API_URL || "https://api.naoti.me";
const domainUrl = process.env.DOMAIN_URL || "https://panel.naoti.me";

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",
  modules: [
    "@nuxtjs/color-mode",
    "@nuxtjs/i18n",
    "reka-ui/nuxt",
    "@nuxt/icon",
    "@vueuse/nuxt",
    "@pinia/nuxt",
  ],
  css: ["~/assets/css/tailwind.css"],
  vite: { plugins: [tailwindcss()] },
  // Only the embed is for people (and crawlers) without a session, which only the browser knows
  routeRules: {
    "/**": { ssr: false },
    "/embed": { ssr: true },
  },
  app: {
    head: {
      title: "naoTimesUI",
      meta: [
        {
          "http-equiv": "x-ua-compatible",
          content: "IE=edge",
        },
        {
          name: "apple-mobile-web-app-title",
          content: "naoTimesUI",
        },
        {
          name: "apple-mobile-web-app-capable",
          content: "yes",
        },
        {
          name: "mobile-web-app-capable",
          content: "yes",
        },
        {
          name: "application-name",
          content: "naoTimesUI",
        },
        {
          name: "msapplication-TileColor",
          content: "#30241f",
        },
        {
          name: "msapplication-TileImage",
          content: "/assets/favicons/ms-icon-144x144.png",
        },
        {
          name: "theme-color",
          content: "#30241f",
        },
      ],
      link: [
        {
          rel: "shortcut icon",
          href: "/favicon.ico",
        },
        {
          rel: "icon",
          type: "image/svg+xml",
          href: "/assets/favicons/favicon.svg",
        },
        {
          rel: "apple-touch-icon",
          sizes: "180x180",
          href: "/assets/favicons/apple-touch-icon.png",
        },
        {
          rel: "icon",
          type: "image/png",
          sizes: "512x512",
          href: "/assets/favicons/android-chrome-512x512.png",
        },
        {
          rel: "icon",
          type: "image/png",
          sizes: "192x192",
          href: "/assets/favicons/android-chrome-192x192.png",
        },
        {
          rel: "icon",
          type: "image/png",
          sizes: "96x96",
          href: "/assets/favicons/android-chrome-96x96.png",
        },
        {
          rel: "icon",
          type: "image/png",
          sizes: "32x32",
          href: "/assets/favicons/favicon-32x32.png",
        },
        {
          rel: "icon",
          type: "image/png",
          sizes: "16x16",
          href: "/assets/favicons/favicon-16x16.png",
        },
        {
          rel: "icon",
          type: "image/png",
          href: "/assets/favicons/android-chrome-192x192.png",
        },
        {
          rel: "manifest",
          href: "/site.webmanifest",
        },
        {
          rel: "mask-icon",
          href: "/assets/favicons/safari-pinned-tab.svg",
          color: "#b24b6b",
        },
      ],
    },
  },
  components: [
    {
      path: "~/components/ui",
      prefix: "UI",
    },
    "~/components",
  ],
  runtimeConfig: {
    public: {
      apiUrl,
      cdnUrl: process.env.CDN_URL || apiUrl,
      domainUrl,
    },
    // The embed asks from here, so these never reach the browser
    apiPrivateUrl: process.env.API_PRIVATE_URL || apiUrl,
    apiPrivateKey: process.env.API_KEY,
  },
  i18n: {
    strategy: "no_prefix",
    baseUrl: domainUrl,
    // Remembers the chosen language
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: "naotimesui.lang",
      fallbackLocale: defaultLocale,
    },
    defaultLocale,
    locales,
  },
  colorMode: {
    preference: "system",
    fallback: "dark",
    classSuffix: "",
    storageKey: "naotimesui.colorMode",
  },
  icon: {
    serverBundle: "local",
    provider: "server",
    mode: "svg",
  },
});
