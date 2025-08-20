import { NextRequest } from "next/server";
import prisma from "@ours/lib/prisma";
import { jsonError, jsonOk, requireAuthWithOrg } from "@ours/lib/api-helpers";
import { emitPipelineEvent } from "@ours/lib/realtime";

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ pipelineId: string; cardId: string }> }) {
  const { cardId } = await params;
  const auth = await requireAuthWithOrg(req);
  if ("error" in auth) return auth.error;
  const { organizationId } = auth;
  await prisma.pipelineCard.delete({ where: { id: cardId } });
  emitPipelineEvent({ type: "card:delete", organizationId, payload: { id: cardId } });
  return jsonOk({ ok: true });
}


