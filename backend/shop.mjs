import {protect} from './admin-auth.mjs'
import express from 'express'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pages,initial,render } from '../frontend/render.mjs'

const host=process.argv[2] || '127.0.0.1'
const port=Number(process.env.SHOP_PORT||3000)
const adminPort=Number(process.env.ADMIN_PORT||3001)
const dist=fileURLToPath(new URL('../frontend/dist/',import.meta.url))
const dir=process.env.SHOP_DATA || fileURLToPath(new URL('./store-data/',import.meta.url))
const file=join(dir,'catalog.json')
const uploads=join(dir,'uploads')
mkdirSync(uploads,{recursive:true})
let catalog=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{items:initial,revision:0}

function valid(items){
  if(!Array.isArray(items)||items.length>300)return false
  const names=new Set()
  return items.every(i=>{
    if(!i || !['cake','dessert','class','review','achievement'].includes(i.type))return false
    if(typeof i.name!=='string'||!i.name.trim()||i.name.length>90||names.has(i.name.toLowerCase()))return false
    names.add(i.name.toLowerCase())
    if(typeof i.detail!=='string'||i.detail.length>500||typeof i.featured!=='boolean')return false
    if(typeof i.price!=='string'||(i.price!==''&&!/^[1-9]\d{0,7}$/.test(i.price)))return false
    const statuses=['dessert','class'].includes(i.type)?['Hidden','Enquiry','Available','Sold out']:['Hidden','Published']
    if(!statuses.includes(i.status))return false
    if(i.type==='review')return Boolean(i.detail.trim()) && i.image===''
    if(i.type==='achievement'){
      if(typeof (i.year??'')!=='string'||!/^([0-9]{4})?$/.test(i.year??'')||
        typeof (i.caption??'')!=='string'||(i.caption??'').length>250||
        typeof (i.galleryOnly??false)!=='boolean')return false
      if(i.image==='')return !i.galleryOnly
      if(initial.some(a=>a.type==='achievement'&&a.image===i.image))return true
    }
    return typeof i.image==='string' && (
      (/^\/menu\/[a-z0-9-]+\.jpg$/.test(i.image)&&existsSync(join(dist,i.image)))||
      (/^\/uploads\/[a-f0-9-]+\.webp$/.test(i.image)&&existsSync(join(dir,i.image))))
  })
}
function common(){
  const app=express()
  app.disable('x-powered-by')
  app.use((req,res,next)=>{
    res.set({'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"})
    next()
  })
  return app
}
const admin=common()
const shop=common()
const adminHost='127.0.0.1:'+adminPort
admin.use((req,res,next)=>{
  if(req.headers.host!==adminHost||(req.method!=='GET' && req.headers.origin!=='http://'+adminHost))return res.sendStatus(403)
  res.set({'Cache-Control':'no-store','Referrer-Policy':'same-origin'})
  next()
})
admin.get('/',(req,res)=>res.redirect('/admin'))
protect(admin,dir)
admin.get('/admin',(req,res)=>res.send(render('/admin',catalog.items,catalog.revision)))
admin.post('/upload',express.raw({type:'image/webp',limit:'5mb'}),(req,res)=>{
  const bytes=req.body
  if(!Buffer.isBuffer(bytes)||bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')return res.sendStatus(400)
  const name=randomUUID()+'.webp'
  writeFileSync(join(uploads,name),bytes)
  res.json({image:'/uploads/'+name})
})
admin.post('/save',express.json({limit:'1mb'}),(req,res)=>{
  if(req.body?.revision!==catalog.revision)return res.status(409).send('Another edit was saved. Refresh this page before editing.')
  if(!valid(req.body.items))return res.status(400).send('Check the photo, price and text. Each entry needs a unique name.')
  const updated={items:req.body.items,revision:catalog.revision+1}
  writeFileSync(file+'.tmp',JSON.stringify(updated,null,2))
  renameSync(file+'.tmp',file)
  catalog=updated
  res.json({revision:catalog.revision})
})
shop.get('/design',(req,res)=>res.redirect('/'))
for(const route of Object.keys(pages)){
  if(route!=='/admin')shop.get(route,(req,res)=>{
    res.set('Cache-Control','no-cache')
    res.send(render(route,catalog.items,catalog.revision))
  })
}
shop.use('/uploads',(req,res,next)=>{
  if(!catalog.items.some(i=>i.status!=='Hidden'&&i.image==='/uploads'+req.path))return res.sendStatus(404)
  next()
})
for(const app of [shop,admin]){
  app.use('/uploads',express.static(uploads))
  app.use(express.static(dist,{index:false,redirect:false}))
  app.use((err,req,res,next)=>{
    console.error(err.message)
    res.status(err.status||500).send('Could not complete the request. Check the file size and try again.')
  })
}
shop.listen(port,host,()=>console.log('Shop http://'+host+':'+port))
admin.listen(adminPort,'127.0.0.1',()=>console.log('Local admin http://'+adminHost+'/admin'))
