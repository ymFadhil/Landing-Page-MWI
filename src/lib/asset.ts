/** Prefix a public file with the base path so the site also works from a sub-folder. */
export const asset = (path: string) => (process.env.NEXT_PUBLIC_BASE_PATH ?? "") + path;
