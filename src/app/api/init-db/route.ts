import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

/**
 * GET /api/init-db
 *
 * Auto-creates the 'sessions' table in Supabase if it doesn't exist.
 * Call this ONCE after deploying to set up the database.
 */
export async function GET() {
  try {
    // Step 1: Check if table exists
    const { error: checkError } = await supabase
      .from('sessions')
      .select('id')
      .limit(1);

    if (!checkError) {
      return NextResponse.json({
        success: true,
        message: '✅ টেবিল আগে থেকেই আছে — কিছু করার দরকার নেই!',
      });
    }

    // Step 2: Table doesn't exist — create it using Supabase SQL
    // We use the service_role key which has admin access
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
        session_name TEXT NOT NULL,
        history TEXT DEFAULT '[]',
        history_entries TEXT DEFAULT '[]',
        bankroll REAL DEFAULT 1000,
        starting_bankroll REAL DEFAULT 1000,
        unique_id_counter INTEGER DEFAULT 1,
        win_rate_stats TEXT DEFAULT '{}',
        total_spins INTEGER DEFAULT 0,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      -- Enable RLS but allow service_role full access
      ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;

      -- Allow anyone to read (anon access for the app)
      CREATE POLICY "Allow public read" ON sessions
        FOR SELECT USING (true);

      -- Allow authenticated insert/update/delete
      CREATE POLICY "Allow public insert" ON sessions
        FOR INSERT WITH CHECK (true);

      CREATE POLICY "Allow public update" ON sessions
        FOR UPDATE USING (true);

      CREATE POLICY "Allow public delete" ON sessions
        FOR DELETE USING (true);

      -- Auto-update updated_at
      CREATE OR REPLACE FUNCTION update_updated_at()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = NOW();
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;

      DROP TRIGGER IF EXISTS sessions_updated_at ON sessions;
      CREATE TRIGGER sessions_updated_at
        BEFORE UPDATE ON sessions
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at();
    `;

    // Execute SQL via Supabase Management REST API
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    const sqlResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({ query: createTableSQL }),
    });

    if (sqlResponse.ok) {
      return NextResponse.json({
        success: true,
        message: '✅ টেবিল তৈরি হয়েছে!',
      });
    }

    // If rpc doesn't work, try direct SQL endpoint
    const sqlResponse2 = await fetch(`${supabaseUrl}/rest/v1/sql`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': serviceKey,
        'Authorization': `Bearer ${serviceKey}`,
      },
      body: JSON.stringify({ query: createTableSQL }),
    });

    if (sqlResponse2.ok) {
      return NextResponse.json({
        success: true,
        message: '✅ টেবিল তৈরি হয়েছে!',
      });
    }

    // If API creation fails, return SQL for manual execution
    return NextResponse.json({
      success: false,
      needsManualSetup: true,
      message: '⚠️ অটো তৈরি ব্যর্থ হয়েছে — নিচের SQL টি Supabase Dashboard → SQL Editor এ রান করুন',
      sql: createTableSQL.trim(),
      setupUrl: 'https://supabase.com/dashboard/project/pabcxefevypgvpomjlor/sql',
    });

  } catch (error) {
    console.error('Init DB error:', error);
    return NextResponse.json({
      success: false,
      needsManualSetup: true,
      message: '❌ টেবিল তৈরি ব্যর্থ — SQL Editor ব্যবহার করুন',
    }, { status: 500 });
  }
}
