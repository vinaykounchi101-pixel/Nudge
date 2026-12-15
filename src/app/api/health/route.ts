import { APP_NAME } from "@/lib/constants";
import { checkDatabaseHealth } from "@/lib/db";
import { handleRoute, okResponse } from "@/server/api/response";

export const dynamic = "force-dynamic";

export async function GET() {
  return handleRoute(async () => {
    const database = await checkDatabaseHealth();

    return okResponse({
      status: "ok",
      app: APP_NAME,
      timestamp: new Date().toISOString(),
      database,
    });
  });
}
