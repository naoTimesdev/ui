// Pages for people without a session. Everyone can open the ones with a link from an email
const GUEST = ["/", "/register", "/forgot-password"];
const ANYONE = ["/embed", "/callback/discord", "/reset-password", "/verify-email"];

export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server || ANYONE.includes(to.path)) {
    return;
  }

  const offline = useOffline();
  let user: CurrentUser | undefined;

  try {
    user = await useAuth().load();
  } catch {
    offline.value = true;

    return;
  }

  if (GUEST.includes(to.path)) {
    return user ? navigateTo(safeRedirect(to.query.redirect)) : undefined;
  }

  return user ? undefined : navigateTo({ path: "/", query: { redirect: to.fullPath } });
});
