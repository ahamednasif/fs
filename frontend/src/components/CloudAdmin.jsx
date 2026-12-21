import {useState} from 'react'
import Admin from './Admin'

export default function CloudAdmin({cloud,recovering}){
  const [mode,setMode]=useState(recovering?'update':'login')
  const [catalog,setCatalog]=useState(null)
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  const {auth}=cloud
  async function logout(){
    await auth.signOut({scope:'local'})
    location.replace('/admin')
  }
  async function submit(e){
    e.preventDefault()
    const {email,password,confirm}=Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true)
    setMessage('')
    try{
      if(mode==='reset'){
        const {error}=await auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/admin'})
        if(error)throw error
        setMessage('If the account exists, check your inbox for a reset link.')
      }else if(mode==='update'){
        if(password!==confirm)throw Error('The passwords do not match.')
        const {error}=await auth.updateUser({password})
        if(error)throw error
        await auth.signOut()
        setMode('login')
        setMessage('Password saved. Please sign in.')
      }else{
        const {error}=await auth.signInWithPassword({email,password})
        if(error)throw Error('Sign-in failed. Check your email and password.')
        try{setCatalog(await cloud.read())}catch(err){await auth.signOut({scope:'local'});throw err}
      }
    }catch(err){setMessage(err.message)}
    finally{setBusy(false)}
  }
  if(catalog)return <Admin initial={catalog.items} revision={catalog.revision} cloud={cloud} logout={logout}/>
  return <main className="wrap dashboard block" style={{maxWidth:440}}>
    <small>Flour Shower Studio</small>
    <h1 style={{fontSize:42}}>{{login:'Admin sign in',reset:'Reset password',update:'Set your password'}[mode]}</h1>
    <form key={mode} onSubmit={submit}>
      {mode!=='update' && <label>Email<input name="email" type="email" autoComplete="username" required/></label>}
      {mode!=='reset' && <label>Password<input name="password" type="password" minLength={mode==='update'?12:1} autoComplete={mode==='update'?'new-password':'current-password'} required/></label>}
      {mode==='update' && <label>Confirm password (12 characters minimum)<input name="confirm" type="password" minLength={12} autoComplete="new-password" required/></label>}
      <button className="pill" disabled={busy}>{busy?'Please wait…':{login:'Sign in',reset:'Email reset link',update:'Save password'}[mode]}</button>
      <p role="status">{message}</p>
      <button type="button" className="link" disabled={busy} onClick={()=>{setMode(mode==='login'?'reset':'login');setMessage('')}}>{mode==='login'?'Forgot password?':'Back to sign in'}</button>
    </form>
  </main>
}
