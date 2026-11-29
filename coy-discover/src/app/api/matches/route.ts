import { DEMO_USER_ID } from "@/lib/constants";
import { handleError, ok } from "@/lib/api";
import { getMatches } from "@/services/match.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const matches = await getMatches(DEMO_USER_ID);
    return ok(matches, { meta: { count: matches.length } });
  } catch (error) {
    return handleError(error);
  }
}
