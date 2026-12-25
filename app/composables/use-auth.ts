import type { TadaDocumentNode } from "gql.tada";

/** The user that is logged in, and requests to the API for them */
export const useAuth = defineStore("auth", () => {
  const { apiUrl } = useRuntimeConfig().public;
  const user = shallowRef<CurrentUser>();

  // Tabs share the login, so the others have to know when it changes
  const tabs = new BroadcastChannel("naotimesui.auth");

  tabs.addEventListener("message", () => reloadNuxtApp());

  function start(session: Session) {
    const isNew = session.user.id !== user.value?.id;

    user.value = session.user;

    if (isNew) {
      tabs.postMessage("login");
    }
  }

  function end() {
    user.value = undefined;
    navigateTo("/");
  }

  async function request<R, V>(
    document: TadaDocumentNode<R, V>,
    ...[variables]: Record<string, never> extends V ? [V?] : [V]
  ): Promise<R> {
    try {
      return await postGraphQL(apiUrl, document, variables ?? ({} as V));
    } catch (error) {
      // The API renews a session by itself, so this one is over
      if (
        user.value &&
        error instanceof ApiError &&
        error.code === ErrorCode.Unauthorized
      ) {
        end();
      }

      throw error;
    }
  }

  /** The user of the saved session, if there is one */
  async function load() {
    if (!user.value) {
      try {
        user.value = (await request(CurrentQuery)).current.user;
      } catch (error) {
        if (error instanceof ApiError && error.offline) {
          throw error;
        }
      }
    }

    return user.value;
  }

  /** The API has ended the session, so this and every other tab has to know */
  function leave() {
    tabs.postMessage("logout");
    end();
  }

  async function logout() {
    // Only the API can remove the session, so this has to work
    await request(LogoutMutation);
    leave();
  }

  return { user, start, request, load, logout, leave };
});
