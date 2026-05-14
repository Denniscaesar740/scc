// Usage (PowerShell):
//   $env:SUPABASE_URL="https://YOURPROJECT.supabase.co"
//   $env:SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY"
//   node create-admin-user.mjs
//
// This script creates an "Admin" user in Supabase Auth and ensures a matching
// row exists in public.profiles with is_admin = true. No email verification.

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

function decodeJwtPayload(token) {
  try {
    const parts = String(token || '').split('.');
    if (parts.length < 2) return null;
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = payload + '='.repeat((4 - (payload.length % 4)) % 4);
    return JSON.parse(Buffer.from(padded, 'base64').toString('utf8'));
  } catch {
    return null;
  }
}

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error(
    '\nMissing env vars. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.\n'
  );
  process.exitCode = 1;
  // Give Node a tick to shutdown cleanly on Windows.
  await new Promise((r) => setTimeout(r, 25));
  process.exit();
}

const username = 'Admin';
const password = 'Admin1';
const email = `${username.toLowerCase()}@scprivatebank.co.uk`;

if (SERVICE_ROLE_KEY.trim() === 'YOUR_SERVICE_ROLE_KEY') {
  console.error('\nSUPABASE_SERVICE_ROLE_KEY is still the placeholder value.\n');
  process.exitCode = 1;
  await new Promise((r) => setTimeout(r, 25));
  process.exit();
}

const jwt = decodeJwtPayload(SERVICE_ROLE_KEY);
if (jwt?.role && jwt.role !== 'service_role') {
  console.error(
    `\nThe provided key looks like a JWT with role "${jwt.role}".\n` +
    'This script requires the **service_role** key (NOT the publishable/anon key).\n'
  );
  process.exitCode = 1;
  await new Promise((r) => setTimeout(r, 25));
  process.exit();
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

console.log('\nCreating admin user (no email verification)...\n');
console.log('  username:', username);
console.log('  email   :', email);

// 1) Create auth user (or fetch if already exists)
let userId;
{
  const { data: existing, error: listErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (listErr) {
    console.error('\nFailed to list users:', listErr.message);
    if ((listErr.message || '').toLowerCase().includes('invalid api key')) {
      console.error('Tip: Set SUPABASE_SERVICE_ROLE_KEY to your project’s service role key (Dashboard → Settings → API).');
    }
    process.exitCode = 1;
    await new Promise((r) => setTimeout(r, 25));
    process.exit();
  }

  const match = (existing?.users || []).find((u) => (u.email || '').toLowerCase() === email.toLowerCase());
  if (match) {
    userId = match.id;
    console.log('\nAuth user already exists. Using id:', userId);
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      // app_metadata can only be set by the service role — users cannot fake it.
      // The new jwt_is_admin() RLS function reads from app_metadata.
      app_metadata: { is_admin: true },
      user_metadata: { first_name: 'Admin', last_name: 'User' },
    });
    if (error) {
      console.error('\nFailed to create auth user:', error.message);
      process.exitCode = 1;
      await new Promise((r) => setTimeout(r, 25));
      process.exit();
    }
    userId = data.user.id;
    console.log('\nAuth user created. id:', userId);
  }
}

// 2) Ensure profile exists + is admin
{
  const { error } = await admin.from('profiles').upsert(
    {
      id: userId,
      first_name: 'Admin',
      last_name: 'User',
      is_admin: true,
    },
    { onConflict: 'id' }
  );

  if (error) {
    console.error('\nFailed to upsert profile:', error.message);
    process.exitCode = 1;
    await new Promise((r) => setTimeout(r, 25));
    process.exit();
  }
  console.log('Profile upserted: public.profiles.id =', userId);
}

// 3) Ensure app_metadata.is_admin = true on the auth user
//    app_metadata is only writable by the service role — the new jwt_is_admin()
//    RLS function reads from here (no recursive DB sub-query).
{
  const { error } = await admin.auth.admin.updateUserById(userId, {
    app_metadata: { is_admin: true },
  });
  if (error) {
    console.error('\nFailed to set app_metadata:', error.message);
    process.exitCode = 1;
    await new Promise((r) => setTimeout(r, 25));
    process.exit();
  }
  console.log('app_metadata.is_admin = true set on auth user.');
}

console.log('\nDone.\nLogin in the app with:');
console.log('  Username:', username);
console.log('  Password:', password);
console.log('');

