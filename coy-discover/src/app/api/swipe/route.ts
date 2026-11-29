import { DEMO_USER_ID } from "@/lib/constants";
import { fail, handleError, ok } from "@/lib/api";
import { swipeBodySchema } from "@/lib/validation";
import { recordSwipe } from "@/services/swipe.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return fail("VALIDATION_ERROR", "Request body must be valid JSON.", 400);
    }

    const input = swipeBodySchema.parse(body);
    const result = await recordSwipe(DEMO_USER_ID, input);
    // 201 when a new swipe was stored, 200 when an identical one was replayed.
    return ok(result, { status: result.alreadySwiped ? 200 : 201 });
  } catch (error) {
    return handleError(error);
  }
}
