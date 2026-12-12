import {build} from 'esbuild'
import {zipSync} from 'fflate'
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
// A self-contained edition for offline use. No remote requests or preinstalled libraries.
const mime={webp:'image/webp',ttf:'font/ttf',bin:'application/octet-stream'}
const read=path=>readFileSync(path,'utf8')
function inline(text){
  return text.replace(/(?:\.\.\/public\/|\.\/)art\/([\w-]+\.(webp|ttf|bin))/g,
    (_,name,ext)=>'data:'+mime[ext]+';base64,'+readFileSync('public/art/'+name).toString('base64'))
}
const bundled=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'esm',write:false,target:'es2022'})
const js=inline(bundled.outputFiles[0].text).replaceAll('</script','<\\/script')
const css=inline(read('src/style.css'))
const notes=read('public/three-license.txt')+'\n'+read('public/art/OFL.txt')
const html=inline(read('index.html').replace(/<link rel="preload".*?>/,''))
 .replace('<link rel="stylesheet" href="./src/style.css">',()=>'<style>'+css+'</style>')
 .replace('<script type="module" src="./src/main.js"></script>',()=>'<script type="module">'+js+'</script>')
 .replace('</body>',()=>'<!--\n'+notes.replaceAll('--','–')+'\n-->\n</body>')
writeFileSync('dist/ganhai.html',html)
const flat={}
for(const file of ['package.json','package-lock.json','index.html','README.md','vite.config.js']) flat[file]=readFileSync(file)
for(const folder of ['src','tools','test','public']){
 for(const ent of readdirSync(folder,{recursive:true,withFileTypes:true})){
   if(ent.isFile()){
     const key=ent.parentPath+'/'+ent.name
     flat[key.replaceAll('\\','/')]=readFileSync(key)
   }
 }
}
writeFileSync('dist/ganhai-source.zip',zipSync(flat))
