import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/sessions - Save a new session or update existing
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const sessionName = body.session_name || body.sessionName;
    const history = body.history;
    const historyEntries = body.history_entries || body.historyEntries;
    const bankroll = body.bankroll;
    const startingBankroll = body.starting_bankroll || body.startingBankroll;
    const uniqueIdCounter = body.unique_id_counter || body.uniqueIdCounter;
    const winRateStats = body.win_rate_stats || body.winRateStats;
    const totalSpins = body.total_spins || body.totalSpins;

    if (!sessionName || !Array.isArray(history)) {
      return NextResponse.json({ error: 'Invalid data' }, { status: 400 });
    }

    const sessionId = body.id || null;
    const payload = {
      session_name: sessionName,
      history: JSON.stringify(history),
      history_entries: JSON.stringify(historyEntries || []),
      bankroll: bankroll || 1000,
      starting_bankroll: startingBankroll || 1000,
      unique_id_counter: uniqueIdCounter || 1,
      win_rate_stats: JSON.stringify(winRateStats || {}),
      total_spins: totalSpins || history.length,
    };

    let data;
    if (sessionId) {
      data = await db.session.update({
        where: { id: sessionId },
        data: payload,
      });
    } else {
      data = await db.session.create({
        data: payload,
      });
    }

    return NextResponse.json({ data });
  } catch (error) {
    console.error('Session save error:', error);
    return NextResponse.json({ error: 'Failed to save session' }, { status: 500 });
  }
}

// GET /api/sessions - List all sessions
export async function GET() {
  try {
    const sessions = await db.session.findMany({
      orderBy: { created_at: 'desc' },
    });

    const parsedSessions = sessions.map(s => ({
      ...s,
      history: JSON.parse(s.history),
      history_entries: JSON.parse(s.history_entries),
      win_rate_stats: JSON.parse(s.win_rate_stats),
    }));

    return NextResponse.json({ data: parsedSessions });
  } catch (error) {
    console.error('Session fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch sessions' }, { status: 500 });
  }
}

// DELETE /api/sessions?id=xxx - Delete a session
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Session ID required' }, { status: 400 });
    }

    await db.session.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Session delete error:', error);
    return NextResponse.json({ error: 'Failed to delete session' }, { status: 500 });
  }
}
