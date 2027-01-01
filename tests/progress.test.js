import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

test('migration isolates progress and rejects stale revisions', async (t) => {
  const db = new PGlite()
  t.after(() => db.close())
  const alice = '11111111-1111-4111-8111-111111111111'
  const bob = '22222222-2222-4222-8222-222222222222'
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    grant usage on schema auth to authenticated;
    create function auth.uid() returns uuid language sql stable as
      $$ select current_setting('app.uid')::uuid $$;
    create table auth.users (id uuid primary key);
    insert into auth.users values ('${alice}'), ('${bob}');
  `)
  await db.exec(
    await readFile(
      'supabase/migrations/20270101000100_potatest_progress.sql',
      'utf8',
    ),
  )
  await db.exec('set role anon')
  await assert.rejects(
    db.query('select * from potatest_progress'),
    /permission denied/,
  )
  await db.exec(`set role authenticated; set app.uid = '${alice}'`)
  const insert = (id) =>
    db.query(
      'insert into potatest_progress(user_id,progress) values ($1,$2) returning revision',
      [id, { history: [], session: null }],
    )
  const rev = (await insert(alice)).rows[0].revision
  const update = () =>
    db.query(
      'update potatest_progress set revision=gen_random_uuid() where revision=$1 returning revision',
      [rev],
    )
  assert.equal((await update()).rows.length, 1)
  assert.equal((await update()).rows.length, 0)
  await assert.rejects(insert(bob), /row-level security/)
  await db.exec(`set app.uid = '${bob}'`)
  assert.equal(
    (await db.query('select * from potatest_progress')).rows.length,
    0,
  )
  assert.equal(
    (
      await db.query(
        'update potatest_progress set revision=gen_random_uuid() returning revision',
      )
    ).rows.length,
    0,
  )
  await insert(bob)
})
