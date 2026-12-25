/** Change many episodes, and save all of it at once. So Discord also gets one message for it */
export function useBulk(
  project: Readonly<Ref<ProjectDetail | undefined>>,
  silent: Readonly<Ref<boolean>>,
  onChange: (episodes: Episode[], updated: string) => void,
) {
  const auth = useAuth();
  const { t } = useI18n();
  const { tell, fail } = useNotice();
  const isActive = ref(false);
  const pending = ref(false);
  /** The numbers of the episodes that are chosen */
  const selected = ref<number[]>([]);
  const drafts = ref<Record<number, Draft>>({});
  const saved = computed(() => project.value?.progress ?? []);
  const shown = (episode: Episode) => withDraft(episode, drafts.value[episode.number]);
  const chosen = computed(() =>
    saved.value.filter(({ number }) => selected.value.includes(number)).map(shown),
  );
  const changes = computed(() =>
    saved.value
      .map((episode) => difference(episode, shown(episode)))
      .filter(({ count }) => count > 0),
  );
  const count = computed(() => changes.value.reduce((sum, item) => sum + item.count, 0));
  const isChanged = (number: number) =>
    changes.value.some(({ change }) => change.number === number);

  function edit(numbers: number[], change: (draft: Draft) => Partial<Draft>) {
    const edited = { ...drafts.value };

    for (const number of numbers) {
      const draft = edited[number] ?? { statuses: {} };

      edited[number] = { ...draft, ...change(draft) };
    }

    drafts.value = edited;
  }

  const mark = (numbers: number[], role: string, finished: boolean) =>
    edit(numbers, ({ statuses }) => ({ statuses: { ...statuses, [role]: finished } }));
  const release = (numbers: number[], finished: boolean) =>
    edit(numbers, () => ({ finished }));
  const delay = (numbers: number[], delayReason: string) =>
    edit(numbers, () => ({ delayReason }));

  function stop() {
    isActive.value = false;
    selected.value = [];
    drafts.value = {};
  }

  type Change = VariablesOf<typeof UpdateProgressMutation>["progress"][number];

  async function send(id: string, progress: Change[]) {
    pending.value = true;

    try {
      const { updateProject } = await auth.request(UpdateProgressMutation, {
        id,
        progress: progress.map((change) => ({ ...change, silent: silent.value })),
      });

      onChange(updateProject.progress, updateProject.updated);

      return updateProject.progress;
    } catch (error) {
      fail(error);

      return undefined;
    } finally {
      pending.value = false;
    }
  }

  /** `releaseUrl` is for everything that gets released. Returns if it was saved */
  async function save(releaseUrl: string) {
    const before = saved.value;
    const id = project.value?.id;

    if (!id || pending.value || count.value === 0) {
      return false;
    }

    const after = await send(
      id,
      changes.value.map(({ change }) =>
        change.finished && releaseUrl ? { ...change, releaseUrl } : change,
      ),
    );

    // The drafts stay if that failed, to try it again
    if (!after) {
      return false;
    }

    const undo = changesBetween(
      after,
      before,
      new Set(Object.keys(drafts.value).map(Number)),
    );

    stop();
    tell(t("common.saved"), () => void send(id, undo));

    return true;
  }

  return {
    isActive,
    pending,
    selected,
    chosen,
    count,
    changes,
    shown,
    isChanged,
    mark,
    release,
    delay,
    stop,
    save,
  };
}

/** Only of these episodes, someone else may have changed the others in the meantime */
function changesBetween(from: Episode[], to: Episode[], numbers: Set<number>) {
  return from.flatMap((episode) => {
    const target = to.find(({ number }) => number === episode.number);
    const found = target && numbers.has(episode.number) && difference(episode, target);

    return found && found.count > 0 ? [found.change] : [];
  });
}
