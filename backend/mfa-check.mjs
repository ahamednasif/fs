import {createClient} from '../frontend/node_modules/@supabase/supabase-js/dist/index.mjs'
import {chromium} from 'playwright-core'
import {randomUUID} from 'node:crypto'
import {preview} from '../frontend/node_modules/vite/dist/node/index.js'
import {fileURLToPath} from 'node:url'

import assert from 'node:assert/strict'
const api=key=>createClient(process.env.VITE_SUPABASE_URL,key,{auth:{persistSession:false,autoRefreshToken:false}})
const service=api(process.env.FS_ADMIN_KEY)
delete process.env.FS_ADMIN_KEY
const client=api(process.env.VITE_SUPABASE_PUBLISHABLE_KEY)
function ok({data,error}){if(error)throw Error(error.message);return data}
const email='qa-'+randomUUID()+'@example.com', password=randomUUID()
const user=ok(await service.auth.admin.createUser({email,password,email_confirm:true})).user
let server,browser
try{
 ok(await service.from('fs_admin').insert({id:user.id}))
 ok(await client.auth.signInWithPassword({email,password}))
 assert.equal(ok(await client.from('fs_catalog').select('revision').eq('audience','admin').maybeSingle()),null)
 assert.ok((await client.rpc('fs_save',{entries:[],expected:-1})).error)
 console.log('Password-only access blocked')
 const live=process.argv.includes('--live')
 if(!live)server=await preview({root:fileURLToPath(new URL('../frontend/',import.meta.url)),preview:{host:'127.0.0.1',port:43992,strictPort:true}})
 browser=await chromium.launch({executablePath:process.env.TEST_BROWSER||'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe',headless:true})
 const page=await browser.newPage({viewport:{width:375,height:812}})
 page.setDefaultTimeout(14000)
 const url=live?'https://flourshower.vercel.app/admin':'http://127.0.0.1:43992/admin'
 const btn=name=>page.getByRole('button',{name,exact:true}).click()
 const login=async()=>{
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await btn('Sign in')
  await page.getByLabel('Email code').waitFor()
  assert.equal(await page.getByText('Studio dashboard').count(),0)
 }
 const verify=async code=>{
  await page.getByLabel('Email code').fill(code)
  await btn('Verify code')
 }
 // Replace just the outbound mail request. All password, verification,
 // session and catalogue requests go to the linked Supabase project.
 let token
 await page.route('**/auth/v1/otp*',async route=>{
  assert.equal(route.request().postDataJSON().email,email)
  token=ok(await service.auth.admin.generateLink({type:'magiclink',email})).properties.email_otp
  await route.fulfill({json:{}})
 })
 await page.goto(url)
 await login()
 await verify(token==='00000000'?'11111111':'00000000')
 await page.getByText(/Invalid or expired/).waitFor()
 await verify(token)
 await page.getByText('Studio dashboard').waitFor()
 await btn('Achievements')
 await btn('Sign out')
 await page.getByRole('button',{name:'Sign in',exact:true}).waitFor()
 console.log('Wrong code rejected, valid email code accepted, dashboard, achievements and logout passed')
}finally{
 await browser?.close()
 server?.httpServer.close()
 ok(await service.auth.admin.deleteUser(user.id))
 console.log('Temporary account removed')
}
