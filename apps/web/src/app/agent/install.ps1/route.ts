import type { NextRequest } from "next/server";
import { agentHomeName, installSigning, installPs1 } from "../../../server/agent-install";
import { webUrl } from "../../../server/runtime";

export const dynamic = "force-dynamic";

/** Public: the one-line Agent install the Machines page shows (ADR 0006). It holds no secret: the team's public key is not one (ADR 0014). */
export async function GET(request: NextRequest) {
  const web = webUrl(request.nextUrl.origin);
  const script = installPs1({ webUrl: web, homeName: agentHomeName(), signing: await installSigning(web) });
  return new Response(script, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
}
