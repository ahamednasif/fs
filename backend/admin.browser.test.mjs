import {test} from 'node:test'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {randomUUID} from 'node:crypto'

test('Brave dashboard and storefront',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'fs-browser-'))
  const server=spawn(process.execPath,[fileURLToPath(new URL('./shop.mjs',import.meta.url))],{
    windowsHide:true,env:{...process.env,SHOP_DATA:dir,SHOP_PORT:'43140',ADMIN_PORT:'43141'}})
  server.stderr.pipe(process.stderr)
  t.after(async()=>{if(server.kill())await once(server,'exit');rmSync(dir,{recursive:true,force:true})})
  await new Promise((resolve,reject)=>{
    server.stdout.on('data',b=>{if(b.toString().includes('Local admin'))resolve()})
    server.once('exit',()=>reject(Error('Test server unavailable')))
  })
  const browser=await chromium.launch({executablePath:process.env.TEST_BROWSER||'C:/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe',headless:true})
  t.after(()=>browser.close())
  const p=await browser.newPage({viewport:{width:375,height:800}})
  const s=await browser.newPage()
  const errors=[]
  for(const page of [p,s]){
    page.setDefaultTimeout(3500)
    page.on('pageerror',e=>errors.push(e.message))
  }
  const btn=name=>p.getByRole('button',{name,exact:true})
  const field=name=>p.getByLabel(name,{exact:true})
  const view=async path=>{await s.goto('http://127.0.0.1:43140'+path);return s.locator('body').innerText()}
  const save=async()=>{await btn('Save changes').click();await p.getByText(/Saved. Refresh/).waitFor()}
  const upload=async file=>p.locator('input[type=file]').setInputFiles(fileURLToPath(new URL('../frontend/public/menu/'+file+'.jpg',import.meta.url)))
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'mobile overflow')
  const pw=randomUUID()
  await p.goto('http://127.0.0.1:43141/admin')
  await p.locator('[name=password]').fill(pw)
  await field('Confirm password').fill(pw)
  await btn('Save and sign in').click()
  await btn('Desserts').waitFor()
  await fits()
  for(const [tab,type,path,status] of [
    ['Cakes & events','cake','/studio','Published'],['Desserts','dessert','/desserts','Available'],
    ['Classes','class','/classes','Enquiry'],['Reviews','review','/','Published'],['Achievements','achievement','/story','Published']]){
    const name='QA '+type
    const row=p.locator('.quantity').filter({hasText:name})
    const edit=()=>row.getByText('Edit').click()
    await btn(tab).click()
    await btn('+ Add '+type).click()
    await btn('Cancel').click()
    await btn('+ Add '+type).click()
    await field(type==='review'?'Customer display name':'Name').fill(name)
    await p.locator('textarea').fill('Testing '+type)
    if(type!=='review')await upload('blue-dessert-table')
    if(['class','dessert'].includes(type))await field('Price in LKR (optional)').fill('3456')
    if(type==='dessert')await p.getByLabel(/Feature this week/).check()
    if(type==='achievement'){
      await field('Year (optional)').fill('2025')
      await field('Photo caption').fill('QA certificate')
    }
    await fits()
    await save()
    assert.ok(!(await view(path)).includes(name))
    const photo=await row.locator('img').count()?await row.locator('img').getAttribute('src'):null
    if(photo)assert.equal((await s.request.get('http://127.0.0.1:43140'+photo)).status(),404)
    await edit()
    await p.locator('form select').selectOption(status)
    if(type==='review'){
      await btn('Save changes').click()
      await field('Customer approved publication').check()
    }
    await save()
    assert.ok((await view(path)).includes(name),type+' missing')
    if(photo)assert.equal((await s.request.get('http://127.0.0.1:43140'+photo)).status(),200)
    if(type==='dessert'){
      assert.match(await view('/'),/QA dessert.*3456/)
      await edit()
      await p.locator('form select').selectOption('Sold out')
      await save()
      await view(path)
      assert.ok(await s.getByLabel('Quantity for '+name).isDisabled())
    }
    if(type==='achievement'){
      await edit()
      await p.getByLabel(/Show only/).check()
      await upload('cookie-close-up')
      await save()
      assert.ok(!(await view(path)).includes(name))
      await s.getByText('View awards & certificates').click()
      await s.getByText('QA certificate').waitFor()
      await s.getByLabel('Next photo').click()
      await s.getByLabel('Previous photo').click()
      await s.getByLabel('Close gallery').click()
      await edit()
      await btn('Remove photo').click()
      await btn('Save changes').click()
      await p.getByText('Choose a product photo.').waitFor()
      await p.getByLabel(/Show only/).uncheck()
      await save()
      assert.ok((await view(path)).includes(name))
    }
    await edit()
    await p.locator('form select').selectOption('Hidden')
    await save()
    assert.ok(!(await view(path)).includes(name))
    console.log(tab,'passed')
  }
  await p.reload()
  await btn('Achievements').click()
  await p.getByText('QA achievement',{exact:true}).waitFor()
  for(const width of [320,390,1280]){
    await p.setViewportSize({width,height:800})
    await fits()
    await btn('Desserts').click()
    await p.locator('.quantity').filter({hasText:'QA dessert'}).getByText('Edit').click()
    await fits()
    await field('Name').fill('Changed dessert')
    await field('Price in LKR (optional)').fill('0')
    await btn('Save changes').click()
    assert.equal(await field('Price in LKR (optional)').evaluate(el=>el.validity.rangeUnderflow),true)
    await btn('Cancel').click()
    await p.getByText('QA dessert',{exact:true}).waitFor()
    await btn('Achievements').click()
  }
  await btn('Sign out').click()
  await field('Password').fill(pw)
  await btn('Sign in').click()
  await btn('Desserts').waitFor()
  assert.deepEqual(errors,[])
})
