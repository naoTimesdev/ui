/** The full address of an image of the server */
export const imageUrl = (path: string) =>
  new URL(path, useRuntimeConfig().public.cdnUrl).toString();
