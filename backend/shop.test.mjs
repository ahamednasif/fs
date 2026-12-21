import {test} from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {initial} from '../frontend/src/catalog.js'

test('shop and admin isolation, visibility, persistence and stale edits',async t=>{
  const data=mkdtempSync(join(tmpdir(),'flour-test-'))
  const shop='http://127.0.0.1:43020', admin='http://127.0.0.1:43021'
  let child
  function start(){
    child=spawn(process.execPath,[fileURLToPath(new URL('./shop.mjs',import.meta.url))],{
      env:{...process.env,SHOP_PORT:'43020',ADMIN_PORT:'43021',SHOP_DATA:data},windowsHide:true})
    child.stderr.pipe(process.stderr)
    return new Promise((resolve,reject)=>{
      child.stdout.on('data',b=>{if(b.toString().includes('Local admin'))resolve()})
      child.once('exit',()=>reject(Error('Server stopped')))
    })
  }
  t.after(()=>child.kill())
  await start()
  let cookie=''
  const password='test-only-credentials'
  const post=(path,value=password)=>fetch(admin+path,{method:'POST',redirect:'manual',headers:{origin:admin,cookie},body:new URLSearchParams({password:value,confirm:value})})
  const save=(items,revision=0,origin=admin)=>fetch(admin+'/save',{method:'POST',headers:{cookie,origin,'Content-Type':'application/json'},body:JSON.stringify({items,revision})})
  for(const p of ['/','/studio','/classes','/contact','/story','/desserts'])assert.equal((await fetch(shop+p)).status,200)
  assert.equal((await fetch(shop+'/admin')).status,404)
  assert.equal((await save(initial,0,shop)).status,403)
  assert.equal((await save(initial)).status,401)
  assert.equal((await post('/upload')).status,401)
  assert.match(await (await fetch(admin+'/admin')).text(),/Create admin password/)
  assert.equal((await post('/setup','short')).status,400)
  const first=await post('/setup')
  assert.equal(first.status,303)
  assert.match(first.headers.get('set-cookie'),/HttpOnly; SameSite=Strict/)
  cookie=first.headers.get('set-cookie').split(';')[0]
  assert.equal((await post('/setup')).status,409)
  assert.equal((await post('/logout')).status,303)
  assert.equal((await save(initial)).status,401)
  assert.equal((await post('/login','wrong-password')).status,401)
  cookie=(await post('/login')).headers.get('set-cookie').split(';')[0]
  assert.match(await (await fetch(admin+'/admin',{headers:{cookie}})).text(),/Sign out/)
  assert.equal((await save([...initial,initial[0]])).status,400)
  const invalidUpload=await fetch(admin+'/upload',{method:'POST',headers:{cookie,origin:admin,'Content-Type':'image/webp'},body:'invalid image'})
  assert.equal(invalidUpload.status,400)
  for(const patch of [{price:'-5'},{price:'0'},{price:'12.5'},{image:''},{status:'Published'},{name:' '},{detail:'x'.repeat(501)}]){
    const invalid=structuredClone(initial)
    Object.assign(invalid[6],patch)
    assert.equal((await save(invalid)).status,400)
  }
  const items=structuredClone(initial)
  const award=items.find(i=>i.type==='achievement')
  award.year='bad'
  assert.equal((await save(items)).status,400)
  award.year='2024'
  award.name='Sample award'
  award.caption='Example certificate'
  items[6].featured=true
  items[6].price='1250'
  items[6].status='Sold out'
  items.push({type:'review',name:'Sample',detail:'Testing only',status:'Hidden',price:'',image:'',featured:false})
  assert.equal((await save(items)).status,200)
  assert.equal((await save(initial)).status,409)
  const story=async()=> (await fetch(shop+'/story')).text()
  assert.match(await story(),/Sample award/)
  award.status='Hidden'
  const home=await (await fetch(shop)).text()
  assert.match(home,/Sold out/)
  assert.doesNotMatch(home,/Testing only/)
  items.at(-1).status='Published'
  assert.equal((await save(items,1)).status,200)
  assert.doesNotMatch(await story(),/Sample award|Example certificate/)
  child.kill()
  await once(child,'exit')
  await start()
  assert.equal((await save(initial)).status,401)
  assert.equal((await post('/login')).status,303)
  assert.match(await (await fetch(shop)).text(),/Testing only/)
  for(let i=0;i<5;i++)assert.equal((await post('/login','test-wrong-password')).status,401)
  assert.equal((await post('/login','test-wrong-password')).status,429)
})
