/** The full address of an image of the server */
export const imageUrl = (path: string) =>
  new URL(path, useRuntimeConfig().public.cdnUrl).toString();

/** Shown in place of an avatar */
export const initials = (name: string) =>
  [...name].slice(0, 2).join("").toLocaleUpperCase();
