import {PGlite} from '@electric-sql/pglite'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initial} from '../frontend/src/catalog.js'

test('Catalogue and storage isolation with simulated Supabase roles',async t=>{
 const db=new PGlite()
 t.after(()=>db.close())
 const owner='10000000-0000-4000-8000-000000000001'
 await db.exec(`
 create role anon;
 create role authenticated;
 create schema auth;
 create schema storage;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid',true)::uuid$$;
 create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('aal',current_setting('test.aal',true))$$;
 create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text);
 alter table storage.objects enable row level security;
 grant usage on schema auth,storage to anon, authenticated;
 grant select,insert on storage.objects to anon,authenticated;
 `)
 const migration=readFileSync(new URL('../supabase/migrations/20261221192844_flour_catalog.sql',import.meta.url),'utf8').replace(/^\uFEFF/,'')
 await db.exec(migration)
 const upgrade=readFileSync(new URL('../supabase/migrations/20261223091014_admin_mfa_and_daily_snapshots.sql',import.meta.url),'utf8')
 await db.exec(upgrade.split('-- Hosted scheduler')[0])
 await db.exec('select fs_private.snapshot()')
 assert.equal((await db.query('select catalog from fs_private.daily_backups')).rows.length,1)
 const rows=async sql=>(await db.query(sql)).rows
 const visible=()=>rows('select items from fs_catalog')
 const save=(n,data)=>db.query('select fs_save($1,$2::jsonb)',[n,JSON.stringify(data)])
 await db.exec(`insert into auth.users values ('${owner}'); insert into fs_admin values ('${owner}'); set role anon;`)
 assert.deepEqual(await visible(),[{items:initial}])
 await assert.rejects(save(0,[]))
 await assert.rejects(db.exec('select * from fs_admin'))
 await db.exec('set role authenticated')
 assert.equal((await visible()).length,1)
 await assert.rejects(save(0,[]))
 await assert.rejects(db.exec("insert into storage.objects values ('flour-images','x.webp')"))
 await db.exec(`set test.uid='${owner}'; set test.aal='aal1'`)
 assert.equal((await visible()).length,1)
 await assert.rejects(save(0,[]))
 await assert.rejects(db.exec("insert into storage.objects values ('flour-images','x.webp')"))
 await assert.rejects(db.exec('select * from fs_private.daily_backups'))
 await db.exec("set test.aal='aal2'; insert into storage.objects values ('flour-images','x.webp'),('flour-images','y.webp')")
 assert.equal((await visible()).length,2)
 await assert.rejects(save(0,[initial[0],initial[0]]))
 const item={...initial[0],image:'storage:x.webp'}
 await save(0,[item,{...initial[1],image:'storage:y.webp',status:'Hidden'}])
 await assert.rejects(save(0,initial))
 await db.exec('set role anon')
 assert.deepEqual(await visible(),[{items:[item]}])
 assert.deepEqual(await rows('select name from storage.objects'),[{name:'x.webp'}])
 await db.exec('reset role')
 await db.exec(readFileSync(new URL('../supabase/migrations/20261223092448_admin_email_verification.sql',import.meta.url),'utf8'))
 await db.exec(readFileSync(new URL('../supabase/migrations/20261223095104_require_email_session.sql',import.meta.url),'utf8'))
 await db.exec('set role authenticated')
 assert.equal((await visible()).length,1)
 await db.exec('reset role')
 await db.exec(`create or replace function auth.jwt() returns jsonb language sql as $$
 select jsonb_build_object('session_id',current_setting('test.sid'), 'amr',
 jsonb_build_array(jsonb_build_object('method',current_setting('test.method'),'timestamp',floor(extract(epoch from now())))))$$;
 set role authenticated; set test.sid='20000000-0000-4000-8000-000000000001'; set test.method='password'`)
 const [{ticket}]=await rows('select fs_begin_email() ticket')
 const finish=()=>db.query('select fs_finish_email($1)',[ticket])
 await assert.rejects(finish())
 assert.equal((await visible()).length,1)
 await db.exec("set test.method='otp'; set test.sid='20000000-0000-4000-8000-000000000002'")
 await assert.rejects(rows('select fs_begin_email()'))
 assert.equal((await visible()).length,1)
 await db.exec("set test.uid='10000000-0000-4000-8000-000000000002'")
 await assert.rejects(finish())
 await db.exec(`set test.uid='${owner}'`)
 await finish()
 await assert.rejects(finish())
 assert.equal((await visible()).length,2)
 await db.exec("set test.sid='20000000-0000-4000-8000-000000000003'")
 assert.equal((await visible()).length,1)
 await db.exec("reset role; update fs_private.email_checks set expires=now()-interval '1 minute'; set role authenticated; set test.sid='20000000-0000-4000-8000-000000000002'")
 assert.equal((await visible()).length,1)
})
