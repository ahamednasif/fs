import { build } from 'vite'
import { mkdir,readFile,writeFile } from 'node:fs/promises'
await build({build:{ssr:'src/App.jsx',outDir:'.server'}})
const template=await readFile('dist/index.html','utf8')
// Serve CSS as a same-origin asset so production can block inline styles.
await writeFile('.server/template.html',template)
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
