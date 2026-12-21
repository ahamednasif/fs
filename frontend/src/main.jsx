import { createElement } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './store.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

const root=document.getElementById('root')
const props=JSON.parse(document.getElementById('catalog')?.textContent||'{}')
const route=location.pathname.replace(/\/$/,'')||'/'
const app=<ErrorBoundary><App {...props} path={route}/></ErrorBoundary>
const online=import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
if(online && route==='/admin'){
  const page=createRoot(root)
  const recovering=/type=(invite|recovery)/.test(location.hash)
  Promise.all([import('./cloud'),import('./components/CloudAdmin')]).then(([{connect},{default:Login}])=>{
    page.render(<ErrorBoundary>{createElement(Login,{cloud:connect(true),recovering})}</ErrorBoundary>)
  }).catch(()=>{root.textContent='Unable to load sign in. Please reload.'})
}else{
  const hydrate=root.hasChildNodes() && props.path===route
  const page=hydrate?hydrateRoot(root,app):createRoot(root)
  if(!hydrate)page.render(app)
  if(online)import('./cloud').then(({connect})=>connect(false).read()).then(({items,revision})=>{
    page.render(<ErrorBoundary><App {...props} path={route} items={items} revision={revision}/></ErrorBoundary>)
  }).catch(()=>{
    const notice=document.createElement('p')
    notice.className='wrap'
    notice.setAttribute('role','alert')
    notice.textContent='The latest catalogue could not load. Please refresh or contact us on WhatsApp.'
    root.querySelector('main')?.prepend(notice)
  })
}
