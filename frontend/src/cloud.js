import {createClient} from '@supabase/supabase-js'

export function connect(admin){
  const client=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,{
    auth:{persistSession:admin,storage:sessionStorage,detectSessionInUrl:admin,autoRefreshToken:admin}
  })
  const bucket=client.storage.from('flour-images')
  const originals=new Map()
  async function resolve(image){
    if(!image?.startsWith('storage:'))return image
    const {data,error}=await bucket.createSignedUrl(image.slice(8),3600)
    if(error){
      if(admin)throw error
      return ''
    }
    originals.set(data.signedUrl,image)
    return data.signedUrl
  }
  async function read(){
    const {data,error}=await client.from('fs_catalog').select('revision,items')
      .eq('audience',admin?'admin':'shop').single()
    if(error)throw Error('Catalogue unavailable. Check your access and try again.')
    const items=await Promise.all(data.items.map(async item=>({...item,image:await resolve(item.image)})))
    return {items,revision:data.revision}
  }
  async function request(path,body){
    if(path==='/upload'){
      if(!body || body.size>5242880)throw Error('Choose a smaller photo.')
      const name=crypto.randomUUID()+'.webp'
      const {error}=await bucket.upload(name,body,{contentType:'image/webp'})
      if(error)throw error
      return {image:await resolve('storage:'+name)}
    }
    const {revision,items}=JSON.parse(body)
    const entries=items.map(item=>({...item,image:originals.get(item.image)??item.image}))
    const {data,error}=await client.rpc('fs_save',{expected:revision,entries})
    if(error)throw error
    return {revision:data}
  }
  return {auth:client.auth,read,request,
    beginEmail:()=>client.rpc('fs_begin_email'),
    finishEmail:proof=>client.rpc('fs_finish_email',{proof})
  }
}
