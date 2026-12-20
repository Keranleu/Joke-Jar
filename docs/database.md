# Shared collection

Run this SQL in the Supabase SQL Editor for a new database. The Express server reads and inserts rows using its secret key. The browser accesses the table through the [server API](../README.md#server-api).

```sql
create table if not exists public.saved_jokes (
  id text primary key,
  category text not null,
  setup text not null,
  punchline text not null,
  saved_at timestamptz not null default now()
);

alter table public.saved_jokes enable row level security;
revoke all on public.saved_jokes from public, anon, authenticated;
grant select, insert on public.saved_jokes to service_role;
```

The primary key includes the provider name and joke number. For example, `official:7` and `jokeapi:7` identify different jokes. Saving the same ID twice violates the primary key constraint. Supabase sets `saved_at` so the server can sort the collection by save time.
