import {useState} from 'react'

const types={cake:'Cakes & events',dessert:'Desserts',class:'Classes',review:'Reviews',achievement:'Achievements'}
const blank={name:'',detail:'',price:'',status:'Hidden',featured:false,image:''}

async function localRequest(url,body,type='application/json'){
  const res=await fetch(url,{method:'POST',body,headers:{'Content-Type':type}})
  if(res.status===401) window.location.replace('/admin')
  if(!res.ok) throw Error(await res.text())
  return res.json()
}

export default function Admin({initial,revision,cloud,logout}){
  const request=cloud?.request??localRequest
  const [items,setItems]=useState(initial)
  const [rev,setRev]=useState(revision)
  const [type,setType]=useState('dessert')
  const [index,setIndex]=useState(null)
  const [draft,setDraft]=useState(blank)
  const [message,setMessage]=useState('')
  const [busy,setBusy]=useState(false)
  const change=fields=>setDraft({...draft,...fields})
  const award=type==='achievement'
  const review=type==='review', priced=type==='dessert'||type==='class'
  async function save(e){
    e.preventDefault()
    const file=e.target.elements.photo?.files[0]
    setBusy(true)
    try{
      const next=items.slice()
      let image=draft.image
      if(file){
        if(file.size>15000000)throw Error('Choose a photo under 15 MB.')
        const bitmap=await createImageBitmap(file)
        const canvas=document.createElement('canvas')
        const scale=Math.min(1,1920/Math.max(bitmap.width,bitmap.height))
        canvas.width=bitmap.width*scale
        canvas.height=bitmap.height*scale
        canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
        bitmap.close()
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.94))
        image=(await request('/upload',blob,'image/webp')).image
      }
      if(!review && (!award || draft.galleryOnly) && !image)throw Error('Choose a product photo.')
      next.splice(index<0?0:index,index<0?0:1,{...draft,type,image,name:draft.name.trim(),detail:draft.detail.trim()})
      const result=await request('/save',JSON.stringify({revision:rev,items:next}))
      setRev(result.revision)
      setItems(next)
      setIndex(null)
      setMessage('Saved. Refresh the shop to see changes.')
    }catch(error){setMessage(error.message)}
    finally{setBusy(false)}
  }
  function edit(i){
    setMessage('')
    setDraft(items[i]||blank)
    setIndex(i)
  }
  return <main className="wrap dashboard block">
    <div className="row"><small>Flour Shower · {cloud?'Admin':'Local admin'}</small>{cloud?<button className="link" onClick={logout}>Sign out</button>:<form method="post" action="/logout"><button className="link">Sign out</button></form>}</div><h1>Studio dashboard</h1>
    {index===null ? <>
      <div className="tabs">{Object.entries(types).map(([k,v])=><button key={k} aria-pressed={type===k} onClick={()=>{setType(k);setMessage('')}}>{v}</button>)}</div>
      <button className="pill" onClick={()=>edit(-1)}>+ Add {type}</button>
      {items.map((item,i)=>item.type===type && <div key={item.name} className="quantity">
        {item.image && <img style={award?{objectFit:'contain'}:undefined} width="65" height="70" src={item.image} alt=""/>}
        <div><strong>{item.name}</strong><br/>{item.year && item.year+' · '}{item.status} {item.galleryOnly && '· Gallery only'} {item.featured?'· This week':''} {item.price && '· LKR '+item.price}</div>
        <button className="link" onClick={()=>edit(i)}>Edit</button>
      </div>)}
      {!items.some(i=>i.type===type) && <p>No entries yet.</p>}
    </> : <form onSubmit={save}>
      {award && <>
        <label>Year (optional)<input inputMode="numeric" pattern="[0-9]{4}" maxLength={4} value={draft.year||''} onChange={e=>change({year:e.target.value})}/></label>
        <label><input type="checkbox" checked={!!draft.galleryOnly} onChange={e=>change({galleryOnly:e.target.checked})}/> Show only in the photo gallery</label>
        <label>Photo caption<input maxLength={250} value={draft.caption||''} onChange={e=>change({caption:e.target.value})}/></label>
        {draft.image && <><img style={{maxWidth:'100%',maxHeight:240}} src={draft.image} alt={draft.name}/><button type="button" className="link" onClick={()=>change({image:''})}>Remove photo</button></>}
        <p>Cover ID numbers and QR codes before uploading. Choose Hidden to remove an entry from Our story.</p>
      </>}
      <label>{review?'Customer display name':'Name'}<input required maxLength={90} value={draft.name} onChange={e=>change({name:e.target.value})}/></label>
      <label>{review?'Approved quote':award?'Description':'Description, ingredients or class schedule'}<textarea required={review} maxLength={500} value={draft.detail} onChange={e=>change({detail:e.target.value})}/></label>
      {!review && <label>Photo {draft.image?'(leave blank to keep current)':award && !draft.galleryOnly?'(optional)':''}<input name="photo" type="file" accept="image/png,image/jpeg,image/webp"/></label>}
      {priced && <label>Price in LKR (optional)<input type="number" min="1" max="10000000" value={draft.price} onChange={e=>change({price:e.target.value})}/></label>}
      <label>Status<select value={draft.status} onChange={e=>change({status:e.target.value})}>{(priced?['Hidden','Enquiry','Available','Sold out']:['Hidden','Published']).map(v=><option key={v}>{v}</option>)}</select></label>
      {type==='dessert' && <label><input type="checkbox" checked={draft.featured} onChange={e=>change({featured:e.target.checked})}/> Feature this week on the homepage</label>}
      {review && draft.status==='Published' && <label><input required type="checkbox"/> Customer approved publication</label>}
      <div className="actions"><button className="pill" disabled={busy}>Save changes</button><button type="button" disabled={busy} onClick={()=>{setIndex(null);setMessage('')}}>Cancel</button></div>
    </form>}
    <p role="status">{message}</p>
  </main>
}
