import { NextRequest, NextResponse } from 'next/server';
import prisma from '@ours/lib/prisma';
import { requireAuthWithOrg } from '@ours/lib/api-helpers';

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuthWithOrg(request);
    if ('error' in auth) return auth.error;
    const { organizationId } = auth;
    const members = await prisma.organizationMembership.findMany({
      where: { organizationId },
      include: { user: { select: { id: true, name: true, email: true, image: true } } },
      orderBy: { role: 'asc' },
    });
    return NextResponse.json(members.map(m => ({ id: m.id, role: m.role, user: m.user })));
  } catch (e) {
    return NextResponse.json({ error: 'Failed to fetch members' }, { status: 500 });
  }
}


