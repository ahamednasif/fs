import express from 'express'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const derive = promisify(scrypt)
const lifetime = 8 * 3600
const token = () => randomBytes(32).toString('hex')

function form(setup, error = '') {
  const title = setup ? 'Create admin password' : 'Admin sign in'
  return `<!doctype html><html lang="en"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${title} | Flour Shower</title>
  <style>
  body{margin:0;background:#fcfbf8;color:#212121;font:16px/1.5 system-ui}
  main{max-width:360px;margin:10vh auto;padding:32px;background:white;box-shadow:0 8px 48px #3210200d;border-radius:22px}
  strong,[role=alert]{color:#be1451}h1{font:normal 32px Georgia}
  input,button{box-sizing:border-box;width:100%;padding:12px;border:1px solid #aaa;border-radius:10px;font:inherit;margin:6px 0 18px}
  button{background:#d81b60;color:white;border:none;cursor:pointer;border-radius:40px;font-weight:bold}
  </style><main><strong>Flour Shower</strong><h1>${title}</h1>
  ${error ? '<p role="alert">'+error+'</p>' : ''}
  <form action="/${setup?'setup':'login'}" method="post">
  <input hidden name="username" autocomplete="username" value="admin">
  <label>${setup?'New password (12–128 characters)':'Password'}
  <input type="password" name="password" autocomplete="${setup?'new':'current'}-password" required minlength="12" maxlength="128"></label>
  ${setup?'<label>Confirm password<input type="password" name="confirm" autocomplete="new-password" required maxlength="128"></label>':''}
  <button>${setup?'Save and sign in':'Sign in'}</button></form></main></html>`
}

export function protect(admin, dir) {
  const file = join(dir,'admin.json')
  let account = existsSync(file) ? JSON.parse(readFileSync(file,'utf8')) : null
  let session
  let attempts = []
  admin.post(['/setup','/login'], express.urlencoded({extended:false,limit:'4kb'}), async (req,res,next)=>{
    try {
      const setup = !account
      if(req.path !== (setup?'/setup':'/login')) return res.sendStatus(409)
      const password = req.body?.password
      if(typeof password!=='string' || password.length<12 || password.length>128 || (setup && password!==req.body.confirm))
        return res.status(400).send(form(setup,'Check the password and try again.'))
      attempts = attempts.filter(time=>time>Date.now()-60000)
      if(attempts.length>=5) return res.status(429).send(form(setup,'Please wait a minute before trying again.'))
      attempts.push(Date.now())
      const salt = account?.salt ?? token()
      const key = await derive(password,salt,64,{N:32768,maxmem:64*1024*1024})
      if(setup){
        if(account) return res.sendStatus(409)
        const record = {salt,hash:key.toString('hex')}
        writeFileSync(file,JSON.stringify(record),{flag:'wx',mode:0o600})
        account = record
      } else if(!timingSafeEqual(key,Buffer.from(account.hash,'hex'))){
        return res.status(401).send(form(false,'Incorrect password. Try again.'))
      }
      attempts = []
      session = {id:token(),expires:Date.now()+lifetime*1000}
      res.cookie('fs_admin',session.id,{httpOnly:true,sameSite:'strict',maxAge:lifetime*1000})
      res.redirect(303,'/admin')
    } catch(err){next(err)}
  })
  admin.use((req,res,next)=>{
    const id = req.headers.cookie?.match(/(?:^|;\s*)fs_admin=([a-f0-9]{64})(?:;|$)/)?.[1]
    if(session && session.expires>Date.now() && session.id===id) return next()
    if(req.method==='GET' && req.path==='/admin') return res.send(form(!account))
    res.sendStatus(401)
  })
  admin.post('/logout',(req,res)=>{
    session = null
    res.clearCookie('fs_admin')
    res.redirect(303,'/admin')
  })
}
