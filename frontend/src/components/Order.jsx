import { useState } from 'react'
import { whatsapp } from '../catalog'

export default function Order({items, cake=false}) {
  const [qty, setQty] = useState(Object.create(null))
  const [delivery,setDelivery] = useState('Pickup in Kattankudy')
  const chosen = items.filter(item => qty[item.name] && item.status !== 'Sold out')
  const total = chosen.reduce((sum,item)=>sum+qty[item.name]*Number(item.price),0)
  const [draft,setDraft] = useState('')
  const ready = cake || chosen.length > 0
  const now = new Date()
  const today = new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
  function prepare(e){
    e.preventDefault()
    const fields = Array.from(new FormData(e.currentTarget)).filter(([,v])=>v.trim()).map(([k,v])=>k+' — '+v.trim())
    const lines = cake ? ['Hi Shahma, could I get a custom cake or event quote?'] :
      ['Hi Flour Shower, could you confirm these desserts and prices?',...chosen.map(i=>qty[i.name]+' × '+i.name+(i.price?' (LKR '+i.price+' each)':''))]
    setDraft([...lines,...fields].join('\n'))
  }
  return <form id="order" className="order" onSubmit={prepare} onChange={()=>setDraft('')}>
    <small><i/>{cake?'Custom orders':'Dessert requests'}</small>
    <h2>{cake?'Plan your celebration':'Choose your treats'}</h2>
    {!cake && items.map(item=><div className="quantity" key={item.name}>
      <label>{item.name}<br/><span>{item.status}{item.price?' · LKR '+item.price:''}</span></label>
      <select id={"qty-"+item.name} disabled={item.status==='Sold out'} aria-label={'Quantity for '+item.name} value={qty[item.name]||0} onChange={e=>setQty(Object.assign(Object.create(null),qty,{[item.name]:Number(e.target.value)}))}>
        {Array.from({length:31},(_,n)=><option key={n}>{n}</option>)}
      </select>
    </div>)}
    {!cake && ready && <p>{chosen.every(i=>i.price)?'Subtotal LKR '+total.toLocaleString('en-US')+' before delivery':'Ask Shahma to confirm the total on WhatsApp.'}</p>}
    <div className="fields">
      {cake && <>
        <label>Occasion<select name="Occasion">{['Birthday','Wedding','Anniversary','Dessert table','Other'].map(o=><option key={o}>{o}</option>)}</select></label>
        <label>Weight or guest count<input name="Size" required pattern=".*\S.*" placeholder="2 kg or 20 guests" maxLength={60}/></label>
      </>}
      <label>Preferred date<input type="date" name="Date" required min={today}/></label>
      <label>Collection<select name="Collection" value={delivery} onChange={e=>setDelivery(e.target.value)}><option>Pickup in Kattankudy</option><option>Request delivery</option></select></label>
      {delivery==='Request delivery' && <label>Delivery area<input required name="Area" maxLength={80} pattern=".*\S.*"/></label>}
    </div>
    <label>{cake?'Flavours, colours and design':'Preferences or questions'}<textarea name="Notes" rows="3" placeholder="Optional" maxLength={350}/></label>
    <p>Shahma confirms availability, price and collection arrangements on WhatsApp.</p>
    {!draft ? <button className="pill" disabled={!ready}>{ready?'Review request':'Select a quantity to continue'}</button> :
      <div className="draft"><p>{draft}</p><a className="pill" href={whatsapp(draft)}>Continue to WhatsApp</a></div>}
  </form>
}
