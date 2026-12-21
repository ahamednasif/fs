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
 create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text);
 alter table storage.objects enable row level security;
 grant usage on schema auth,storage to anon, authenticated;
 grant select,insert on storage.objects to anon,authenticated;
 `)
 const migration=readFileSync(new URL('../supabase/migrations/20261221192844_flour_catalog.sql',import.meta.url),'utf8').replace(/^\uFEFF/,'')
 await db.exec(migration)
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
 await db.exec(`set test.uid='${owner}'; insert into storage.objects values ('flour-images','x.webp'),('flour-images','y.webp')`)
 assert.equal((await visible()).length,2)
 await assert.rejects(save(0,[initial[0],initial[0]]))
 const item={...initial[0],image:'storage:x.webp'}
 await save(0,[item,{...initial[1],image:'storage:y.webp',status:'Hidden'}])
 await assert.rejects(save(0,initial))
 await db.exec('set role anon')
 assert.deepEqual(await visible(),[{items:[item]}])
 assert.deepEqual(await rows('select name from storage.objects'),[{name:'x.webp'}])
})
