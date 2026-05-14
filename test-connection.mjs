// Connection test — ESM compatible (.mjs)
// Usage: node test-connection.mjs

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('\nMissing env vars. Set SUPABASE_URL and SUPABASE_ANON_KEY (or VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).\n');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

console.log('\n🔌 Testing Supabase connection...\n');
console.log('  URL  :', SUPABASE_URL);
console.log('  Key  : (hidden)\n');

// 1. Test REST API is reachable
try {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/`, {
    headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
  });
  if (res.ok || res.status === 200) {
    console.log('✅ REST API reachable (HTTP', res.status, ')');
  } else {
    console.log('⚠️  REST API responded with HTTP', res.status);
  }
} catch (e) {
  console.log('❌ REST API unreachable:', e.message);
}

// 2. Test Auth service
try {
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    console.log('⚠️  Auth service error:', error.message);
  } else {
    console.log('✅ Auth service connected (session:', data.session ? 'active' : 'none', ')');
  }
} catch (e) {
  console.log('❌ Auth service error:', e.message);
}

// 3. Test DB — check if our tables exist
const tables = ['profiles', 'accounts', 'transactions', 'bills', 'standing_orders', 'cards'];
console.log('\n📋 Checking database tables...\n');

for (const table of tables) {
  try {
    const { error } = await supabase.from(table).select('id').limit(1);
    if (error) {
      if (error.code === '42P01') {
        console.log(`  ❌ ${table.padEnd(20)} — NOT FOUND (table doesn't exist yet)`);
      } else if (error.code === 'PGRST116') {
        console.log(`  ✅ ${table.padEnd(20)} — exists (no rows yet)`);
      } else {
        console.log(`  ⚠️  ${table.padEnd(20)} — ${error.message}`);
      }
    } else {
      console.log(`  ✅ ${table.padEnd(20)} — exists`);
    }
  } catch (e) {
    console.log(`  ❌ ${table.padEnd(20)} — ${e.message}`);
  }
}

console.log('\n─────────────────────────────────────────');
console.log('Done. If tables show ❌, run the SQL schema in Supabase SQL Editor.');
console.log('─────────────────────────────────────────\n');
