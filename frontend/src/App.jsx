import { useState } from 'react'
import logo from './assets/shop-logo.webp'
import Achievements from './components/Achievements'
import Order from './components/Order'
import Admin from './components/Admin'
import { initial, whatsapp } from './catalog'

const nav = {'/studio':'Custom cakes','/desserts':'Desserts','/classes':'Classes','/story':'Our story','/contact':'Contact'}
const socials = ['https://www.instagram.com/shower_flour/','https://www.instagram.com/dessertshower/']
const address = '47/1, Raza Abdul Majeed Alim Lane, Kattankudy, Sri Lanka'
const maps = 'https://maps.app.goo.gl/u1pyYgNHmYZnos9RA?g_st=ic'

function Header({path}){
  const [open,setOpen] = useState(false)
  return <header className="wrap" onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}}>
    <a className="brand" href="/"><img src={logo} alt="Flour Shower home"/></a>
    <nav>{Object.entries(nav).map(([url,text])=><a key={url} href={url} aria-current={path===url?'page':undefined}>{text}</a>)}</nav>
    <a className="pill" href="https://wa.me/94767707765">WhatsApp us</a>
    <button aria-label="Toggle menu" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?'×':'☰'}</button>
  </header>
}

function pathForItem(item){
  return '#qty-'+encodeURIComponent(item.name)
}

function Gallery({items}){
  const [photo,setPhoto]=useState(null)
  return <>
    <div className="grid">{items.map(item=><article key={item.name}>
      {item.image && <button className="photo" aria-label={'Enlarge '+item.name} onClick={()=>setPhoto(item)}><img loading="lazy" src={item.image} alt={item.name}/></button>}
      {item.featured && <small>This week</small>}
      <h3>{item.name}</h3>
      {item.detail && <p>{item.detail}</p>}
      {item.type!=='cake' && <p>{item.price && 'LKR '+item.price+' · '}{item.status==='Enquiry'?'Ask about availability':item.status}</p>}
      {item.status!=='Sold out' && (item.type==='dessert'?<a className="link" href={pathForItem(item)}>Choose quantity</a>:
        <a className="link" href={whatsapp('Hi Shahma, could I get details for '+item.name+'?')}>Enquire</a>)}
    </article>)}</div>
    {photo && <dialog className="zoom" aria-label={photo.name} ref={el=>{if(el && !el.open)el.showModal()}} onClose={()=>setPhoto(null)}>
      <button className="pill" onClick={()=>setPhoto(null)}>Close ×</button>
      <img src={photo.image} alt={photo.name}/></dialog>}
  </>
}

function Home({cakes,desserts,classes}){
  const specials=desserts.filter(i=>i.featured)
  return <>
<section className="hero">
 <div className="wrap split">
  <div>
   <small><i></i>Kattankudy, Sri Lanka</small>
   <h1>Custom cakes.<br/><em>Weekly treats.</em></h1>
   <p>Plan a celebration with Shahma at Flour Shower Studio, or try a new dessert every week from Dessert Shower.</p>
   <div className="actions"><a className="pill" href="/studio">Explore cakes</a><a className="link" href="/desserts">See desserts</a></div>
  </div>
  <div className="album">
   <a href="/studio"><img src="/menu/pink-floral-tiered-cake.jpg" alt="Two tiers of pink ombré cake topped with roses"/><em>Studio cakes</em></a>
   <a href="/desserts"><img src="/menu/branded-dessert-jar.jpg" alt="Layered dessert in a Flour Shower jar"/><em>Dessert Shower</em></a>
   <svg viewBox="0 0 90 80" aria-hidden="true"><path d="M4 48Q18 45 32 48M15 15Q26 23 38 34M49 4L53 27" stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none"/></svg>
   <b aria-hidden="true">✧</b>
  </div>
 </div>
 <svg className="wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true"><path fill="var(--cream)" d="M0 22 Q180 -16 360 23 T720 23 T1080 23 T1440 23 V60 H0Z"/></svg>
</section>

  <section className="wrap block">
    <small><i/>Flour Shower Studio</small>
    <div className="row"><h2>Cakes for <em>your occasion</em></h2><a className="link" href="/studio#order">Plan a custom cake</a></div>
    <Gallery items={cakes.slice(0,3)}/>
    <a className="link more" href="/studio">All cakes &amp; dessert tables</a>
  </section>
  <section className="blush"><div className="wrap split block">
    <div className="duo"><img loading="lazy" src={specials[0]?.image||'/menu/branded-dessert-jar.jpg'} alt={specials[0]?.name||'Layered dessert jar'}/><img loading="lazy" src="/menu/cookie-close-up.jpg" alt="Cookie broken open"/></div>
    <div><small><i/>Dessert Shower</small><h2>{specials.length?'This week’s desserts':<>A new dessert<br/><em>every week</em></>}</h2>
      {specials.length?specials.map(i=><p key={i.name}>{i.name} · {i.status}{i.price && ' · LKR '+i.price}</p>):<p>Explore past flavours and ask what Shahma is making this week.</p>}
      <a className="pill" href="/desserts">Browse desserts</a></div>
  </div></section>
  <section className="wrap split block">
    <div><small><i/>Classes in Kattankudy</small><h2>Learn with <em>Shahma</em></h2><p>{classes[0]?.detail || 'Ask about upcoming cake decorating classes at the studio.'}</p><a className="link" href="/classes">Explore classes</a></div>
    <div className="duo"><img loading="lazy" src={classes[0]?.image||'/menu/cake-decorating.jpg'} alt="Cake decorating at the studio"/><img loading="lazy" src="/menu/blue-dessert-table.jpg" alt="Blue dessert table"/></div>
  </section>
  <section className="story" id="achievements"><div className="wrap split block">
    <img loading="lazy" src="/achievements/shahma.jpg" alt="Shahma Nazar at Flour Shower Studio"/>
    <div><small><i/>Our story</small><h2>Meet <em>Shahma Nazar</em></h2><p>Shahma designs cakes and teaches in Kattankudy. She earned her City &amp; Guilds Level 3 Certificate in Sugarcraft in 2020 and her NVQ Level 4 in Cake Decorating in 2024.</p><a className="link" href="/story#achievements">Awards &amp; certificates</a></div>
  </div></section>
  </>
}

