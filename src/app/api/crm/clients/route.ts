import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@ours/lib/prisma';
import { requireAuthWithOrg } from '@ours/lib/api-helpers';

const createClientSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  company: z.string().optional(),
  valueUsd: z.number().int().min(0).default(0),
});

const updateClientSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  company: z.string().optional(),
  valueUsd: z.number().int().min(0).optional(),
  stage: z.enum(['Lead','Contacted','Negotiation','Closed']).optional(),
  assignedToMembershipId: z.string().nullable().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const { organizationId } = await requireOrg(request);
    const q = searchParams.get('q')?.trim();
    const stage = searchParams.get('stage') as 'Lead'|'Contacted'|'Negotiation'|'Closed'|null;
    const sortBy = (searchParams.get('sortBy') || 'createdAt') as 'createdAt'|'name'|'valueUsd';
    const sortOrder = (searchParams.get('sortOrder') || 'desc') as 'asc'|'desc';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const pageSize = parseInt(searchParams.get('pageSize') || '10', 10);

    const where: any = { organizationId };
    if (q) where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { email: { contains: q, mode: 'insensitive' } },
      { company: { contains: q, mode: 'insensitive' } },
    ];
    if (stage) where.stage = stage;

    const [data, total] = await Promise.all([
      prisma.client.findMany({ where, orderBy: { [sortBy]: sortOrder }, skip: (page-1)*pageSize, take: pageSize }),
      prisma.client.count({ where }),
    ]);
    return NextResponse.json({ data, total, page, pageSize });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch clients' }, { status: 500 });
  }
}

function requireOrg(req: NextRequest) {
  return requireAuthWithOrg(req).then(r => {
    if ('error' in r) throw new Error('unauthorized');
    return r;
  });
}

export async function POST(request: NextRequest) {
  try {
    const { organizationId } = await requireOrg(request);
    const body = await request.json();
    const parsed = createClientSchema.parse(body);

    const dup = await prisma.client.findFirst({ where: { organizationId, email: parsed.email }, select: { id: true } });
    if (dup) return NextResponse.json({ error: 'Email already exists' }, { status: 409 });

    const created = await prisma.client.create({ data: { ...parsed, organizationId } });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Validation failed', details: error.issues }, { status: 400 });
    return NextResponse.json({ error: 'Failed to create client' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { organizationId } = await requireOrg(request);
    const body = await request.json();
    const { id, ...rest } = body as any;
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
    const parsed = updateClientSchema.parse(rest);
    const exists = await prisma.client.findFirst({ where: { id, organizationId }, select: { id: true } });
    if (!exists) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const updated = await prisma.client.update({ where: { id }, data: parsed });
    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) return NextResponse.json({ error: 'Validation failed', details: error.issues }, { status: 400 });
    return NextResponse.json({ error: 'Failed to update client' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { organizationId } = await requireOrg(request);
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
    const exists = await prisma.client.findFirst({ where: { id, organizationId }, select: { id: true } });
    if (!exists) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    await prisma.client.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete client' }, { status: 500 });
  }
}


