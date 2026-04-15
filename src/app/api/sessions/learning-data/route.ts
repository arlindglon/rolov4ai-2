import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

/**
 * GET /api/sessions/learning-data
 *
 * Returns ALL verified history entries from ALL sessions.
 * This is called once on app startup to build the global learning model.
 * Sessions ARE the training data — no manual loading needed.
 */
export async function GET() {
  try {
    const { data: sessions, error } = await supabase
      .from('sessions')
      .select('*')
      .order('created_at', { ascending: true }); // Oldest first for chronological EMA

    if (error) {
      console.error('Supabase learning-data error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Combine all verified entries from all sessions
    const allEntries: Array<{
      uniqueId: number;
      result: string;
      patternCode: string;
      triggerNumber: number;
      predictedDozens: number[];
      nextNumber: number | null;
      nextDozen: number | null;
      isCorrect: boolean | null;
      totalNumber: number;
      explanation: string;
      confirmedBy: 'bot' | 'human' | null;
    }> = [];

    for (const session of sessions || []) {
      let historyEntries: unknown[];
      try {
        historyEntries = JSON.parse(session.history_entries);
      } catch {
        continue;
      }

      if (!Array.isArray(historyEntries)) continue;

      for (const entry of historyEntries) {
        const e = entry as Record<string, unknown>;

        const isCorrect = e.isCorrect;
        if (isCorrect !== true && isCorrect !== false) continue;

        const patternCode = String(e.patternCode || '');
        if (!patternCode || patternCode === 'wait') continue;

        allEntries.push({
          uniqueId: Number(e.uniqueId) || 0,
          result: String(e.result || ''),
          patternCode,
          triggerNumber: Number(e.triggerNumber) || 0,
          predictedDozens: Array.isArray(e.predictedDozens)
            ? (e.predictedDozens as number[]).filter((d: number) => d === 1 || d === 2 || d === 3)
            : [],
          nextNumber: e.nextNumber != null ? Number(e.nextNumber) : null,
          nextDozen: e.nextDozen != null ? Number(e.nextDozen) : null,
          isCorrect: Boolean(isCorrect),
          totalNumber: Number(e.totalNumber) || 0,
          explanation: String(e.explanation || ''),
          confirmedBy: (e.confirmedBy === 'bot' || e.confirmedBy === 'human') ? e.confirmedBy as 'bot' | 'human' : null,
        });
      }
    }

    return NextResponse.json({
      entries: allEntries,
      meta: {
        totalSessions: (sessions || []).length,
        totalVerifiedEntries: allEntries.length,
        patternsFound: [...new Set(allEntries.map(e => e.patternCode))].length,
      },
    });
  } catch (error) {
    console.error('Learning data fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch learning data' },
      { status: 500 }
    );
  }
}
