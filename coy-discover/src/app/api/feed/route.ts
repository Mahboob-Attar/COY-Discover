import { DEMO_USER_ID } from "@/lib/constants";
import { handleError, ok } from "@/lib/api";
import { feedQuerySchema } from "@/lib/validation";
import { getFeed } from "@/services/feed.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const params = Object.fromEntries(new URL(request.url).searchParams);
    const query = feedQuerySchema.parse(params);
    const { profiles, nextCursor } = await getFeed(DEMO_USER_ID, query);
    return ok(profiles, { meta: { nextCursor } });
  } catch (error) {
    return handleError(error);
  }
}
