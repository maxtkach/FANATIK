// Hero jersey WebGL mesh (source-pixel coordinates)
const jerseyScene=(()=>{
 const W=1882,H=836,period=8000
 const edge=[[0,1177,1498],[6,1174,1503],[26,1155,1518],[43,1123,1546],[50,1100,1573],[82,974,1707],[104,902,1778],[133,843,1826],[170,808,1857],[209,775,W],[233,756,W],[275,731,W],[313,707,W],[350,680,W],[383,650,W],[419,626,W],[461,599,W],[513,576,W],[565,552,W],[617,518,W],[671,480,W],[742,426,W],[777,375,W],[836,321,W]]
 function mesh(){
  const vertices=[],indices=[],cols=188,rows=140
  for(let j=0;j<=rows;j++){
   const y=H*j/rows,k=Math.max(1,edge.findIndex(r=>r[0]>=y))
   const a=edge[k-1],b=edge[k],mix=n=>a[n]+(b[n]-a[n])*(y-a[0])/(b[0]-a[0])
   const left=mix(1),right=mix(2)
   for(let i=0;i<=cols;i++){
    const x=i<60?left*i/60:i<=172?left+(right-left)*(i-60)/112:right+(W-right)*(i-172)/16
    vertices.push(x,y,Math.min(x-left,right-x))
    if(i&&j){
     const n=j*(cols+1)+i
     indices.push(n-cols-2,n-cols-1,n,n-cols-2,n,n-1)
    }
   }
  }
  return [new Float32Array(vertices),new Uint16Array(indices)]
 }
 const vs=`
 attribute vec3 point;
 uniform vec3 hand, wave;
 uniform vec2 trail;
 uniform float phase;
 varying vec2 uv;
 varying float shade;
 varying float outside;
 varying vec2 air;
 const vec2 size=vec2(1882.,836.);
 // Cloth wave displacement (stiffer around chest patch & collar)
 vec3 surface(vec2 p){
  float x=p.x,y=p.y;
  float patch=smoothstep(250.,390.,length(p-vec2(1331.,472.)));
  float flex=patch*smoothstep(58.,800.,y);
  float angle=x*.011+y*.008+phase;
  float sway=sin(angle);
  float fold=sin(x*.018+y*.021+phase*2.+.55*sway);
  float ripple=sin(x*.029+y*.042+3.*phase);
  float depth=flex*(30.*sway+10.*fold+2.*ripple);
  vec2 shift=vec2(14.*sway+4.*fold,10.*cos(angle)+4.*fold+1.6*ripple)*flex;
  shift*=smoothstep(0.,85.,min(1882.-x,836.-y));
  vec2 projection=(p-vec2(1331.,472.))*depth/3200.;
  return vec3(p+shift+projection*smoothstep(0.,100.,min(1882.-x,836.-y)),depth);
 }
 void main(){
  vec2 p=point.xy;
  outside=-point.z;
  uv=p/size;
  vec3 v=surface(p);
  vec3 dx=surface(p+vec2(2.,0.))-v,dy=surface(p+vec2(0.,2.))-v;
  vec3 normal=normalize(cross(dx,dy));
  float light=dot(normal,normalize(vec3(-.25,-.8,.65)));
  float sheen=pow(max(0.,dot(normal,normalize(vec3(-.12,-.36,1.)))),12.);
  float sweep=sin(phase+p.x*.004+p.y*.002);
  shade=1.+.62*(light-.613)+.24*(sheen-.45)+.062*sweep;
  // Pointer wake & airflow offset
  vec2 delta=p-hand.xy;
  vec2 wake=p-trail;
  float focus=exp(-dot(delta,delta)/34000.)*hand.z;
  float drag=exp(-dot(wake,wake)/58000.)*hand.z;
  vec2 flow=hand.xy-trail;
  flow/=1.+length(flow)/130.;
  vec2 radial=p-wave.xy;
  float radius=length(radial);
  float ring=(radius-wave.z*455.)/90.;
  float impact=exp(-ring*ring)*(1.-smoothstep(.2,1.55,wave.z));
  vec2 push=radial/max(1.,radius)*impact;
  air=(delta*.43+vec2(-delta.y,delta.x)*.32)*focus
      +drag*flow*.55+push*46.;
  // Chest patch rigidity & cloth highlight
  float cloth=smoothstep(250.,350.,distance(p,vec2(1331.,472.)));
  float shine=exp(-pow(abs(delta.x+.42*delta.y)/85.,2.));
  shade+=mix(.095,.72,cloth)*(focus*(.32+.68*shine)+impact*.62);
  vec2 tug=drag*flow*.085+push*10.;
  v.xy+=tug*cloth*smoothstep(0.,80.,min(min(p.y,836.-p.y),min(p.x,1882.-p.x)));
  vec2 pos=mix(v.xy,p,smoothstep(0.,115.,outside));
  gl_Position=vec4(pos/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
 }`
 const fs=`
 precision highp float;
 uniform sampler2D photo,noiseMap;
 uniform float phase;
 varying vec2 uv;
 varying float shade;
 varying float outside;
 varying vec2 air;
 vec2 noise(vec2 p){return texture2D(noiseMap,p).rg-.5;}
 void main(){
  vec3 base=texture2D(photo,uv).rgb;
  if(outside<=0.){
   gl_FragColor=vec4(base*shade,1.);
   return;
  }
  vec2 pos=uv*vec2(2.25,1.);
  vec2 orbit=vec2(cos(phase),sin(phase));
  vec2 eddy=noise(pos*.038+orbit*.0055);
  vec2 curl=noise(pos*.088+eddy*.006+orbit.yx*.004);
  float mask=smoothstep(8.,95.,outside);
  vec2 d=(eddy*.062+curl*.024)*vec2(.444,1.);
  // Two-phase seamless smoke advection
  float a=fract(phase/6.2831853),b=fract(a+.5);
  vec2 drift=vec2(.037,.135);
  // Clamp displacement near edge
  float limit=max(0.,outside-18.)*.56;
  vec2 gust=air*min(1.,limit/max(1.,length(air)));
  vec2 offset=uv+mask*(d-gust/vec2(1882.,836.));
  vec3 plumeA=texture2D(photo,offset+mask*(a-.5)*drift).rgb;
  vec3 plumeB=texture2D(photo,offset+mask*(b-.5)*drift).rgb;
  vec3 plume=mix(plumeA,plumeB,.5+.5*cos(phase));
  gl_FragColor=vec4(mix(base,plume*(1.+eddy.x*.42),mask),1.);
 }`
 let canvas,gl,program,phase,visible=false,paused=true,ready=false,elapsed=0,last=0,raf=0
 // Pointer coordinates mapped to image pixels
 const cursor={x:0,y:0,tx:0,ty:0,trailX:0,trailY:0,strength:0,inside:false}
 const tap={x:0,y:0,age:2}
 let hand,trail,wave
 function leave(){cursor.inside=false}
 function pointAt(e){
  if(paused||!ready||!e.isPrimary||e.target.closest('button,a'))return leave()
  const box=canvas.getBoundingClientRect()
  const x=e.clientX-box.left,y=e.clientY-box.top
  if(x<0||x>box.width||y<0||y>box.height)return leave()
  const scale=Math.max(box.width/W,box.height/H)
  const [ox,oy]=getComputedStyle(canvas).objectPosition.split(' ').map(s=>parseFloat(s)/100)
  const c=cursor
  c.tx=(x+(W*scale-box.width)*ox)/scale
  c.ty=(y+(H*scale-box.height)*oy)/scale
  if(!c.inside){
   c.x=c.trailX=c.tx;c.y=c.trailY=c.ty;c.strength=0
  }
  c.inside=true
  if(e.type==='pointerdown'&&e.button===0){
   tap.x=c.tx;tap.y=c.ty;tap.age=0
  }
 }
 function advance(dt){
  const c=cursor
  const follow=1-Math.exp(-dt/65),lag=1-Math.exp(-dt/235)
  c.x+=(c.tx-c.x)*follow;c.y+=(c.ty-c.y)*follow
  c.trailX+=(c.x-c.trailX)*lag;c.trailY+=(c.y-c.trailY)*lag
  c.strength+=((c.inside?1:0)-c.strength)*(c.inside?follow:lag)
  if(c.strength<.001&&!c.inside)c.strength=0
  tap.age=Math.min(2,tap.age+dt/1000)
 }
 function bindInput(){
  const hero=document.querySelector('#hero')
  for(const name of ['pointermove','pointerdown'])hero.addEventListener(name,pointAt,{passive:true})
  for(const name of ['pointerleave','pointercancel'])hero.addEventListener(name,leave)
  hero.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')leave()})
  window.addEventListener('blur',leave)
  window.addEventListener('scroll',leave,{passive:true})
 }
 function compile(type,src){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 function texture(unit,wrap){
  gl.activeTexture(gl.TEXTURE0+unit)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,wrap)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 }
 let count
 function prepare(image){
  program=gl.createProgram()
  compile(gl.VERTEX_SHADER,vs);compile(gl.FRAGMENT_SHADER,fs)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const [points,faces]=mesh()
  count=faces.length
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW)
  const id=gl.getAttribLocation(program,'point')
  gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,3,gl.FLOAT,false,0,0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,faces,gl.STATIC_DRAW)
  texture(0,gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  texture(1,gl.REPEAT)
  let seed=31
  const noise=Uint8Array.from({length:256*256*4},()=> (seed=seed*16807%2147483647)%256)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,256,256,0,gl.RGBA,gl.UNSIGNED_BYTE,noise)
  gl.uniform1i(gl.getUniformLocation(program,'noiseMap'),1)
  phase=gl.getUniformLocation(program,'phase')
  hand=gl.getUniformLocation(program,'hand')
  wave=gl.getUniformLocation(program,'wave')
  trail=gl.getUniformLocation(program,'trail')
  ready=true
  draw();resume()
 }
 function draw(){
  gl.uniform3f(hand,cursor.x,cursor.y,cursor.strength)
  gl.uniform2f(trail,cursor.trailX,cursor.trailY)
  gl.uniform3f(wave,tap.x,tap.y,tap.age)
  gl.uniform1f(phase,(elapsed%period)/period*2*Math.PI)
  gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
  canvas.style.visibility='visible'
 }
 function tick(now){
  if(!last||now-last>=31){
   const dt=last?Math.min(now-last,100):0
   advance(dt)
   elapsed=(elapsed+dt)%period
   last=now;draw()
  }
  raf=requestAnimationFrame(tick)
 }
 function resume(){
  cancelAnimationFrame(raf);last=0
  if(paused||!visible||document.hidden){leave();cursor.strength=0;tap.age=2}
  if(ready&&visible&&!paused&&!document.hidden)raf=requestAnimationFrame(tick)
 }
 function init(){
  canvas=document.createElement('canvas')
  canvas.setAttribute('aria-hidden','true')
  canvas.style.visibility='hidden'
  const scale=matchMedia('(max-width:700px)').matches ? .72 : 1
  canvas.width=Math.round(W*scale);canvas.height=Math.round(H*scale)
  gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'})
  if(!gl)return
  bindInput()
  const img=new Image()
  img.onload=()=>{try{prepare(img)}catch(err){console.warn('Jersey poster fallback',err)}}
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();ready=false;canvas.style.visibility='hidden';resume()})
  canvas.addEventListener('webglcontextrestored',()=>prepare(img))
  if(location.protocol==='file:'){
   const source=document.createElement('script')
   source.src='media/local-jersey.js'
   source.onload=()=>{img.src=window.jerseyPhoto;delete window.jerseyPhoto}
   document.head.append(source)
  }else img.src='media/jersey.webp'
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;resume()}).observe(document.querySelector('#hero'))
  document.addEventListener('visibilitychange',resume)
 }
 return function(stop){
  paused=stop
  if(!canvas&&!paused)init()
  if(!gl)return
  if(!canvas.isConnected){
   document.querySelector('.frame').append(canvas)
   if(ready)draw()
  }
  resume()
 }
})()


