// Deprecated in favor of /api/crm/clients/[id]/interactions
import { NextResponse } from 'next/server';

// const createSchema = z.object({
//   type: z.enum(['call', 'email', 'meeting', 'note']),
//   summary: z.string().min(1),
//   date: z.string().optional(),
// });

export async function GET() { return NextResponse.json({ error: 'Use /api/crm/clients/[id]/interactions' }, { status: 410 }); }

export async function POST() { return NextResponse.json({ error: 'Use /api/crm/clients/[id]/interactions' }, { status: 410 }); }


