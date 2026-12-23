import {useState} from 'react'
import Admin from './Admin'

export default function CloudAdmin({cloud,recovering}){
  const [mode,setMode]=useState(recovering?'recover':'login')
  const [factor,setFactor]=useState(null)
  const [catalog,setCatalog]=useState(null)
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  const {auth}=cloud
  async function logout(){
    await auth.signOut({scope:'local'})
    location.replace('/admin')
  }
  async function nextStep(reset){
    const {data,error}=await auth.mfa.listFactors()
    if(error)throw Error('Please sign in again or request a fresh email link.')
    const verified=data.totp.find(f=>f.status==='verified')
    if(verified){
      setFactor({id:verified.id,reset})
    }else if(reset){
      setMode('update')
      return
    }else{
      for(const f of data.all.filter(f=>f.factor_type==='totp' && f.status==='unverified')){
        const removed=await auth.mfa.unenroll({factorId:f.id})
        if(removed.error)throw removed.error
      }
      const result=await auth.mfa.enroll({factorType:'totp',issuer:'Flour Shower',friendlyName:'Flour Shower admin'})
      if(result.error)throw result.error
      const {id,totp}=result.data
      setFactor({id,secret:totp.secret,qr:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(totp.qr_code.slice(totp.qr_code.indexOf(',')+1))})
    }
    setMode('verify')
  }
  async function openDashboard(){
    try{setCatalog(await cloud.read())}
    catch(err){setMode('login');await auth.signOut({scope:'local'});throw err}
  }
  async function submit(e){
    e.preventDefault()
    const {email,password,confirm,code}=Object.fromEntries(new FormData(e.currentTarget))
    setBusy(true)
    setMessage('')
    try{
      if(mode==='recover'){
        await nextStep(true)
      }else if(mode==='verify'){
        const {error}=await auth.mfa.challengeAndVerify({factorId:factor.id,code})
        if(error)throw Error('Could not verify. Check your device time and try a fresh six-digit code.')
        setFactor(null)
        if(factor.reset)setMode('update')
        else await openDashboard()
      }else if(mode==='reset'){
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
        await nextStep(false)
      }
    }catch(err){setMessage(err.message)}
    finally{setBusy(false)}
  }
  if(catalog)return <Admin initial={catalog.items} revision={catalog.revision} cloud={cloud} logout={logout}/>
  return <main className="wrap dashboard block admin-login">
    <small>Flour Shower Studio</small>
    <h1>{{login:'Admin sign in',reset:'Reset password',recover:'Account setup',verify:factor?.qr?'Set up two-factor sign-in':'Verify your sign-in',update:'Set your password'}[mode]}</h1>
    <form key={mode} onSubmit={submit}>
      {mode==='recover' && <p>Continue to set your password. If you already use an authenticator, have it ready.</p>}
      {mode==='verify' && <>
        {factor?.qr && <>
          <p>Scan this code in your authenticator app. Keep the setup key private.</p>
          <img className="auth-qr" src={factor.qr} alt="Authenticator setup QR code"/>
          <details><summary>Using the same phone? Show setup key</summary><code>{factor.secret}</code></details>
        </>}
        <label>Six-digit authenticator code<input name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required/></label>
      </>}
      {['login','reset'].includes(mode) && <label>Email<input name="email" type="email" autoComplete="username" required/></label>}
      {['login','update'].includes(mode) && <label>Password<input name="password" type="password" minLength={mode==='update'?12:1} autoComplete={mode==='update'?'new-password':'current-password'} required/></label>}
      {mode==='update' && <label>Confirm password (12 characters minimum)<input name="confirm" type="password" minLength={12} autoComplete="new-password" required/></label>}
      <button className="pill" disabled={busy}>{busy?'Please wait…':{login:'Sign in',reset:'Email reset link',recover:'Continue',verify:'Verify code',update:'Save password'}[mode]}</button>
      <p role="status">{message}</p>
      <button type="button" className="link" disabled={busy} onClick={()=>{
        if(!['login','reset'].includes(mode))return logout()
        setMode(mode==='login'?'reset':'login');setMessage('')
      }}>{mode==='login'?'Forgot password?':'Back to sign in'}</button>
    </form>
  </main>
}
