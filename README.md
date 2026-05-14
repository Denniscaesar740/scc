# SC React App

## Supabase setup (fresh, real data)

- **1) Create a Supabase project**
- **2) Run the schema**
  - Open Supabase → **SQL Editor**
  - Run `supabase/schema.sql`
- **3) Configure environment**
  - Copy `.env.example` → `.env.local`
  - Set:
    - `VITE_SUPABASE_URL`
    - `VITE_SUPABASE_ANON_KEY`
- **4) Enable realtime (optional but used by Support Chat)**
  - Supabase → Database → Replication → enable for:
    - `support_messages`
    - `support_tickets`
    - (and any other tables you want realtime on)

## Dev

```bash
npm install
npm run dev
```

## Connection test

```bash
# PowerShell (example)
$env:SUPABASE_URL="https://YOURPROJECT.supabase.co"
$env:SUPABASE_ANON_KEY="YOUR_ANON_KEY"
node test-connection.mjs
```

## Create the Admin user (username login)

The app logs in using a username, but Supabase Auth still uses email/password under the hood.
Username `Admin` maps to email `admin@scprivatebank.co.uk`.

```bash
$env:SUPABASE_URL="https://YOURPROJECT.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY"
node create-admin-user.mjs
```
