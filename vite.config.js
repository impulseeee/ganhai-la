import {defineConfig} from 'vite'
export default defineConfig({
  build:{rollupOptions:{output:{manualChunks:{three:['three']}}}},
  preview:{allowedHosts:process.env.GAME_HOST?[process.env.GAME_HOST]:[]},
  server:{allowedHosts:process.env.GAME_HOST?[process.env.GAME_HOST]:[]},
  plugins:[{
    name:'game-downloads',
    configureServer(server){
      server.middlewares.use((req,res,next)=>{
        if(['/ganhai.html','/ganhai-source.zip'].includes(req.url))req.url='/dist'+req.url
        next()
      })
    }
  }]
})
