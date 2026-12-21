import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {preview} from '../frontend/node_modules/vite/dist/node/index.js'

const config=JSON.parse(readFileSync(new URL('../frontend/vercel.json',import.meta.url),'utf8'))
const headers=Object.fromEntries(config.headers[0].headers.map(h=>[h.key,h.value]))
const live=process.argv.includes('--live')
const server=live?null:await preview({root:fileURLToPath(new URL('../frontend/',import.meta.url)),preview:{host:'127.0.0.1',port:43994,strictPort:true,headers}})
const base=live?'https://flourshower.vercel.app':'http://127.0.0.1:43994'
const browser=await chromium.launch({executablePath:process.env.TEST_BROWSER||'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe'})
try{
 for(const width of [375,1280]){
 const results=await Promise.allSettled(['admin','studio','desserts','story','classes','contact',''].map(async route=>{
   const p=await browser.newPage({viewport:{width,height:810}})
   p.setDefaultTimeout(14000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,150))})
   const loaded=route==='admin'?null:p.waitForResponse(r=>r.url().includes('/rest/v1/fs_catalog'))
   const response=await p.goto(base+'/'+route)
   assert.equal(response.status(),200)
   for(const [name,value] of Object.entries(headers))assert.equal(response.headers()[name.toLowerCase()],value,name)
   if(route==='admin'){
     if(live)assert.match(response.headers()['cache-control'],/no-store/)
     await p.getByText('Admin sign in').waitFor()
     assert.equal(await p.getByText('Studio dashboard',{exact:true}).count(),0)
     await p.getByText('Forgot password?').click()
     await p.getByText('Email reset link').waitFor()
     await p.getByText('Back to sign in').click()
   }else{
     assert.equal((await loaded).status(),200)
     if(route==='story'){
       await p.getByText('View awards & certificates').click()
       await p.locator('dialog img').evaluate(img=>img.decode())
       await p.getByLabel('Next photo').click()
       await p.getByLabel('Close gallery').click()
     }
     if(route==='studio'||route==='desserts'||route==='classes'){
       await p.locator('button.photo').first().click()
       await p.locator('dialog img').evaluate(img=>img.decode())
       await p.locator('dialog button').click()
     }
     if(route==='studio'||route==='desserts'){
       const d=p.locator('input[type=date]')
       await d.fill('2020-01-01')
       assert.equal(await d.inputValue(),'')
       await d.fill(await d.getAttribute('min'))
       if(route==='studio')await p.getByLabel('Weight or guest count').fill('20 guests')
       else await p.locator('.quantity select:enabled').first().selectOption('1')
       await p.getByText('Review request').click()
       assert.match(await p.getByText('Continue to WhatsApp').getAttribute('href'),/^https:\/\/wa.me\/94767707765/)
     }
     if(route==='contact')assert.match(await p.getByText('Get directions').getAttribute('href'),/maps.app.goo.gl/)
     if(!route && width===375)await p.getByLabel('Toggle menu').click()
   }
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' overflow')
   assert.deepEqual(errors,[],route+' errors: '+errors.join(', '))
   await p.close()
 }))
 for(const result of results)if(result.status==='rejected')console.error(String(result.reason).slice(0,300))
 assert.ok(results.every(r=>r.status==='fulfilled'))
 console.log(base,width,'all 7 routes passed')
 }
}finally{await browser.close();server?.httpServer.close()}
