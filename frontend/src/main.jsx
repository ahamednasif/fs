import { createRoot, hydrateRoot } from 'react-dom/client'
import './store.css'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

const root=document.getElementById('root')
const props=JSON.parse(document.getElementById('catalog')?.textContent||'{}')
const app=<ErrorBoundary><App path={location.pathname.replace(/\/$/,'')||'/'} {...props}/></ErrorBoundary>
if(root.hasChildNodes()) hydrateRoot(root,app)
else createRoot(root).render(app)
