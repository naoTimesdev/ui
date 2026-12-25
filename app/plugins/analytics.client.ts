export default defineNuxtPlugin(() => {
  // Waits until the pages for resets and logins have taken their secrets out of the address
  onNuxtReady(() => {
    const script = document.createElement("script");
    script.src = "https://tr.n4o.xyz/js/37a79777T080eR4f52A99e2Ica9619a85a5d.js";
    script.dataset.domain = new URL(useRuntimeConfig().public.domainUrl).hostname;
    script.dataset.api = "https://tr.n4o.xyz/magic/18c5dcddMc036A4d1dGb785Iaa2e310238c9";
    document.head.append(script);
  });
});
