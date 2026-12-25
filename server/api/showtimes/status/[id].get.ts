import { postGraphQL } from "../../../../app/utils/gql";
import { EmbedServerQuery, StatusQuery } from "../../../../app/utils/queries";
import { toStatus } from "../../../utils/status";

/** What every group works on, for their own websites. The legacy UI had this too, in the same form. */
export default defineEventHandler(async (event) => {
  setResponseHeaders(event, {
    "Access-Control-Allow-Origin": "*",
    "Cache-Control": "public, max-age=60",
  });

  const id = getRouterParam(event, "id") ?? "";
  const { apiPrivateKey, apiPrivateUrl } = useRuntimeConfig(event);
  const headers = { Authorization: `Token ${apiPrivateKey}` };
  const found = await postGraphQL(
    apiPrivateUrl,
    EmbedServerQuery,
    // Discord and naoTimes both have IDs, only the ones of Discord are a number
    /^\d+$/.test(id) ? { integration: { id, kind: "DISCORD_GUILD" } } : { ids: [id] },
    headers,
  ).catch(() => undefined);
  const server = found?.servers.nodes[0];

  if (!server) {
    setResponseStatus(event, 404);

    return { message: "Cannot find that server", status_code: 404 };
  }

  const { projects } = await postGraphQL(
    apiPrivateUrl,
    StatusQuery,
    { id: server.id },
    headers,
  );

  return toStatus(projects.nodes);
});
