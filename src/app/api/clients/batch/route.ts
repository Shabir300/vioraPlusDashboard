// Keeping this route thin or deprecating; CRM batch lives under /api/crm/clients/batch
import { NextResponse } from 'next/server';
export async function POST() {
  return NextResponse.json({ error: 'Use /api/crm/clients/batch' }, { status: 410 });
}