export default function App({path='/',items=initial,revision=0}){
  if(path==='/admin') return <Admin initial={items} revision={revision}/>
  const group=type=>items.filter(i=>i.type===type && i.status!=='Hidden').sort((a,b)=>Number(b.featured)-Number(a.featured))
  const cakes=group('cake'),desserts=group('dessert'),classes=group('class'),reviews=group('review')
  const studio=path==='/studio', sweets=path==='/desserts'
  return <>
    <Header path={path}/>
    <main>
      {path==='/' && <Home {...{cakes,desserts,classes}}/>}
      {(studio||sweets||path==='/classes') && <section className="wrap block collection">
        <small><i/>{sweets?'Dessert Shower':'Flour Shower Studio'}</small>
        <h1>{studio?'Custom cakes & events':sweets?'Dessert collection':'Cake classes'}</h1>
        <p>{studio?'Browse recent designs, then tell us your occasion, date and guest count.':sweets?'Our flavours rotate. Ask about past favourites or request a pre-order for an available dessert.':'Learn in person at our Kattankudy studio. Ask Shahma for dates and available places.'}</p>
        {path!=='/classes' && <a className="pill" href={sweets && !desserts.length ? socials[1] : "#order"}>{studio?'Request a quote':desserts.length?'Choose quantities':'Visit Dessert Shower'}</a>}
        <Gallery items={studio?cakes:sweets?desserts:classes}/>
        {path==='/classes' && <a className="link more" href={whatsapp('Hi Shahma, when is the next class?')}>Ask about upcoming classes</a>}
        {(studio||sweets) && (studio||desserts.length ? <Order cake={studio} items={desserts}/> : <a href={socials[1]}>Check Instagram for updates</a>)}
      </section>}
      {path==='/story' && <><h1 className="wrap pageTitle">Our story</h1><Achievements/></>}
      {path==='/contact' && <section className="wrap block split"><div><small><i/>Kattankudy, Sri Lanka</small><h1>Get in touch</h1>
        <p>{address}</p><p>Please confirm your order and pickup time before visiting.</p>
        <a className="pill" href={maps}>Get directions</a></div>
        <div><h2>Order ahead</h2><p>Call <a className="link" href="tel:+94767707765">076 770 7765</a> or send your enquiry on WhatsApp.</p><a className="pill" href={whatsapp('Hello Flour Shower!')}>Chat on WhatsApp</a></div></section>}
      {path==='/' && reviews.length>0 && <section className="wrap block"><h2>Customer stories</h2>{reviews.map(r=><blockquote key={r.name}>“{r.detail}” <strong>— {r.name}</strong></blockquote>)}</section>}
    </main>
    <footer><div className="wrap row"><div><strong>Flour Shower · Kattankudy</strong><br/><a href="tel:+94767707765">076 770 7765</a></div><a href={socials[0]}>@shower_flour</a><a href={socials[1]}>@dessertshower</a><a href="/contact">Contact &amp; directions</a></div></footer>
  </>
}
