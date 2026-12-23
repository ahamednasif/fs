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
  async function sendCode(email){
    const {data:ticket,error}=await cloud.beginEmail()
    if(error)throw Error('Please sign in again.')
    await auth.signOut({scope:'local'})
    const sent=await auth.signInWithOtp({email,options:{shouldCreateUser:false}})
    if(sent.error)throw Error('Could not send a code. Wait a minute and sign in again.')
    setFactor({email,ticket})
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
        setMode('update')
      }else if(mode==='verify'){
        const {error}=await auth.verifyOtp({email:factor.email,token:code,type:'email'})
        if(error)throw Error('Invalid or expired code. Check your inbox or sign in again.')
        const result=await cloud.finishEmail(factor.ticket)
        if(result.error){
          await auth.signOut({scope:'local'})
          setMode('login')
          throw Error('Verification failed. Please sign in again.')
        }
        await openDashboard()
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
        await sendCode(email.trim())
      }
    }catch(err){setMessage(err.message)}
    finally{setBusy(false)}
  }
  if(catalog)return <Admin initial={catalog.items} revision={catalog.revision} cloud={cloud} logout={logout}/>
  return <main className="wrap dashboard block admin-login">
    <small>Flour Shower Studio</small>
    <h1>{{login:'Admin sign in',reset:'Reset password',recover:'Account setup',verify:'Verify your sign-in',update:'Set your password'}[mode]}</h1>
    <form key={mode} onSubmit={submit}>
      {mode==='recover' && <p>Continue to set your password.</p>}
      {mode==='verify' && <>
        <p>Enter the code sent to {factor.email} within 10 minutes. Check your spam folder too.</p>
        <label>Email code<input name="code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6,10}" maxLength={10} required/></label>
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
