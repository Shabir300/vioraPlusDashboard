// Deprecated in favor of /api/crm/members
import { NextResponse } from 'next/server';
export async function GET() {
  return NextResponse.json({ error: 'Use /api/crm/members' }, { status: 410 });
}


