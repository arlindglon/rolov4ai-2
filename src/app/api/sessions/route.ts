import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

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

    let result;
    if (sessionId) {
      result = await supabase
        .from('sessions')
        .update(payload)
        .eq('id', sessionId)
        .select()
        .single();
    } else {
      result = await supabase
        .from('sessions')
        .insert(payload)
        .select()
        .single();
    }

    if (result.error) {
      console.error('Supabase error:', result.error);
      return NextResponse.json({ error: result.error.message }, { status: 500 });
    }

    return NextResponse.json({ data: result.data });
  } catch (error) {
    console.error('Session save error:', error);
    return NextResponse.json({ error: 'Failed to save session' }, { status: 500 });
  }
}

// GET /api/sessions - List all sessions
export async function GET() {
  try {
    const { data, error } = await supabase
      .from('sessions')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase fetch error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const parsedSessions = (data || []).map(s => ({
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

    const { error } = await supabase
      .from('sessions')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Supabase delete error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Session delete error:', error);
    return NextResponse.json({ error: 'Failed to delete session' }, { status: 500 });
  }
}
