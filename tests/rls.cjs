const verification = require('node:module').createRequire(require('node:path').resolve(__dirname, '../.verification/package.json'));
const { PGlite } = verification('@electric-sql/pglite');
const { readFileSync } = require('node:fs');
const assert = require('node:assert/strict');
(async () => {
  const db = new PGlite();
  try {
    const a = '11111111-1111-4111-8111-111111111111';
    const b = '22222222-2222-4222-8222-222222222222';
    const migration = readFileSync('supabase/migrations/202612070001_reviews.sql','utf8');
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth; grant usage on schema auth to anon, authenticated;
      create table auth.users (id uuid primary key);
      insert into auth.users values ('${a}'),('${b}');
      create function auth.uid() returns uuid language sql stable as
      'select nullif(current_setting(''request.jwt.claim.sub'', true),'''')::uuid';
    `);
    await db.exec(migration);
    const atlasMigration=readFileSync('supabase/migrations/202612090001_atlas_places.sql','utf8');
    await db.exec(atlasMigration);
    const discoveryMigration=readFileSync('supabase/migrations/202612100001_discovery_targets.sql','utf8');
    await db.exec(discoveryMigration);
    const regions=readFileSync('supabase/migrations/202612140001_random_regions.sql','utf8');
    await db.exec(regions);
    await db.exec(regions);
    await db.exec(atlasMigration);
    async function asRole(role, user = '') {
      await db.exec(`reset role; select set_config('request.jwt.claim.sub','${user}',false); set role ${role}`);
    }
    const insert = "insert into public.reviews (target_type,target_id,author_id,rating,body) values ";
    await asRole('anon');
    await assert.rejects(db.query(insert + `('region','제주-제주시','${a}',5,'test')`),{code:'42501'});
    await asRole('authenticated',a);
    const discoveryId=discoveryMigration.match(/'(exp-[a-f0-9]+)'/)[1];
    await db.query(insert + `('place','${discoveryId}','${a}',5,'탐색 후기')`);
    await asRole('anon');
    const summary=await db.query("select n,points from public.discovery_review_stats where id=$1",[discoveryId]);
    assert.deepEqual(summary.rows,[{n:1,points:5}]);
    await asRole('authenticated',a);
    await db.query(insert + `('place','atlas-wolji','${a}',4,'지도 후기')`);
    await assert.rejects(db.query(insert + `('region','제주-제주시','${b}',5,'test')`),{code:'42501'});
    await assert.rejects(db.query(insert + `('region','missing','${a}',5,'test')`),{code:'23503'});
    await assert.rejects(db.query(insert + `('region','제주-제주시','${a}',6,'test')`),{code:'23514'});
    const {rows:[row]} = await db.query(insert + `('region','제주-제주시','${a}',5,'test') returning id`);
    const where = " where id = '" + row.id + "'";
    const report = "insert into public.review_reports (review_id,reporter_id) values ";
    await assert.rejects(db.query(report + `('${row.id}','${a}')`),{code:'42501'});
    await asRole('anon');
    assert.equal((await db.query('select * from public.reviews' + where)).rows.length,1);
    await assert.rejects(db.query('delete from public.reviews' + where),{code:'42501'});
    await asRole('authenticated',b);
    assert.equal((await db.query("update public.reviews set body = 'impostor'" + where)).affectedRows,0);
    assert.equal((await db.query('delete from public.reviews' + where)).affectedRows,0);
    await assert.rejects(db.query(report + `('${row.id}','${a}')`),{code:'42501'});
    await db.query(report + `('${row.id}','${b}')`);
    await assert.rejects(db.query(report + `('${row.id}','${b}')`),{code:'23505'});
    await assert.rejects(db.query('select * from public.review_reports'),{code:'42501'});
    await asRole('authenticated',a);
    await assert.rejects(db.query(`update public.reviews set author_id = '${b}'` + where),{code:'42501'});
    assert.equal((await db.query("update public.reviews set body = 'updated'" + where)).affectedRows,1);
    assert.equal((await db.query('delete from public.reviews' + where)).affectedRows,1);
    await db.exec('reset role');
    assert.equal((await db.query('select * from public.review_reports')).rows.length,0);
    assert.equal((await db.query('select count(*)::int as n from public.review_targets')).rows[0].n,30+228+atlasMigration.match(/\('place','atlas-/g).length+discoveryMigration.match(/'exp-[a-f0-9]+'/g).length);
    console.log('PostgreSQL RLS passed: public read, only owner write/edit/delete, immutable authorship, report permissions and deduplication');
  } finally { await db.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});