;
const $=q=>document.querySelector(q)
let en=false
try {en=localStorage.lang==='en'} catch {}
const t=(de,english)=>en?english:de
const paths={
 arrow:'M4 12h16m-7-7 7 7-7 7',up:'M5 19 19 5M6 5h13v13',
 cal:'M5 5h14q2 0 2 2v13H3V7q0-2 2-2M7 3v4m10-4v4M3 10h18M7 14h1m4 0h1m4 0h.1M7 17h1m4 0h1',
 menu:'M2 7h20M2 16h20',close:'M5 5l14 14M5 19 19 5',
 globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
 pause:'M9 6v12m6-12v12',play:'M7 4v16l12-8Z'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
const logo='<img class="logo" src="media/logo.png" alt="">'
const link=(url,label)=>'<a class="out" target="_blank" rel="noopener" href="'+url+'">'+label+icon('up')+'</a>'
const map=v=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent((v===2||v===6?venues[v]:'Attemsgasse 1, 1220')+', Wien')
const date=g=>new Date(g.date+'T12:00:00Z').toLocaleDateString(en?'en-GB':'de-AT',{weekday:'short',day:'2-digit',month:'short',year:'numeric',timeZone:'Europe/Vienna'})
function feature(nav){
 const today=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Vienna'})
 const g=games.find(g=>!g.finished&&g.date>=today)
 $('#next').innerHTML=g?`<button class="feature" data-game="${g.index}">
 <span class="league"><b>${t('Nächstes Spiel','Next game')}</b><small>${leagues[g.league]}</small></span>
 <span class="pair">${g.teams.map(x=>'<span>'+(gameBadge(x))+x+'</span>').join('<em>VS</em>')}</span>
 <span class="where"><span class="faceoff"><time datetime="${g.date}">${date(g).replace(/[,.]/g,'')}</time><b>${g.time||'TBA'}</b></span>
 <small><svg class="rink" aria-hidden="true" viewBox="0 0 36 20"><rect x="1" y="1" width="34" height="18" rx="7"/><path d="M11 1v18M25 1v18M18 1v18"/><circle cx="18" cy="10" r="3.5"/></svg>${g.location||'TBA'}</small></span>
 <svg class="advance" aria-hidden="true" viewBox="0 0 40 30"><path d="M8 3h7l8 12-15 12H0l15-12Z"/><path d="M23 3h8l8 12-15 12h-8l15-12Z"/></svg></button>`:link(teamApp+'events?_list=v1',nav.games)
}
const original=games.slice()
function applySnapshot(){
 const list=[]
 for(let i=0;i<2;i++){
  const source=window.seasonData?.[i]
  if(source)standings[i]=source.rows
  const fixtures=source?.games||original.filter(g=>g.league===i).map(g=>({...g,location:venues[g.venue],finished:!!g.periods}))
  for(const g of fixtures){
   const old=original.find(x=>x.url===g.url&&x.time===g.time)
   list.push({...g,league:i,periods:old?.periods})
  }
 }
 list.sort((a,b)=>a.finished!==b.finished?Number(a.finished)-Number(b.finished):(a.date+a.time).localeCompare(b.date+b.time)*(a.finished?-1:1))
 games.splice(0,games.length,...list.map((g,index)=>({...g,index})))
}
applySnapshot()
function checked(i){
 const stampISO=window.seasonData?.[i]?.checked
 return leagues[i]+' · '+(stampISO?new Date(stampISO).toLocaleString(en?'en-GB':'de-AT',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Vienna'}):stamp())
}
const heading=(label,name)=>'<div class="eyebrow">'+label+'</div><h2>'+name+'</h2>'
let results=0,league=-1,allGames=false,division=0,pos=0,allPlayers=false,search=''
const motionPreference=matchMedia('(prefers-reduced-motion: reduce)')
let paused=motionPreference.matches
motionPreference.addEventListener('change',e=>{paused=e.matches;motion()})
const rinkLine='<div class="rink-line" aria-hidden="true"><i></i></div>'
function film(key){
 return films[key]?'<video muted loop playsinline preload="none" src="'+films[key]+'"></video>':''
}
const positions=()=>[t('Alle','All'),t('Tor','Goalies'),t('Verteidigung','Defence'),t('Sturm','Forwards')]
const tabs=(items,key,active)=>'<div class="tabs">'+items.map((s,i)=>'<button data-'+key+'="'+i+'" aria-pressed="'+(active===i)+'">'+s+'</button>').join('')+'</div>'
const honours=[
 ['2014/15','EAHL',1,'Unser erster Meistertitel.','Our first championship.'],
 ['2016/17','EAHL',1,'Zum zweiten Mal Meister der EAHL.','Our second EAHL championship.'],
 ['2018/19','EAHL',1,'EH FanatiK I holt den dritten Titel.','EH FanatiK I take their third title.'],
 ['2019/20','EAHL',2,'Zum ersten Mal gewinnen beide Teams in derselben Saison.','Both teams win their divisions in the same season for the first time.'],
 ['2021/22','VEW',2,'Zwei Teams, zwei Titel. Auch in der VEW gelingt das Double.','Two teams, two titles. FanatiK repeat the double in the VEW.'],
 ['2023/24','VEW',1,'Der Auftakt zu drei Meisterschaften in Folge.','The first of three consecutive championships.'],
 ['2024/25','VEW',1,'Wir verteidigen den Titel in der Division A.','We defend our Division A title.'],
 ['2025/26','VEW',1,'Dritter Titel in Folge. Der zehnte für den Verein.','Three in a row. Our tenth club title.']
]
let seasonIndex=honours.length-1
function championshipHall(){
 return `<div class="history">
 <div class="rafters"><div class="history-copy">
 <div class="eyebrow">${t('Verein · Wien seit 2011','Club · Vienna since 2011')}</div>
 <h2><span>10</span> ${t('Meistertitel','Titles')}</h2>
 <div class="honour-stat"><span>8× Division A</span><span>2× Division B</span></div>
 <div class="moment" aria-live="polite"></div></div>
 <div class="flag-stage" aria-hidden="true"></div></div>
 <div class="year-line" role="group" aria-label="${t('Meistersaison wählen','Choose a championship season')}">
 ${honours.map(([season,league,count],i)=>`<button data-season="${i}" aria-label="${season} · ${league} · Division ${count===2?'A + B':'A'}"><span aria-hidden="true">${'★'.repeat(count)}</span>${season}</button>`).join('')}
 </div></div>`
}
function selectSeason(index,focus=false){
 seasonIndex=(index+honours.length)%honours.length
 const [year,league,count,de,english]=honours[seasonIndex]
 const stage=$('.flag-stage')
 stage.classList.toggle('double',count===2)
 stage.innerHTML=['A','B'].slice(0,count).map((div,i)=>`<div class="pennant">
 <div class="silk"><div class="embroidery">
 <span>${league} · DIVISION ${div}</span>${logo}
 <b>${t('MEISTER','CHAMPIONS')}</b>
 <strong>${year}</strong>
 <em>EH FANATIK${i?' II':count===2||seasonIndex===2?' I':''}</em>
 </div></div></div>`).join('')
 $('.moment').innerHTML=`<div><strong>${year}</strong><b>${league} · ${count===2?'A + B':'A'}</b></div><p>${en?english:de}</p>`
 document.querySelectorAll('[data-season]').forEach((btn,i)=>{
  btn.setAttribute('aria-pressed',String(i===seasonIndex))
  if(focus&&i===seasonIndex)btn.focus({preventScroll:true})
 })
}
function wireHall(){
 selectSeason(seasonIndex)
 const hall=$('.history')
 wireHall.observer?.disconnect()
 const observer=new IntersectionObserver(([entry])=>{
  hall.classList.toggle('on-ice',entry.isIntersecting)
 })
 observer.observe(hall.querySelector('.flag-stage'))
 wireHall.observer=observer
 hall.onclick=e=>{
  const button=e.target.closest('[data-season]')
  if(button&&+button.dataset.season!==seasonIndex)selectSeason(+button.dataset.season)
 }
 hall.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault()
  selectSeason(e.key==='Home'?0:e.key==='End'?honours.length-1:seasonIndex+(e.key==='ArrowRight'?1:-1),true)
 }
 swipe($('.flag-stage'),step=>selectSeason(seasonIndex+step))
}
const sponsors=[
 ['David Lichttechnik','Elektrotechnik & Beleuchtung','Electrical & lighting services','http://www.davidlicht.at'],
 ['Car-Rep Rossmann','Karosserie, Lack & Glas','Bodywork, paint & glass','https://car-rep.at/'],
 ['falk:woodwork','Holzbau & Baustoffe','Timber construction & materials','https://www.woodshop.at'],
 ['G&K Reisen','Busvermietung & Gruppenreisen','Coach hire & group travel','https://www.gkreisen.at/']
]
let sponsorIndex=0
function partners(){
 const section=$('#partners')
 section.innerHTML=`<div class="partner-menu">
 ${heading(t('Sponsoren','Sponsors'),t('Unsere Partner','Our partners'))}
 <div class="partner-list" role="group" aria-label="${t('Partner wählen','Select partner')}">
 ${sponsors.map(([name,de,english],i)=>`<button data-brand="${i}" aria-controls="boards">
 <span class="brand-number">0${i+1}</span><span><strong>${name}</strong><small>${en?english:de}</small></span>${i===2?'<em>−5%</em>':''}</button>`).join('')}
 </div></div>
 <div id="boards"><div class="rink-view">
 <div class="rink-layer">
 <img class="arena-plate" src="media/boards.webp" alt="" loading="lazy">
 <div class="ads">${sponsors.map(([name],i)=>`<div class="ad"><img src="media/s${i}.webp" loading="lazy" alt="${name}"><img class="reflection" src="media/s${i}.webp" loading="lazy" alt=""></div>`).join('')}</div>
 </div></div>
 <div class="board-foot">
 <div class="brand-url" aria-live="polite"></div>
 <div class="board-arrows"><button data-shift="-1" aria-label="${t('Vorheriger Partner','Previous partner')}">${icon('arrow')}</button><button data-shift="1" aria-label="${t('Nächster Partner','Next partner')}">${icon('arrow')}</button></div>
 </div></div>`
 const stage=section.querySelector('.rink-view')
 const choices=[...section.querySelectorAll('[data-brand]')]
 function select(n,focus=false){
  sponsorIndex=(n+sponsors.length)%sponsors.length
  const [name,,,url]=sponsors[sponsorIndex]
  choices.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===sponsorIndex)))
  if(focus)choices[sponsorIndex].focus({preventScroll:true})
  section.querySelectorAll('.ad').forEach((el,i)=>{
   el.setAttribute('aria-hidden',String(i!==sponsorIndex))
   el.style.transform='translateX('+((i-sponsorIndex)*100)+'%)'
  })
  const domain=new URL(url).hostname.replace(/^www\./,'')
  section.querySelector('.brand-url').innerHTML=link(url,domain)+(sponsorIndex===2?`<button id="promo" aria-live="polite">D7XVGECB · ${t('Kopieren','Copy')}</button>`:'')
 }
 select(sponsorIndex)
 section.onclick=e=>{
  const button=e.target.closest('button')
  if(!button)return
  if(button.dataset.brand!=null)select(+button.dataset.brand)
  if(button.dataset.shift)select(sponsorIndex+Number(button.dataset.shift))
 }
 section.querySelector('.partner-list').onkeydown=e=>{
  if(!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault()
  select(e.key==='Home'?0:e.key==='End'?sponsors.length-1:sponsorIndex+(['ArrowUp','ArrowLeft'].includes(e.key)?-1:1),true)
 }
 swipe(section,step=>select(sponsorIndex+step))
 stage.onpointermove=e=>{
  if(e.pointerType!=='mouse'||paused)return
  const box=stage.getBoundingClientRect()
  stage.style.setProperty('--glow',(e.clientX-box.left)/box.width*100+'%')
 }
}
function swipe(surface,move){
 let start
 surface.onpointerdown=e=>{
  start=e.pointerType==='touch'&&e.isPrimary&&!e.target.closest('a,button')?e:null
 }
 surface.onpointercancel=()=>start=null
 surface.onpointerup=e=>{
  const from=start
  start=null
  if(!from||e.pointerId!==from.pointerId)return
  const dx=from.clientX-e.clientX,dy=from.clientY-e.clientY
  if(Math.abs(dx)>44&&Math.abs(dx)>1.5*Math.abs(dy))move(Math.sign(dx))
 }
}
function finale(nav){
 const end=$('#contact')
 const top=t('Nach oben','Back to top')
 const manager=roster.find(p=>p.number==='15')
 end.innerHTML=`
 <section class="locker" aria-labelledby="contact-title">
  <div class="locker-photo" aria-hidden="true"><img src="media/locker.webp" loading="lazy" alt=""><div class="locker-light"></div></div>
  <div class="contact-copy">
   <div class="eyebrow">${t('Vereinsmanagement','Club management')}</div>
   <h2 id="contact-title">${nav.contact}<span>.</span></h2>
   <div class="manager"><img src="media/15.webp" alt="" loading="lazy"><div><strong>${manager.name}</strong><small>EH FanatiK <i>/</i> #15</small></div></div>
   <address>
    <a href="mailto:h.windholz@gmx.at"><span>${t('E-Mail','Email')}</span>h.windholz@gmx.at ${icon('up')}</a>
    <a href="tel:+436642504967"><span>${t('Telefon','Phone')}</span>+43 664 2504967 ${icon('up')}</a>
   </address>
  </div>
 </section>
 <div class="end-zone">
  <div class="end-brand">
   <div class="end-name">EH FANATIK</div>
   <a class="end-puck" href="#top" aria-label="${top}">
    <span class="puck-face">${logo}</span>
    <span class="top-label">${top} ${icon('arrow')}</span>
   </a>
  </div>
  <div class="end-bar"><span>© EH FanatiK <i>/</i> 1220 ${t('Wien, Österreich','Vienna, Austria')}</span>
  <div>${link(teamApp,'Team App')}${link(vew+'teams/div/10?season=5','VEW')}${link(wehv+'tabelle/','WEHV')}</div>
  </div>
 </div>`
 finale.observer?.disconnect()
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   entry.target.classList.add('arrived')
   observer.unobserve(entry.target)
  }
 },{threshold:.15})
 observer.observe(end.querySelector('.locker'))
 observer.observe(end.querySelector('.end-zone'))
 finale.observer=observer
 const locker=end.querySelector('.locker')
 locker.onpointermove=e=>{
  if(paused||e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const box=locker.getBoundingClientRect()
  locker.style.setProperty('--beam',Math.max(58,Math.min(89,100*(e.clientX-box.left)/box.width))+'%')
 }
 locker.onpointerleave=()=>locker.style.removeProperty('--beam')
}
function render(){
 document.documentElement.lang=en?'en':'de-AT'
 document.title='EH FanatiK — '+t('Eishockey Wien','Vienna Ice Hockey')+' · 2026/27'
 const nav={games:t('Spielplan','Schedule'),table:t('Tabelle','Standings'),team:'Team',club:t('Verein','Club'),partners:t('Partner','Partners'),contact:t('Kontakt','Contact')}
 $('header').innerHTML=`<a href="#top" class="brand">${logo} EH FANATIK</a><nav id="navigation">${Object.entries(nav).map(([id,title])=>'<a href="#'+id+'">'+title+'</a>').join('')}</nav><div class="lang">${icon('globe')}<button data-lang="de" aria-pressed="${!en}">DE</button> / <button data-lang="en" aria-pressed="${en}">EN</button></div><button id="menu" aria-controls="navigation" aria-label="${t('Menü','Menu')}" aria-expanded="false">${icon('menu')}</button><div class="menu-shade" aria-hidden="true"></div>`
 $('#hero').innerHTML=`<div class="frame"><img src="media/jersey.webp" alt="" fetchpriority="high">${film('hero')}</div>
 <div class="intro"><div class="eyebrow">${t('Wien, Österreich','Vienna, Austria')} <i></i> ${t('Seit','Est.')} 2011</div>
 <h1><span>EH</span> FANATIK</h1>
 <div class="claim"><b>3<span>×</span></b><div><strong>${t("Meister in Folge","Consecutive titles")}</strong><small>VEW Division A</small></div></div>
 <div class="actions"><a class="cta" href="#games">${nav.games}</a><a href="#team">${t('Unser Team','Our team')}</a></div></div>
 <button class="circle" id="motion"></button>`
 feature(nav);schedule();table()
 $('#team').innerHTML=rinkLine+film('team')+heading(t('Kader','Roster')+' 2026/27',t('Unser Team','Our team'))+'<div class="controls"><div id="positions"></div><input type="search" aria-label="'+t('Spielersuche','Find player')+'" placeholder="'+t('Name oder Nummer','Name or number')+'"></div><div id="players"></div>'
 $('input').value=search
 $('input').enterKeyHint='search'
 $('input').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)e.target.blur()}
 $('input').oninput=e=>{search=e.target.value;allPlayers=false;players()}
 players()
 $('#club').innerHTML=film('club')+championshipHall()+`
 <p>${t('Wir spielen in der VEW Division A und der Wiener Landesliga 3. Seit 2011 ist Wien unser Zuhause. Auf eigenem Eis tragen wir Schwarz, auswärts Weiß und als dritte Farbe Grün.','We play in VEW Division A and Wiener Landesliga 3. Vienna has been our home since 2011. We wear black at home, white on the road and green as our third kit.')}</p>
 <details><summary>${t('Alle Meisterschaften','All championships')}</summary>
 <p>EAHL · Division A — 2014/15, 2016/17, 2018/19, 2019/20<br>VEW · Division A — 2021/22, 2023/24, 2024/25, 2025/26<br>EH FanatiK II · Division B — EAHL 2019/20, VEW 2021/22</p>${link('https://www.ve-w.at/?page_id=27',t('Ligageschichte','League history'))}</details>
 <details><summary>${t('Trainer & Verein','Coaching & staff')}</summary>
 <img loading="lazy" class="coach" alt="Michael Ban" src="media/coach.webp"><p>Head Coach · Michael Ban<br>Management · Herbert Windholz<br>${t('Assistenzkapitäne','Alternate captains')} · Christian Sumer, Felix Zoufal<br>${t('Spielerbetreuung','Player support')} · Andreas Krebs<br>Equipment · Wolfgang Nickel<br>${t('Ehrenmitglieder','Honorary members')} · Olivia Zoufal, Andreas Souhrada #2 (in memoriam)</p>${link(teamApp+'player_profiles?_list=v1',t('Ewige Spielerliste','All-time roster'))}</details>
 <details><summary>${t('Spielstätten','Venues')}</summary>${[1,2,6].map(v=>link(map(v),v===1?'Steffl Arena / neuro.io arena · Attemsgasse 1, 1220 Wien':venues[v])).join('<br>')}</details>`
 wireHall()
 partners()
 motion()
 finale(nav)
}
// Pause background videos when off-screen or hidden
const videoVisibility=new IntersectionObserver(entries=>{
 for(const entry of entries){
  const v=entry.target
  if(!v.isConnected)continue
  if(!entry.isIntersecting||document.hidden||paused){v.pause();continue}
  v.muted=true
  v.play().catch(error=>{if(error.name!=='AbortError')v.hidden=true})
 }
})
function syncFilms(){
 videoVisibility.disconnect()
 for(const v of document.querySelectorAll('video')){
  if(paused||document.hidden)v.pause()
  else videoVisibility.observe(v)
 }
}
document.addEventListener('visibilitychange',syncFilms)
function motion(){
 table.motion?.()
 if(!films.hero)jerseyScene(paused)
 document.body.classList.toggle('paused',paused)
 $('#motion').innerHTML=icon(paused?'play':'pause')
 $('#motion').setAttribute('aria-label',paused?t('Bewegung starten','Play motion'):t('Bewegung anhalten','Pause motion'))
 syncFilms()
}
function gameBadge(name){
 const src=name==='EH FanatiK'?'media/logo.png':clubBadges[name]|| (name==='Wiener Heizbären'?clubBadges['Wiener Heizbären Hockey Club']:'')
 return src?'<img alt="" src="'+src+'">':''
}
function fixtureDate(g){
 const d=new Date(g.date+'T12:00Z')
 const part=field=>d.toLocaleDateString(en?'en-GB':'de-AT',{[field]:'short',timeZone:'Europe/Vienna'}).replace(/\./g,'')
 return `<time class="stub-date" datetime="${g.date}"><b>${g.date.slice(-2)}</b><span>${part('weekday')}<strong>${part('month')}</strong></span></time>`
}
function gameScore(g){
 if(!g.finished)return `<b class="clock-face">${g.time||t('Offen','TBA')}</b>`
 const [home,away]=g.time.split(':')
 return `<b class="clock-face final-score"><span class="${+home>+away?'winner':''}">${home}</span><i>:</i><span class="${+away>+home?'winner':''}">${away}</span></b>`
}
function side(name){
 return `<span class="game-side">${gameBadge(name)}<strong>${name}</strong></span>`
}
function ticket(g,i){
 return `<button class="row" data-game="${g.index}" style="--delay:${Math.min(i,4)*45}ms" aria-haspopup="dialog">
  ${fixtureDate(g)}
  <span class="duel">${side(g.teams[0])}${gameScore(g)}${side(g.teams[1])}</span>
  <span class="game-info"><strong>${leagues[g.league]}</strong><small>${g.location||t('Ort offen','Venue TBA')}</small></span>
  <span class="tear" aria-hidden="true">${icon('up')}</span>
 </button>`
}
function schedule(){
 const section=$('#games')
 const active=section.contains(document.activeElement)?document.activeElement:null
 const byLeague=games.filter(g=>league<0||league===g.league)
 const gamesShown=byLeague.filter(g=>Number(g.finished)===results)
 const modes=[t('Kommende Spiele','Fixtures'),t('Ergebnisse','Results')].map((s,i)=>s+' <sup>'+byLeague.filter(g=>Number(g.finished)===i).length+'</sup>')
 section.innerHTML=`
 <div class="schedule-head"><div>${heading(t('Saison','Season')+' 2026/27',t('Spielplan','Schedule'))}</div>${tabs(modes,'results',results)}</div>
 <div class="fixture-filter">${tabs([t('Alle','All'),...leagues],'league',league+1)}<span>${t('Wiener Ortszeit','Vienna local time')}</span></div>
 <div class="tickets">${gamesShown.slice(0,allGames?undefined:4).map(ticket).join('')||'<p>'+t('Keine Spiele in dieser Auswahl.','No games for this selection.')+'</p>'}</div>
 ${gamesShown.length>4?more('moreGames',allGames):''}
 <p class="note">${t('Geprüft','Checked')} · ${league<0?[0,1].map(checked).join(' / '):checked(league)}</p>`
 if(active){
  const key=['league','results','game'].find(k=>active.dataset[k]!=null)
  const replacement=key?section.querySelector('[data-'+key+'="'+active.dataset[key]+'"]'):section.querySelector('#moreGames')
  replacement?.focus({preventScroll:true})
 }
}
function stamp(){return t('Stand 20.12.2026','As of 20 Dec 2026')}
function more(id,on){return '<button class="more" id="'+id+'">'+(on?t('Weniger anzeigen','Show less'):t('Alle anzeigen','Show all'))+'</button>'}
const clubBadges={"EHV Bärenbrüder I":"media/badge-0-4.webp","EHV Vienna Eagles":"media/badge-0-1.webp","EHC Vienna Wookies":"media/badge-0-3.webp","Wiener Sport-Club":"media/badge-0-5.webp","EC TÜV Marshals":"media/badge-0-0.webp","EHC Vienna Vipers":"media/badge-1-5.webp","Vienna University Totonka 2":"media/badge-1-3.webp","Austrian Angels":"media/badge-1-6.webp","EHC Vienna Wolves":"media/badge-1-1.webp","EHV SunBLOCKERs":"media/badge-1-7.webp","Wiener Heizbären Hockey Club":"media/badge-1-9.webp","PSV Wien-Vienna Icetigers":"media/badge-1-8.webp"}
// Keep WebGL crown canvas mounted across standings updates
function mountCrown(host){
 const canvas=host.querySelector('canvas')
 let gl,program,clock,cursor,visible=false,raf=0,last=0,seconds=0
 let aim=.5,light=.5
 const vertex=`attribute vec2 point;
 varying vec2 uv;
 void main(){uv=point*.5+.5;uv.y=1.-uv.y;gl_Position=vec4(point,0.,1.);}`
 const fragment=`precision highp float;
 varying vec2 uv;
 uniform float time,aim;
 float random(vec2 p){return fract(sin(dot(p,vec2(23.23,74.77)))*4375.3);}
 float ice(vec2 p,float n,float speed){
  p.x+=.025*sin(time*.8+p.y*6.);
  p.y+=time*speed;
  vec2 id=floor(p*n);
  vec2 local=fract(p*n)-.15-.7*vec2(random(id),random(id+42.));
  float radius=length(local);
  return (1.-smoothstep(.004,.035,radius))*pow(random(id+8.),3.);
 }
 float glint(vec2 p){
  p=abs(p);
  return exp(-length(p)*155.)+.72*exp(-p.x*55.-p.y*950.)+.56*exp(-p.y*66.-p.x*900.);
 }
 void main(){
  vec2 p=uv;
  float sweep=.5+.31*sin(.91*time)+.44*(aim-.5);
  float x=p.x+.22*(p.y-.2)-sweep;
  float band=exp(-x*x*160.);
  float rim=.257+1.3*(p.x-.455)*(p.x-.455);
  float edge=exp(-abs(p.y-rim)*65.)*smoothstep(.27,.34,p.x)*(1.-smoothstep(.67,.75,p.x));
  float sheen=band*edge*.86;
  sheen+=glint(p-vec2(.492,.042))*smoothstep(.82,1.,cos(time*1.71));
  sheen+=glint(p-vec2(.323,.097))*smoothstep(.76,1.,cos(time*1.71-2.));
  sheen+=glint(p-vec2(.694,.091))*smoothstep(.82,1.,cos(time*1.71-4.));
  float dust=(ice(p,14.,.052)+.6*ice(p*1.6+3.,19.,.042))*smoothstep(.19,.35,abs(p.x-.49))*(1.-smoothstep(.78,.93,p.y));
  vec3 c=vec3(1.,.79,.4)*sheen+vec3(.76,.97,1.)*dust;
  gl_FragColor=vec4(c,1.);
 }`
 function draw(now){
  if(last&&now-last<38){raf=requestAnimationFrame(draw);return}
  seconds+=last?Math.min(now-last,100)/1000:0
  last=now;light+=(aim-light)*.14
  gl.uniform1f(clock,seconds);gl.uniform1f(cursor,light)
  gl.drawArrays(gl.TRIANGLES,0,3)
  raf=requestAnimationFrame(draw)
 }
 function init(){
  gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'})
  if(!gl)return false
  program=gl.createProgram()
  for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const shader=gl.createShader(kind)
   gl.shaderSource(shader,source);gl.compileShader(shader)
   gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return false
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
  const id=gl.getAttribLocation(program,'point')
  gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,2,gl.FLOAT,false,0,0)
  clock=gl.getUniformLocation(program,'time');cursor=gl.getUniformLocation(program,'aim')
  return true
 }
 function play(){
  cancelAnimationFrame(raf);last=0
  if(!visible||paused||document.hidden)return
  if(!gl&&!init())return
  if(clock&&!gl.isContextLost())raf=requestAnimationFrame(draw)
 }
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(raf)})
 canvas.addEventListener('webglcontextrestored',()=>{gl=null;play()})
 host.addEventListener('pointermove',e=>{const box=host.getBoundingClientRect();aim=(e.clientX-box.left)/box.width},{passive:true})
 host.addEventListener('pointerleave',()=>aim=.5)
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;play()}).observe(host)
 document.addEventListener('visibilitychange',play)
 return play
}
function table(){
 const section=$('#table')
 if(!section.querySelector('.royal')){
  section.innerHTML=rinkLine+`<div class="standing-head"></div><div class="race">
   <div class="royal"><div class="trophy"><img src="media/crown.webp" alt="" loading="lazy"><canvas width="640" height="640" aria-hidden="true"></canvas></div><div class="honours"></div></div>
   <div class="board"></div></div>`
  table.motion=mountCrown(section.querySelector('.trophy'))
 }
 const rows=standings[division]
 const fan=rows.find(r=>r[0]==='EH FanatiK')
 const cols=['#','Team',t('Sp','GP'),t('S','W'),t('N','L'),...division?[]:[t('U','D')],t('Tore','Goals'),'+/−',t('Pkt','Pts')]
 const focused=document.activeElement?.dataset.division
 section.querySelector('.standing-head').innerHTML='<div>'+heading(t('Grunddurchgang','Regular season')+' 2026/27',t('Tabelle','Standings'))+'</div>'+tabs(leagues,'division',division)
 if(focused!==undefined)section.querySelector('[data-division="'+focused+'"]').focus({preventScroll:true})
 section.querySelector('.honours').innerHTML=`<strong>EH FANATIK</strong><span>10× ${t('Meister','Champions')} · EAHL / VEW</span>`
 const compact=j=>j>2&&j<cols.length-2?' class="secondary"':''
 const badge=name=>name==='EH FanatiK'?logo:clubBadges[name]?'<img alt="" src="'+clubBadges[name]+'">':''
 section.querySelector('.board').innerHTML=`
 <div class="scoreline" aria-live="polite">
 ${fan?[[t('Platz','Rank'),rows.indexOf(fan)+1],[t('Spiele','Games'),fan[1]],[t('Tore','Goals'),fan.at(-3)],[t('Punkte','Points'),fan.at(-1)]].map(([label,num])=>'<span><b>'+num+'</b>'+label+'</span>').join(''):''}
 </div>
 <div class="scroll"><table aria-label="${leagues[division]}"><thead><tr>${cols.map((x,j)=>'<th scope="col"'+compact(j)+'>'+x+'</th>').join('')}</tr></thead><tbody>
 ${rows.map((row,i)=>'<tr class="'+(row===fan?'fan':'')+'">'+[i+1,...row].map((x,j)=>'<td'+compact(j)+'>'+(j===1?'<span class="clubname">'+badge(x)+x+'</span>':(j===cols.length-2&&x>0?'+':'')+x)+'</td>').join('')+'</tr>').join('')}
 </tbody></table></div>
 <button class="fullStats" aria-expanded="false">${t('Alle Spalten','All columns')} +</button>
 ${division?'<p class="special">Powerplay 2/17 (11.8%) · Penalty Kill 24/25 (96%) · 3 SHG · 104 PIM · '+stamp()+'</p>':''}
 <div class="note"><span>${t('Geprüft','Checked')} · ${checked(division)}</span>${link(division?wehv+'tabelle/':vew+'teams/div/10?season=5',t('Zur Liga','League website'))}</div>`
 section.querySelector('.fullStats').onclick=e=>{
  const open=section.querySelector('table').classList.toggle('expanded')
  section.querySelector('.scroll').scrollLeft=0
  e.currentTarget.setAttribute('aria-expanded',open)
  e.currentTarget.textContent=open?t('Kompakt −','Compact −'):t('Alle Spalten +','All columns +')
 }
}
function portrait(p){
 return p.number==='24'?'<span class="missing">'+logo+'</span>':'<img loading="lazy" src="media/'+(p.number==='5'?'six':p.number)+'.webp" alt="">'
}
const roles=()=>[null,t('Tor','Goalie'),t('Verteidigung','Defence'),t('Sturm','Forward')]
let visibleRoster=[]
function playerArt(p){
 const [first,last,letter]=p.name.split(' ')
 const size=last.length>=12?'long':last.length>=10?'medium':''
 return `<span class="player-art ${size}" data-shirt="${p.number}">
  <span class="player-cut">${portrait(p)}</span>
  <span class="player-no">${p.number}</span>
  <span class="player-type"><span>${first}${letter?' · A':''}</span><strong>${last}</strong><em>${roles()[p.position]}</em></span>
  <span class="foil"></span></span>`
}
function players(){
 $('#positions').innerHTML=tabs(positions(),'pos',pos)
 const query=search.trim().toLowerCase()
 visibleRoster=roster.filter(p=>(!pos||pos===p.position)&&('#'+p.number+' '+p.name).toLowerCase().includes(query))
 if(!pos&&!query){
  // Featured players for initial two rows
  const order=['20','19','17','21','1','14','75','44']
  const rank=p=>order.includes(p.number)?order.indexOf(p.number):order.length
  visibleRoster.sort((a,b)=>rank(a)-rank(b))
 }
 const shown=allPlayers?visibleRoster:visibleRoster.slice(0,8)
 const el=$('#players')
 el.innerHTML='<div class="grid">'+shown.map(p=>`<button class="player-card" data-player="${p.number}" aria-haspopup="dialog" aria-label="#${p.number} ${p.name}, ${roles()[p.position]}">${playerArt(p)}<span class="open-profile" aria-hidden="true"></span></button>`).join('')+'</div>'+
 (visibleRoster.length>8?more('morePlayers',allPlayers):!visibleRoster.length?t('Keine Treffer','No matches'):'')
 el.onpointermove=e=>{
  const card=e.target.closest('.player-card')
  if(!card||paused||e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const box=card.getBoundingClientRect()
  const x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height
  card.style.setProperty('--tiltX',(0.5-y)*10+'deg')
  card.style.setProperty('--tiltY',(x-0.5)*12+'deg')
  card.style.setProperty('--light',x*100+'%')
 }
}
const modal=$('dialog')
function show(title,body,kind=''){
 modal.className=kind
 modal.innerHTML='<button id="close" aria-label="'+t('Schließen','Close')+'">'+icon('close')+'</button><h3 id="modalTitle">'+title+'</h3>'+body
 modal.showModal()
 modal.scrollTop=0
}
function profile(p){
 const [cm,kg,hand]=p.bio.split(' ')
 const stats=p.stats.map((line,i)=>{
  if(!line)return ''
  const [gp,a,b]=line.split(' ')
  const labels=[t('Spiele','Games'),...(p.position===1?['GAA','SV%']:[t('Tore','Goals'),'Assists',t('Punkte','Points')])]
  const values=p.position===1?[gp,a,b]:[gp,a,b,Number(a)+Number(b)]
  return '<h4>'+leagues[i]+'</h4><dl>'+values.map((v,j)=>v===undefined?'':'<div><dt>'+labels[j]+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'
 }).join('')
 const i=visibleRoster.indexOf(p)
 const controls=visibleRoster.length>1?`<div class="profile-nav"><button data-step="-1" aria-label="${t('Zurück','Previous')}">${icon('arrow')}</button><span>${i+1} / ${visibleRoster.length}</span><button data-step="1" aria-label="${t('Weiter','Next')}">${icon('arrow')}</button></div>`:''
 const panel=`<div class="profile-panel" aria-live="polite">${playerArt(p)}<div class="profile-data"><div class="eyebrow">${t('Kader','Roster')} 2026/27</div>
 <p>${roles()[p.position]}${cm?' · '+cm+' cm · '+kg+' kg · '+hand:''}</p>${stats}<p class="note">${stamp()}</p>${controls}</div></div>`
 const title='#'+p.number+' '+p.name
 if(!modal.open)show(title,panel,'profile')
 else{
  const step=document.activeElement?.dataset.step
  $('#modalTitle').textContent=title
  $('.profile-panel').outerHTML=panel
  if(step)modal.querySelector('[data-step="'+step+'"]').focus({preventScroll:true})
 }
 modal.dataset.current=p.number
}
swipe(modal,step=>{
 if(!modal.classList.contains('profile')||visibleRoster.length<2)return
 changePlayer(step)
 modal.scrollTop=0
})
function changePlayer(step){
 const i=visibleRoster.findIndex(p=>p.number===modal.dataset.current)
 profile(visibleRoster[(i+step+visibleRoster.length)%visibleRoster.length])
}
modal.addEventListener('keydown',e=>{
 if(!modal.classList.contains('profile')||!['ArrowLeft','ArrowRight'].includes(e.key))return
 e.preventDefault()
 changePlayer(e.key==='ArrowRight'?1:-1)
})
function match(g){
 const place=g.location||t('Ort offen','Venue TBA')
 const directions='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent((/Steffl|neuro.io/.test(g.location)?'Attemsgasse 1, 1220':g.location)+', Wien')
 const periodPanel=g.periods?'<div class="periods">'+g.periods.split(',').map((score,i)=>'<div>'+t('Drittel ','Period ')+(i+1)+'<strong>'+score.trim()+'</strong></div>').join('')+'</div>':''
 show(g.teams.join(' vs '),`
 <div class="match-screen">
 <div class="eyebrow">${leagues[g.league]}</div>
 <div class="duel">${side(g.teams[0])}${gameScore(g)}${side(g.teams[1])}</div>
 </div>
 <div class="match-body">
 ${periodPanel}
 <strong>${date(g)}${g.finished?'':g.time?' · '+t('Wiener Ortszeit','Vienna local time'):' · '+t('Zeit offen','Time TBA')}</strong>
 <p>${place}</p>
 ${g.location?link(directions,t('Route','Directions')):''}
 ${link(g.url,g.finished?t('Spielbericht','Game report'):t('Spieldetails','Game details'))}
 </div>`,'match-modal')
 if(!g.finished&&g.time){
 const noon=new Date(g.date+'T12:00Z')
 const hour=Number(new Intl.DateTimeFormat('de-AT',{timeZone:'Europe/Vienna',hour:'2-digit',hourCycle:'h23'}).formatToParts(noon).find(p=>p.type==='hour').value)
 const start=new Date(g.date+'T'+g.time+':00+0'+(hour-12)+':00')
 const utc=d=>d.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
 const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//EH FanatiK//2026-27//DE','BEGIN:VEVENT','UID:'+g.date+'@ehfanatik.teamapp.com','DTSTAMP:'+utc(new Date()),'DTSTART:'+utc(start),'SUMMARY:'+g.teams.join(' vs '),'LOCATION:'+place+' Wien','END:VEVENT','END:VCALENDAR',''].join('\r\n')
 modal.insertAdjacentHTML('beforeend','<a class="cta" download="Fanatik-'+g.date+'.ics" href="data:text/calendar;charset=utf-8,'+encodeURIComponent(content)+'">'+icon('cal')+t('Zum Kalender','Add to calendar')+'</a>')
 }
}
document.addEventListener('click',async e=>{
 const el=e.target.closest('button,a')
 if(!el){
  if(e.target.matches('.menu-shade'))menu(false)
  if(e.target===modal){
   const {left,right,top,bottom}=modal.getBoundingClientRect()
   if(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom)modal.close()
  }
  return
 }
 const d=el.dataset
 if(d.lang){
 en=d.lang==='en'
 try{localStorage.lang=d.lang}catch{}
 render()
 }else if(d.game)match(games[d.game])
 else if(d.step)changePlayer(+d.step)
 else if(d.player)profile(roster.find(p=>p.number===d.player))
 else if(d.results||d.league){
 if(d.results)results=+d.results
 if(d.league)league=+d.league-1
 allGames=false;schedule()
 }else if(d.division){division=+d.division;table()}
 else if(d.pos){pos=+d.pos;allPlayers=false;players()}
 else if(el.id==='moreGames'){allGames=!allGames;schedule()}
 else if(el.id==='morePlayers'){allPlayers=!allPlayers;players()}
 else if(el.id==='motion'){paused=!paused;motion()}
 else if(el.id==='close')modal.close()
 else if(el.id==='promo'){
 try{await navigator.clipboard.writeText('D7XVGECB');el.textContent='D7XVGECB · '+t('Kopiert','Copied')}
 catch{window.prompt(t('Code kopieren','Copy code'),'D7XVGECB')}
 }
 if(el.id==='menu'||el.tagName==='A')menu(el.id==='menu'&&!$('nav').classList.contains('open'))
})
function menu(open){
 $('nav').classList.toggle('open',open)
 $('#menu').setAttribute('aria-label',open?t('Menü schließen','Close menu'):t('Menü','Menu'))
 $('#menu').setAttribute('aria-expanded',open)
 $('#menu').innerHTML=icon(open?'close':'menu')
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&$('nav.open')){menu(false);$('#menu').focus()}
})
document.addEventListener('focusin',e=>{if($('nav.open')&&!e.target.closest('header'))menu(false)})
matchMedia('(max-width:940px)').addEventListener('change',()=>menu(false))
render()
if(location.protocol.startsWith('http')){
 let day=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Vienna'})
 function updateFeature(){
  day=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Vienna'})
  feature({games:t('Spielplan','Schedule')})
 }
 function refresh(){
  if(document.hidden)return
  const before=window.seasonData?.map(s=>s?.checked).join('|')
  const script=document.createElement('script')
  script.src='snapshot.js?v='+Math.floor(Date.now()/600000)
  script.onload=()=>{
   script.remove()
   if(before===window.seasonData?.map(s=>s?.checked).join('|')){
    if(day!==new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Vienna'}))updateFeature()
    return
   }
   applySnapshot()
   updateFeature()
   schedule()
   table()
  }
  script.onerror=()=>script.remove()
  document.head.append(script)
 }
 setInterval(refresh,600000)
 document.addEventListener('visibilitychange',refresh)
}


