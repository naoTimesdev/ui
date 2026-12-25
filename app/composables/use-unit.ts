/** What a part of this kind of project is called, because games do not have episodes */
export function useUnit(project: () => Pick<Project, "kind">) {
  const { t } = useI18n();
  const unit = computed(() => t(`project.units.${project().kind}`));

  return { unit, unitInText: computed(() => unit.value.toLowerCase()) };
}
