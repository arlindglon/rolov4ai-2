import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/sessions/[id] - Load a specific session
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const session = await db.session.findUnique({
      where: { id },
    });

    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const parsedSession = {
      ...session,
      history: JSON.parse(session.history),
      history_entries: JSON.parse(session.history_entries),
      win_rate_stats: JSON.parse(session.win_rate_stats),
    };

    return NextResponse.json({ data: parsedSession });
  } catch (error) {
    console.error('Session load error:', error);
    return NextResponse.json({ error: 'Failed to load session' }, { status: 500 });
  }
}
