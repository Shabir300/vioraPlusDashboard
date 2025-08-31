import { NextRequest, NextResponse } from 'next/server';
import prisma from '@ours/lib/prisma';
import { z } from 'zod';
import { requireAuthWithOrg } from '@ours/lib/api-helpers';

const createSchema = z.object({
  type: z.enum(['call', 'email', 'meeting', 'note']),
  summary: z.string().min(1),
  date: z.string().optional(),
});

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthWithOrg(request);
    if ('error' in auth) return auth.error;
    const { organizationId } = auth;
    const { id } = await params;
    const client = await prisma.client.findFirst({ where: { id, organizationId }, select: { id: true } });
    if (!client) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const interactions = await prisma.interaction.findMany({ where: { clientId: id }, orderBy: { date: 'desc' } });
    return NextResponse.json(interactions);
  } catch (e) {
    return NextResponse.json({ error: 'Failed to fetch interactions' }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const auth = await requireAuthWithOrg(request);
    if ('error' in auth) return auth.error;
    const { organizationId } = auth;
    const { id } = await params;
    const body = await request.json();
    const parsed = createSchema.parse(body);
    const client = await prisma.client.findFirst({ where: { id, organizationId }, select: { id: true } });
    if (!client) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const created = await prisma.interaction.create({ data: { clientId: id, type: parsed.type, summary: parsed.summary, date: parsed.date ? new Date(parsed.date) : undefined } });
    return NextResponse.json(created, { status: 201 });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json({ error: 'Validation failed', details: e.issues }, { status: 400 });
    return NextResponse.json({ error: 'Failed to create interaction' }, { status: 500 });
  }
}


