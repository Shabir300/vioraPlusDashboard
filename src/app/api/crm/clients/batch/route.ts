import { NextRequest, NextResponse } from 'next/server';
import prisma from '@ours/lib/prisma';
import { requireAuthWithOrg } from '@ours/lib/api-helpers';

export async function POST(request: NextRequest) {
  try {
    const auth = await requireAuthWithOrg(request);
    if ('error' in auth) return auth.error;
    const { organizationId } = auth;

    const body = await request.json();
    const { action, ids, stage, assignedToMembershipId } = body as { action: string; ids: string[]; stage?: 'Lead'|'Contacted'|'Negotiation'|'Closed'; assignedToMembershipId?: string|null };
    if (!Array.isArray(ids) || ids.length === 0) return NextResponse.json({ error: 'ids required' }, { status: 400 });

    const valid = await prisma.client.findMany({ where: { id: { in: ids }, organizationId }, select: { id: true } });
    const idSet = new Set(valid.map(v => v.id));
    const filtered = ids.filter(id => idSet.has(id));
    if (filtered.length === 0) return NextResponse.json({ updated: 0 });

    switch (action) {
      case 'delete': {
        const res = await prisma.client.deleteMany({ where: { id: { in: filtered }, organizationId } });
        return NextResponse.json({ deleted: res.count });
      }
      case 'updateStage': {
        if (!stage) return NextResponse.json({ error: 'stage required' }, { status: 400 });
        const res = await prisma.client.updateMany({ where: { id: { in: filtered }, organizationId }, data: { stage } });
        return NextResponse.json({ updated: res.count });
      }
      case 'assign': {
        const res = await prisma.client.updateMany({ where: { id: { in: filtered }, organizationId }, data: { assignedToMembershipId: assignedToMembershipId ?? null } });
        return NextResponse.json({ updated: res.count });
      }
      default:
        return NextResponse.json({ error: 'unknown action' }, { status: 400 });
    }
  } catch (error) {
    return NextResponse.json({ error: 'batch failed' }, { status: 500 });
  }
}


