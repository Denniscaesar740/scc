// Diagnose: test profile query timing with both service role and anon key
import { createClient } from '@supabase/supabase-js';

const URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!URL || !KEY) { console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY'); process.exit(1); }

const admin = createClient(URL, KEY, { auth: { persistSession: false } });

// 1. Service role query (bypasses RLS entirely)
console.log('\n=== 1. Profiles query with SERVICE ROLE (bypasses RLS) ===');
const t1 = Date.now();
const { data: profiles, error: profErr } = await admin
  .from('profiles')
  .select('id, first_name, last_name, is_admin')
  .limit(5);
console.log(`  Time: ${Date.now() - t1}ms`);
console.log('  Data:', JSON.stringify(profiles, null, 2));
console.log('  Error:', profErr);

// 2. Sign in as admin with anon key
console.log('\n=== 2. Sign-in as admin (anon key) ===');
const anon = createClient(URL, 'sb_publishable_ZeJCP_IDZ76EdNGLR6mj-w_wHVj_qim', { auth: { persistSession: false } });
const { data: authData, error: authErr } = await anon.auth.signInWithPassword({
  email: 'admin@scprivatebank.co.uk',
  password: 'Admin1',
});
if (authErr) {
  console.log('  Auth FAILED:', authErr.message);
  process.exit(1);
}
console.log('  Auth OK. user_id:', authData.user.id);
console.log('  app_metadata:', JSON.stringify(authData.user.app_metadata));

// 3. Profile query with anon key (goes through RLS)
console.log('\n=== 3. Profile query with ANON KEY (through RLS) ===');
const t2 = Date.now();
const { data: prof, error: profErr2 } = await anon
  .from('profiles')
  .select('id, first_name, is_admin')
  .eq('id', authData.user.id)
  .single();
const elapsed = Date.now() - t2;
console.log(`  Time: ${elapsed}ms`);
console.log('  Data:', JSON.stringify(prof));
console.log('  Error:', profErr2);

if (elapsed > 5000) {
  console.log('\n  ⚠️  STILL SLOW — old recursive RLS policies are likely still active.');
  console.log('  The SQL was probably not applied. Please re-run it in Supabase SQL Editor.');
} else {
  console.log('\n  ✅  Query is fast! RLS policies are working correctly.');
}

await anon.auth.signOut();
console.log('\nDone.\n');
