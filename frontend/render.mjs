import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import App from './.server/App.js'
import { pages,initial } from './src/catalog.js'
import { readFileSync } from 'node:fs'
const template=readFileSync(new URL('./.server/template.html',import.meta.url),'utf8')
export { pages,initial }
export function render(path,items=initial,revision=0){
  const props={path,revision,items:path==='/admin'?items:items.filter(i=>i.status!=='Hidden')}
  const markup=renderToString(createElement(App,props))
  const title=pages[path]+' | Flour Shower Kattankudy'
  const meta=path==='/admin'?'<meta name="robots" content="noindex">':'<meta property="og:title" content="'+title+'">'
  const business = {
    '@context':'https://schema.org','@type':'Bakery',name:'Flour Shower Studio',
    telephone:'+94767707765',
    address:{'@type':'PostalAddress',streetAddress:'47/1, Raza Abdul Majeed Alim Lane',addressLocality:'Kattankudy',addressCountry:'LK'},
    sameAs:['https://www.instagram.com/shower_flour/','https://www.instagram.com/dessertshower/']
  }
  const schema=path==='/'?'<script type="application/ld+json">'+JSON.stringify(business)+'</script>':''
  return template.replace('</head>',schema+'</head>').replace('<title>Flour Shower Studio</title>', '<title>'+title+'</title>'+meta)
    .replace('<div id="root"></div>',()=>'<div id="root">'+markup+'</div><script type="application/json" id="catalog">'+JSON.stringify(props).replaceAll('<','\\u003c')+'</script>')
}
