const http=require('node:http')
const fs=require('node:fs')
const {update}=require('./sync.cjs')
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',png:'image/png',webp:'image/webp',woff2:'font/woff2',mp4:'video/mp4'}
const server=http.createServer((req,res)=>{
 let path=req.url.split('?')[0]
 if(path==='/')path='/index.html'
 if(!/^\/(?:index\.html|style\.css|(?:data|snapshot|app)\.js|media\/[\w.-]+\.(?:png|webp|woff2|mp4))$/.test(path)){
  res.writeHead(404);res.end();return
 }
 fs.readFile('dist'+path,(err,body)=>{
  if(err){res.writeHead(404);res.end();return}
  res.writeHead(200,{'Content-Type':types[path.split('.').pop()],'Cache-Control':'no-cache'})
  res.end(body)
 })
})
async function cycle(){
 try{await update()}catch(e){console.error(e.message)}
 setTimeout(cycle,3600000)
}
server.listen(Number(process.env.PORT||4173),process.env.HOST||'127.0.0.1',()=>{
 console.log('EH FanatiK',server.address())
 cycle()
})
