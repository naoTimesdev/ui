import { print } from "@0no-co/graphql.web";
import { initGraphQLTada, type TadaDocumentNode } from "gql.tada";
import type { introspection } from "../graphql-env";

export const graphql = initGraphQLTada<{
  introspection: introspection;
  disableMasking: true;
  scalars: {
    UlidGQL: string;
    DateTimeGQL: string;
    APIKeyGQL: string;
    JSON: unknown;
    Upload: File;
  };
}>();

/** The codes of the server that the UI treats in a special way */
export const ErrorCode = {
  Unauthorized: 101,
  DiscordLoginNeeded: 1027,
} as const;

/** An error from the API, or a server that could not be reached if there is no code */
export class ApiError extends Error {
  code?: number;
  offline: boolean;

  constructor(message: string, options: { code?: number; offline?: boolean } = {}) {
    super(message);
    this.code = options.code;
    this.offline = options.offline ?? false;
  }
}

/** Files cannot be in JSON, they are sent next to it and `map` tells where each one belongs */
function toBody(query: string, variables: unknown): FormData | string {
  const files: [path: string, file: File][] = [];

  (function find(value: unknown, path: string) {
    if (value instanceof File) {
      files.push([path, value]);
    } else if (value && typeof value === "object") {
      Object.entries(value).forEach(([key, item]) => find(item, `${path}.${key}`));
    }
  })(variables, "variables");

  const operations = JSON.stringify({ query, variables }, (_, value) =>
    value instanceof File ? null : value,
  );

  if (files.length === 0) {
    return operations;
  }

  const form = new FormData();

  form.set("operations", operations);
  form.set(
    "map",
    JSON.stringify(Object.fromEntries(files.map(([path], i) => [i, [path]]))),
  );
  files.forEach(([, file], i) => form.set(String(i), file));

  return form;
}

interface GraphQLResponse<R> {
  data?: R | null;
  errors?: { message: string; extensions?: { code?: number } }[];
}

/** Send one GraphQL request, any error in the answer is thrown */
export async function postGraphQL<R, V>(
  origin: string,
  document: TadaDocumentNode<R, V>,
  variables: V,
  headers: Record<string, string> = {},
): Promise<R> {
  const body = toBody(print(document as never), variables);
  let response: Response;

  try {
    response = await fetch(new URL("/graphql", origin), {
      method: "POST",
      // The login is in cookies of the API that no script can read
      credentials: "include",
      // The browser sets the one for a form, with where each part ends
      headers: {
        ...(typeof body === "string" && { "Content-Type": "application/json" }),
        ...headers,
      },
      body,
    });
  } catch {
    throw new ApiError("The server cannot be reached", { offline: true });
  }

  const json = (await response.json().catch(() => ({}))) as GraphQLResponse<R>;
  const error = json.errors?.[0];

  if (error) {
    throw new ApiError(error.message, { code: error.extensions?.code });
  }

  if (!response.ok || !json.data) {
    // A proxy answers with something else while the server is down
    throw new ApiError(`Unexpected answer (${response.status})`, { offline: true });
  }

  return json.data;
}
