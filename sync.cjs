const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium,request}=require('playwright')
const vew='https://eishockey-vew.at/'
const wehv='https://www.wehv.at/de/jakumi-leagues/wiener-landesliga-3/'
const fan='EH FanatiK'
const name=s=>/^EH Fanatik$/i.test(s)?fan:s==='Wiener Sport-Club Eishockey'?'Wiener Sport-Club':s
const goals=(a,b)=>a+':'+b
const place=s=>({'Halle 2':'Steffl Arena · Halle 2','Halle 3':'Steffl Arena · Halle 3'}[s]||s||'')
async function readVEW(){
 const client=await request.newContext({timeout:20000})
 async function read(kind){
  const res=await client.get(vew+'api/publicavailable/stats/'+kind+'?division_id=10&season_id=5')
  assert(res.ok(),kind+' HTTP '+res.status())
  return res.json()
 }
 try{
  const [{regular_table},schedule]=await Promise.all([read('teams'),read('games')])
  const rows=regular_table.sort((a,b)=>a.rank-b.rank).map(r=>{
   assert(r.division_id===10&&r.season_id===5)
   return [name(r.team_name),r.gp,r.w,r.l,r.t,goals(r.goals_shot,r.goals_taken),r.goals_difference,r.points]
  })
  const games=schedule.filter(g=>g.hometeam_id===111||g.awayteam_id===111).map(g=>{
   assert(g.division_id===10&&g.season_id===5&&Number.isInteger(g.id)&&typeof g.game_ended==='boolean')
   return {date:g.date.slice(0,10),time:g.game_ended?goals(g.goals_home,g.goals_away):g.start_time?.slice(0,5)||'',
    finished:g.game_ended,location:place(g.location_name),teams:[g.hometeam_name,g.awayteam_name].map(name),
    url:vew+'publicavailable/stats/games/'+g.id+'?season=5'}
  })
  return {rows,games}
 }finally{await client.dispose()}
}
async function readWEHV(){
 const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome'})
 try{
  async function scrape(path){
   const page=await browser.newPage({locale:'de-AT',timezoneId:'Europe/Vienna'})
   await page.goto(wehv+path+'/',{waitUntil:'domcontentloaded',timeout:30000})
   await page.locator('tr').filter({hasText:/EH Fanatik/i}).first().waitFor({timeout:25000})
   assert((await page.innerText('body')).includes('Saison 2026/27'),'Unexpected WEHV season')
   return page.locator('tr').evaluateAll(trs=>trs.map(tr=>({id:tr.id,c:Array.from(tr.cells,x=>x.textContent.trim())})))
  }
  const [table,schedule]=await Promise.all([scrape('tabelle'),scrape('spielplan-ergebnisse')])
  const rows=table.filter(({c})=>c.length===12&&/^\d+$/.test(c[0])).map(({c})=>
   [name(c[2]),+c[3],+c[4],+c[5],goals(c[8],c[9]),+c[10],+c[11]])
  const games=schedule.filter(({c})=>[c[3],c[10]].some(x=>name(x)===fan)).map(({id,c})=>{
   assert(/^[a-f0-9-]{36}$/i.test(id))
   const finished=c[5]!=='-'
   return {date:c[0].split('.').reverse().join('-'),time:finished?goals(c[5],c[7]):c[1]==='TBD'?'':c[1],
    finished,location:c[2].replace(/^Wien - /,'').replace('arena Halle','arena · Halle').replace('arena Haupthalle','arena · Haupthalle'),
    teams:[c[3],c[10]].map(name),url:wehv+'game/?id='+id}
  })
  return {rows,games}
 }finally{await browser.close()}
}
function validate({rows,games},i,prev){
 const safe=x=>typeof x==='string'&&x.length<=125&&!/[<>\x00-\x1f]/.test(x)
 assert(rows.length===[6,10][i]&&new Set(rows.map(r=>r[0])).size===rows.length&&rows.some(r=>r[0]===fan),'Incomplete standings')
 for(const [team,...stats] of rows){
  assert(team&&safe(team)&&stats.length===7-i)
  assert(/^\d+:\d+$/.test(stats.splice(-3,1)[0])&&stats.every(Number.isInteger))
 }
 assert(games.length>=[10,9][i]&&new Set(games.map(g=>g.url)).size===games.length,'Incomplete schedule')
 for(const g of games){
  assert(g.teams.includes(fan)&&g.teams.every(s=>s&&safe(s))&&safe(g.location))
  assert(g.date>='2026-07-01'&&g.date<'2027-07-01'&&new Date(g.date).toISOString().startsWith(g.date))
  assert(g.finished?/^\d+:\d+$/.test(g.time):!g.time||/^([01]\d|2[0-3]):[0-5]\d$/.test(g.time))
 }
 for(const old of prev?.games||[])if(old.finished)assert(games.some(g=>g.url===old.url&&g.finished),'Missing result '+old.date)
}
async function update(){
 const file='snapshot.js',prefix='window.seasonData='
 const data=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8').slice(prefix.length)):[null,null]
 const results=await Promise.allSettled([readVEW(),readWEHV()])
 let ok=0
 results.forEach((result,i)=>{
  const label=['VEW','WEHV'][i]
  try{
   if(result.status==='rejected')throw result.reason
   const value=result.value
   validate(value,i,data[i])
   data[i]={...value,checked:new Date().toISOString()}
   console.log(label,value.rows.length,'teams,',value.games.length,'games')
   ok++
  }catch(e){console.error(label,'keeping previous data:',e.message)}
 })
 if(ok){
  const body=prefix+JSON.stringify(data)
  for(const path of fs.existsSync('dist')?[file,'dist/'+file]:[file]){
   fs.writeFileSync(path+'.new',body)
   fs.renameSync(path+'.new',path)
  }
 }
 return ok
}
module.exports={update,validate}
if(require.main===module)update().then(n=>{if(n<2)process.exitCode=1})

