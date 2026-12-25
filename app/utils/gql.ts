import { print } from "@0no-co/graphql.web";
import { initGraphQLTada, type TadaDocumentNode } from "gql.tada";
import type { introspection } from "../graphql-env";

export const graphql = initGraphQLTada<{
  introspection: introspection;
  disableMasking: true;
  scalars: { UlidGQL: string; DateTimeGQL: string; JSON: unknown; Upload: File };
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
  let response: Response;

  try {
    response = await fetch(new URL("/graphql", origin), {
      method: "POST",
      // The login is in cookies of the API that no script can read
      credentials: "include",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify({ query: print(document as never), variables }),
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
