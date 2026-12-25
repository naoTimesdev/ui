/** The translated name of a role, or its own name if it was added by hand */
export function useRoleName() {
  const { t, te } = useI18n();

  return (role: { key: string; name: string }) => {
    const key = `embed.card.roles.${role.key}`;

    return te(key, "id") ? t(key) : role.name;
  };
}
