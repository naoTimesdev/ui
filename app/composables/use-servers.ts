/** From the lowest to the highest */
export const PRIVILEGES: Privilege[] = ["PROJECT_MANAGER", "MANAGER", "ADMIN", "OWNER"];

/** The servers of the user, and what they may do there */
export const useServers = defineStore("servers", () => {
  const auth = useAuth();
  const servers = shallowRef<UserServer[]>([]);
  // Empty means all of them
  const activeId = useLocalStorage("naotimesui.server", "");
  const active = computed(() =>
    servers.value.length === 1
      ? servers.value[0]
      : servers.value.find(({ id }) => id === activeId.value),
  );

  async function load() {
    servers.value = (await auth.request(ServersQuery)).servers.nodes;
  }

  // Someone else can log in without reloading the page
  watch(
    () => auth.user?.id,
    () => {
      servers.value = [];
    },
  );

  const membership = (serverId: string) =>
    servers.value
      .find(({ id }) => id === serverId)
      ?.owners.find((owner) => owner.user.id === auth.user?.id);

  // The API refuses everything else too, these only hide what would not work

  function isAtLeast(serverId: string, minimum: Privilege) {
    const own = membership(serverId)?.privilege;

    return (
      (auth.user !== undefined && auth.user.kind !== "USER") ||
      (own !== undefined && PRIVILEGES.indexOf(own) >= PRIVILEGES.indexOf(minimum))
    );
  }

  /** Also of an archived project, where only the status can be changed */
  const canChangeStatus = (project: Project) =>
    isAtLeast(project.creator.id, "MANAGER") ||
    membership(project.creator.id)?.extras.includes(project.id) === true;

  const canManage = (project: Project) =>
    project.status !== "ARCHIVED" && canChangeStatus(project);

  function hasRole(project: Project, key: string) {
    return (
      project.status !== "ARCHIVED" &&
      project.assignees.some(
        ({ role, user }) => role.key === key && user && user.id === auth.user?.id,
      )
    );
  }

  const canMark = (project: Project, role: string) =>
    canManage(project) || hasRole(project, role);
  const canRelease = (project: Project) => canManage(project) || hasRole(project, "QC");

  return {
    servers,
    activeId,
    active,
    load,
    isAtLeast,
    canChangeStatus,
    canManage,
    canMark,
    canRelease,
  };
});
