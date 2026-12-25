/** Fill in the `{name}` parts like the API does, a name that it does not know stays as it is */
export const fillTemplate = (template: string, values: Map<string, string>) =>
  template.replace(/\{\{|\}\}|\{(\w+)\}/g, (part, name?: string) =>
    name === undefined ? part.charAt(0) : (values.get(name) ?? part),
  );
