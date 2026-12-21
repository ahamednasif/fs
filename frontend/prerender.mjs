import { build } from 'vite'
import { mkdir,readFile,writeFile } from 'node:fs/promises'
await build({build:{ssr:'src/App.jsx',outDir:'.server'}})
const template=await readFile('dist/index.html','utf8')
const style=template.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/)
const css=await readFile('dist'+style[1],'utf8')
await writeFile('.server/template.html',template.replace(style[0],()=>'<style>'+css+'</style>'))
const {render,pages}=await import('./render.mjs')
const online=process.argv.includes('--cloud')
for(const path of Object.keys(pages)){
  if(path==='/admin'){
    if(online){
      await mkdir('dist/admin',{recursive:true})
      await writeFile('dist/admin/index.html',template.replace('</head>','<meta name="robots" content="noindex"></head>'))
    }
    continue
  }
  const dir='dist'+path
  await mkdir(dir,{recursive:true})
  await writeFile(dir+'/index.html',render(path,online?[]:undefined))
}
