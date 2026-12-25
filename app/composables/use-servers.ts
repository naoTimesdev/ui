/** The servers of the user, and what they may do there */
export const useServers = defineStore("servers", () => {
  const auth = useAuth();
  const servers = shallowRef<UserServer[]>([]);
  // Empty means all of them
  const activeId = useLocalStorage("naotimesui.server", "");
  const active = computed(() => servers.value.find(({ id }) => id === activeId.value));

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

  /** The server refuses everything else too, this only hides what would not work */
  function canManage(project: Project) {
    const { user } = auth;

    if (!user || project.status === "ARCHIVED") {
      return false;
    }

    const member = servers.value
      .find(({ id }) => id === project.creator.id)
      ?.owners.find((owner) => owner.user.id === user.id);

    return (
      user.kind !== "USER" ||
      (member !== undefined &&
        (member.privilege !== "PROJECT_MANAGER" || member.extras.includes(project.id)))
    );
  }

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

  return { servers, activeId, active, load, canMark, canRelease };
});
