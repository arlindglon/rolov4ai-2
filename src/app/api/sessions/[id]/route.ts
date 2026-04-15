import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// GET /api/sessions/[id] - Load a specific session
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const { data, error } = await supabase
      .from('sessions')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 });
    }

    const parsedSession = {
      ...data,
      history: JSON.parse(data.history),
      history_entries: JSON.parse(data.history_entries),
      win_rate_stats: JSON.parse(data.win_rate_stats),
    };

    return NextResponse.json({ data: parsedSession });
  } catch (error) {
    console.error('Session load error:', error);
    return NextResponse.json({ error: 'Failed to load session' }, { status: 500 });
  }
}
