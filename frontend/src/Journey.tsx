import {useState,useEffect,useRef,ComponentProps} from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {TopNav} from './components/TopNav'
import {ArrowUpDown,LocateFixed,Play,Pause} from 'lucide-react'
import './journey.css'

type Value = number|null
type Cell = number|string|null
type Route={nearby?:(string|null)[],lines:L.LatLngTuple[][],line:L.LatLngTuple[],km:number[],minutes:number,durations:number[],rows:Value[][],effective?:Value[][],layers:Record<string,Cell[][]>}
type Plan=Route & {snap_m:Value[],date:string,start:number,origin:string,destination:string,alternatives:Route[],best:null|{index:number,slot:number,low:number,arrival:number}}
type Props=ComponentProps<typeof TopNav> & {origin:string,destination:string,departure:string}
const labels:Record<string,string>={trend:'Winter trend (experimental)',visibility:'Forecast visibility',estimate:'Airport-trained estimate · metres',cause:'Cause · fog / mist / smog',ml:'Experimental ML · below 1 km',pm2_5:'PM2.5',pm10:'PM10',relative_humidity_2m:'Humidity'}
const pad=(n:number)=>String(n).padStart(2,'0')
function clock(t:number){
 const n=Math.round(t)
 return pad(Math.floor(n/60)%24)+':'+pad(n%60)+(n>=1440?' +'+Math.floor(n/1440)+'d':'')
}
const km=(n:number)=>n.toFixed(1)+' km'
const sum=(xs:number[])=>xs.reduce((a,b)=>a+b,0)
const dateIST=(offset:number)=>new Date(Date.now()+19800000+offset*86400000).toISOString().slice(0,10)
const causeColors:Record<string,string>={fog:'#7fa8d6',mist:'#4f9d93',smog:'#9c6b3c',clear:'#253746'}
const causeNames:Record<string,string>={fog:'Fog',mist:'Mist',smog:'Smog / haze',clear:'Other / uncertain'}
function stats(r:Route,i:number){
 const row=(r.effective??r.rows)[i], valid=row.filter((v):v is number=>v!==null)
 const below=(limit:number)=>sum(r.km.filter((_,j)=>row[j]!=null && Number(row[j])<limit))
 const missing=sum(r.km.filter((_,j)=>row[j]==null))
 return {distance:sum(r.km),min:valid.length?Math.min(...valid)+' m':'—',low:below(200),poor:below(1000),missing}
}
function approx(v:Cell){
 if(v==null||typeof v==='string')return 'Unavailable'
 return v<50?'<50 m':'≈'+(Math.round(v/50)*50).toLocaleString('en-IN')+' m'
}
function Warning({route,slot,time,inspect}:{route:Route,slot:number,time:number,inspect:(j:number,l:string)=>void}){
 const row=(route.effective??route.rows)[slot]
 const limit=row.some(v=>v!=null&&v<200)?200:1000
 let a=0,b=0,longest=0
 for(let i=0;i<row.length;){
   const start=i
   while(i<row.length&&row[i]!=null&&Number(row[i])<limit)i++
   const length=sum(route.km.slice(start,i))
   if(length>longest){a=start;b=i;longest=length}
   i++
 }
 if(!longest)return null
 const j=a+row.slice(a,b).indexOf(Math.min(...row.slice(a,b).map(Number)))
 const place=route.nearby?.[j]
 const at=(n:number)=>clock(time+sum(route.durations.slice(0,n)))
 return <button className="disagree" onClick={()=>inspect(j,route.layers.estimate?.[slot]?.[j]!=null?'estimate':'visibility')}>
 Possible visibility below {limit===200?'200 m':'1 km'} {place?'near '+place:''}
 <span>Km {sum(route.km.slice(0,a)).toFixed(1)}–{sum(route.km.slice(0,b)).toFixed(1)} · Expected passage {at(a)}–{at(b)} IST</span></button>
}

function VisibilityReview({route,slot,time,inspect}:{route:Route,slot:number,time:number,inspect:(index:number,layer:string)=>void}){
 const row=route.rows[slot], flags=route.layers.ml[slot]
 const minIndex=row.reduce<number>((best,v,j)=>v!=null&&(best<0||v<Number(row[best]))?j:best,-1)
 const distance=(test:(j:number)=>boolean)=>sum(route.km.filter((_,j)=>test(j)))
 const estimates=route.layers.estimate?.[slot]??[]
 const lowest=estimates.reduce<number>((best,v,j)=>typeof v==="number"&&(best<0||v<Number(estimates[best]))?j:best,-1)
 const flagged=distance(j=>flags[j]===1)
 const evaluated=distance(j=>flags[j]!=null)
 const conflict=row.findIndex((v,j)=>v!=null&&v>=1000&&flags[j]===1)
 const causes=route.layers.cause?.[slot]??[]
 const causeKm=Object.keys(causeNames).map(c=>[c,distance(j=>causes[j]===c)] as const).filter(([,d])=>d>0)
 const start=sum(route.km.slice(0,minIndex))
 const eta=time+sum(route.durations.slice(0,minIndex))+route.durations[minIndex]/2
 return <section className="visReview">
 <small>Visibility · selected route</small>
 <Warning route={route} slot={slot} time={time} inspect={inspect}/>
 {minIndex>=0?<button onClick={()=>inspect(minIndex,'visibility')}>
 <strong>{row[minIndex]} m</strong> minimum forecast ↗
 <span>Km {start.toFixed(1)}–{(start+route.km[minIndex]).toFixed(1)} · around {clock(eta)} IST</span>
 </button>:<p>Visibility data unavailable.</p>}
 <div>Below 1 km · {stats(route,slot).missing?'Partial data · ':''}{minIndex<0?'Unknown':km(stats(route,slot).poor)}</div>
 {causeKm.length>0&&<button onClick={()=>inspect(Math.max(0,causes.findIndex(c=>c!=='clear')),'cause')}>
 Likely cause ↗ <span>{causeKm.map(([c,d])=>causeNames[c]+' '+km(d)).join(' · ')}</span></button>}
 {lowest>=0&&<button className="estimateLink" onClick={()=>inspect(lowest,'estimate')}>
 <small>Lowest airport-trained estimate ↗</small>
 <span><strong>{approx(estimates[lowest])}</strong> near km {km(sum(route.km.slice(0,lowest))+route.km[lowest]/2).replace(' km','')}</span>
 <span>Forecast there: {value('visibility',row[lowest])} · {km(distance(j=>estimates[j]!=null))} modelled</span>
 </button>}
 {evaluated>0?<button onClick={()=>inspect(Math.max(0,flags.indexOf(1)),'ml')}>
 Experimental ML ↗ <span>{km(flagged)} flagged below 1 km out of {km(evaluated)} evaluated</span></button>:<p>ML unavailable for this departure.</p>}
 {conflict>=0&&<button className="disagree" onClick={()=>inspect(conflict,'ml')}>Forecast and ML disagree ↗<span>ML flags possible low visibility where the forecast shows at least 1 km. Inspect the first stretch.</span></button>}
 </section>
}
function color(layer:string,v:Cell){
 if(v==null)return '#969696'
 if(typeof v==='string')return causeColors[v]??'#969696'
 if(layer==='ml')return v?'#cd3200':'#30465a'
 if(layer==='visibility'||layer==='estimate'||layer==='trend')return v<200?'#bb1726':v<1000?'#ff6500':'#253746'
 return 'hsl('+(44-38*Math.min(1,v/(layer==='relative_humidity_2m'?100:250)))+',90%,48%)'
}
function value(layer:string,v:Cell){
 if(v==null)return 'Unavailable'
 if(typeof v==='string')return causeNames[v]??v
 if(layer==='ml')return v?'Flagged <1 km':'No flag'
 if(layer==='estimate'||layer==='trend')return approx(v)
 return v+(layer==='visibility'?' m':layer==='relative_humidity_2m'?'%':' µg/m³')
}
function MapView({route,series,layer,select,selected,other}:{route:Route,series:Cell[],layer:string,select:(j:number)=>void,selected:number,other:Route[]}){
 const holder=useRef<HTMLDivElement>(null),map=useRef<L.Map|null>(null)
 const [offline,setOffline]=useState(false)
 useEffect(()=>{
  const m=L.map(holder.current!,{zoomControl:false,zoomAnimation:!matchMedia('(prefers-reduced-motion: reduce)').matches})
  map.current=m
  L.control.zoom({position:'bottomright'}).addTo(m)
  const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'})
  tiles.on('tileerror',()=>setOffline(true)).on('load',()=>setOffline(!holder.current?.querySelector('.leaflet-tile-loaded'))).addTo(m)
  return ()=>{m.remove();map.current=null}
 },[])
 function fit(){map.current?.fitBounds(L.latLngBounds(route.line),{padding:[48,56],maxZoom:15})}
 useEffect(()=>{
  const observer=new ResizeObserver(()=>{map.current?.invalidateSize();fit()})
  observer.observe(holder.current!)
  fit()
  return ()=>observer.disconnect()
 },[route])
 useEffect(()=>{
  const m=map.current!,group=L.layerGroup().addTo(m)
  for(const alt of other)if(alt!==route)L.polyline(alt.line,{color:'#666',weight:4,dashArray:'5 7'}).addTo(group)
  L.polyline(route.line,{color:'white',opacity:.9,weight:10}).addTo(group)
  route.lines.forEach((line,j)=>{
   const path=L.polyline(line,{color:color(layer,series[j]),weight:j===selected?10:6,dashArray:series[j]==null?'3 6':undefined})
   path.bindTooltip(value(layer,series[j])).on('click',()=>select(j)).addTo(group)
  })
  for(const [j,letter] of [[0,'A'],[route.line.length-1,'B']] as const)
    L.marker(route.line[j],{icon:L.divIcon({className:'pin',html:letter,iconSize:[28,28]})}).addTo(group)
  return ()=>{group.remove()}
 },[route,layer,series,selected,other])
 return <div className="carto"><div ref={holder} className="tiles"/><button title="Fit route" onClick={fit}><LocateFixed size={20}/></button>{offline&&<span>Some map tiles unavailable</span>}</div>
}
function PinPicker({from,to,initial,close,apply,center}:{from:string,to:string,initial:number,close:()=>void,apply:(a:string,b:string)=>void,center?:L.LatLngTuple}){
 const box=useRef<HTMLDivElement>(null),dialog=useRef<HTMLDialogElement>(null)
 const [points,setPoints]=useState([from,to]),[active,setActive]=useState(initial)
 const [offline,setOffline]=useState(false)
 const map=useRef<L.Map|null>(null)
 const coords=points.map(s=>{
  const xy=s.split(',').map(Number)
  return xy.length===2&&xy.every(Number.isFinite)?xy as L.LatLngTuple:null
 })
 useEffect(()=>{
  const dlg=dialog.current!
  dlg.showModal()
  const m=L.map(box.current!).setView(coords[initial]||center||[22.8,79],coords[initial]||center?11:5)
  map.current=m
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',maxZoom:19})
   .on('tileerror',()=>setOffline(true)).addTo(m)
  return ()=>{m.remove();dlg.close()}
 },[])
 useEffect(()=>{
  const m=map.current!, group=L.layerGroup().addTo(m)
  coords.forEach((pos,i)=>{if(pos)L.marker(pos,{icon:L.divIcon({className:'pin',html:i?'B':'A',iconSize:[28,28]})}).addTo(group)})
  function pick(e:L.LeafletMouseEvent){
   const {lat,lng}=e.latlng.wrap()
   if(lat<6||lat>38||lng<68||lng>98){setNote('Choose a point in India.');return}
   setNote('')
   setPoints(points.map((s,i)=>i===active?lat.toFixed(6)+', '+lng.toFixed(6):s))
   if(active===0)setActive(1)
  }
  m.on('click',pick)
  return ()=>{m.off('click',pick);group.remove()}
 },[active,points])
 const [note,setNote]=useState('')
 function dismiss(done:()=>void){
  const dlg=dialog.current
  if(!dlg || matchMedia('(prefers-reduced-motion: reduce)').matches){done();return}
  if(dlg.dataset.closing)return
  dlg.dataset.closing='true'
  const fade=dlg.animate([{opacity:1},{opacity:0,translate:'0 5px'}],{duration:140,easing:'ease-in',fill:'forwards'})
  fade.onfinish=done
 }
 return <dialog className="picker" ref={dialog} onCancel={e=>{e.preventDefault();dismiss(close)}} aria-label="Choose route endpoints">
 <div className="duo"><h2>Pin your journey</h2><button onClick={()=>dismiss(close)}>Cancel</button></div>
 <div className="duo">{points.map((s,i)=><button key={i} aria-pressed={active===i} onClick={()=>setActive(i)}><small>{i?'B · To':'A · From'}</small><br/>{s||'Choose point'}</button>)}</div>
 <p role="status">{note|| (offline?'Map tiles unavailable. Cancel to enter coordinates manually.':'Zoom in and tap a road to set '+(active?'the destination.':'the starting point.'))}</p>
 <div ref={box} className="pickerMap"/>
 <button className="submit" disabled={!points[0]||!points[1]||points[0]===points[1]} onClick={()=>dismiss(()=>apply(points[0],points[1]))}>Use these locations</button>
 </dialog>
}
export function Journey(props:Props){
 const [picker,setPicker]=useState<number|null>(null)
 const [from,setFrom]=useState(props.origin),[to,setTo]=useState(props.destination)
 const [start,setStart]=useState(props.departure),[date,setDate]=useState('')
 const [plan,setPlan]=useState<Plan>(),[busy,setBusy]=useState(false),[error,setError]=useState('')
 const [idx,setIdx]=useState(0),[slot,setSlot]=useState(0),[layer,setLayer]=useState('visibility')
 const [selected,setSelected]=useState(0),[playing,setPlaying]=useState(false)
 const [places,setPlaces]=useState<string[]>([])
 const request=useRef<AbortController|null>(null)
 const comparison=props.currentPage==='comparison'
 function choose(n:number){setIdx(n);setSelected(0)}
 async function load(){
  request.current?.abort()
  const controller=new AbortController()
  request.current=controller
  setBusy(true);setPlaying(false);setError('');setPlan(undefined)
  const city=(x:string)=>/^new delhi$/i.test(x.trim())?'Delhi':x.trim()
  const q=new URLSearchParams({origin:city(from),destination:city(to),departure:start,date})
  try{
   const res=await fetch('/api/route?'+q,{signal:controller.signal})
   const data=await res.json()
   if(!res.ok)throw Error(data.error||'Route unavailable')
   if(!controller.signal.aborted){choose(0);setSlot(0);setPlan(data);setFrom(data.origin);setTo(data.destination)}
  }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'Request failed')}
  finally{if(!controller.signal.aborted)setBusy(false)}
 }
 useEffect(()=>{
  fetch('/api/places').then(r=>r.json()).then(x=>setPlaces(x.places)).catch(()=>{})
  const timer=setTimeout(load,100)
  return ()=>{clearTimeout(timer);request.current?.abort()}
 },[])
 useEffect(()=>{
  if(!playing)return
  const timer=setInterval(()=>setSlot(v=>(v+1)%17),1000)
  return ()=>clearInterval(timer)
 },[playing])
 const routes=plan?[plan,...plan.alternatives]:[],r=routes[idx],best=plan?.best
 const series=r?(layer==='visibility'?r.rows:r.layers[layer]??r.rows.map(row=>row.map(()=>null)))[slot]:[]
 const time=(plan?.start??0)+slot*15
 const midpoint=r?time+sum(r.durations.slice(0,selected))+r.durations[selected]/2:0
 function inspect(j:number,key:string){
   setPlaying(false);setLayer(key);setSelected(j)
   document.querySelector('.carto')?.scrollIntoView({block:'center'})
 }
 const pointStart=r?sum(r.km.slice(0,selected)):0
 return <>
 <TopNav {...props}/>
 <main className="journey">
 <aside>
 <small>01 / {comparison?'Route comparison':'Journey planner'}</small>
 <h1>{comparison?'Compare routes':'Plan a journey'}<i>.</i></h1>
 <form onSubmit={e=>{e.preventDefault();load()}}>
 <datalist id="cities">{places.map(p=><option key={p}>{p}</option>)}</datalist>
 <div className="duo pinActions"><button type="button" onClick={()=>setPicker(0)}>Pin start on map</button><button type="button" onClick={()=>setPicker(1)}>Pin destination</button></div>
 <small>City or latitude, longitude</small>
 <fieldset disabled={busy}><div className="locations"><label>From<input required list="cities" value={from} onChange={e=>setFrom(e.target.value)}/></label>
 <button type="button" aria-label="Swap locations" onClick={()=>{setFrom(to);setTo(from)}}><ArrowUpDown size={18}/></button>
 <label>To<input required list="cities" value={to} onChange={e=>setTo(e.target.value)}/></label></div>
 <div className="duo"><label>Date · optional<input type="date" min={dateIST(0)} max={dateIST(1)} value={date} onChange={e=>setDate(e.target.value)}/></label>
 <label>Start · IST<input type="time" required value={start} onChange={e=>setStart(e.target.value)}/></label></div>
 <button className="submit" disabled={busy}>{busy?'Checking forecasts…':'Analyse journey ↗'}</button>
 </fieldset></form>
 {picker!==null&&<PinPicker initial={picker} from={from} to={to} center={r?.line[picker?r.line.length-1:0]} close={()=>setPicker(null)} apply={(a,b)=>{
 request.current?.abort();setBusy(false);setFrom(a);setTo(b);setPlan(undefined);setError('');setPlaying(false);setPicker(null)
 }}/>}
 {error&&<p role="alert">{error}</p>}
 {plan&&<>
 <h2>{plan.origin} → {plan.destination}</h2>
 {plan.snap_m?.length===2&&plan.snap_m.every(v=>v!=null)&&<p>Road distance from pins · A {Math.round(plan.snap_m[0]!)} m / B {Math.round(plan.snap_m[1]!)} m</p>}
 <small>{plan.date} · {clock(time)} IST</small>
 {routes.map((route,n)=>{
 const s=stats(route,slot)
 return <button key={n} className="routeItem" aria-pressed={n===idx} onClick={()=>choose(n)}>
 <b>Route {n+1} · {km(s.distance)}</b><b>ETA {clock(time+route.minutes)}</b>
 <span>{s.missing?'Partial coverage':km(s.low)+' below 200 m'}</span><span>Min. {s.min}</span>
 {comparison&&<><span>{km(s.poor)} below 1 km</span><span>{km(s.missing)} missing</span></>}
 </button>})}
 <VisibilityReview route={r} time={time} slot={slot} inspect={inspect}/>
 {routes.length===1&&<p>Only one route returned. Compare departure times below.</p>}
 {best?<button className="suggest" onClick={()=>{choose(best.index);setSlot(best.slot);setPlaying(false)}}>
 <small>Least distance below 200 m ↗</small><h2>Leave at {clock(plan.start+best.slot*15)} on Route {best.index+1}</h2>
 {stats(plan,0).missing===0 && stats(plan,0).low-best.low>=0.1 && <span>About {km(stats(plan,0).low-best.low)} less travel below 200 m than Route 1 at {clock(plan.start)}. <br/></span>}
 {km(best.low)} below 200 m · ETA {clock(plan.start+best.arrival)}<br/>Ties favour earlier arrival.</button>:<p>No fully covered journey to recommend.</p>}
 <p>Forecast only. Local fog can be missed. Check road warnings before leaving.</p>
 </>}
 </aside>
 {r&&plan?<article>
 <div className="tools"><label>Map layer <select value={layer} onChange={e=>setLayer(e.target.value)}>{Object.entries(labels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <span>{(layer==='visibility'||layer==='estimate'||layer==='trend')?'Red <200 m · Orange 200–999 m · Ink ≥1 km':layer==='ml'?'Red = flagged · Ink = no flag':layer==='cause'?'Blue = fog · Teal = mist · Brown = smog/haze · Ink = other':layer==='relative_humidity_2m'?'Gold → red · 0–100%':'Gold → red · 0–250+ µg/m³'} · Grey = unknown</span></div>
 <MapView route={r} series={series} layer={layer} select={setSelected} selected={selected} other={routes}/>
 <div className="dock">
 <div className="duo"><h2>{clock(time)} IST</h2><button aria-label={playing?'Pause':'Play'} onClick={()=>setPlaying(!playing)}>{playing?<Pause/>:<Play/>}</button></div>
 <input aria-label="Departure scenario" type="range" min="0" max="16" value={slot} onChange={e=>{setPlaying(false);setSlot(+e.target.value)}}/>
 <div className="duo"><small>{clock(plan.start)}</small><small>{clock(plan.start+240)}</small></div>
 <div className="strip">{series.map((v,j)=><button key={j} aria-label={'Segment '+(j+1)+' '+value(layer,v)} aria-pressed={selected===j} style={{background:color(layer,v),flex:r.km[j]}} onClick={()=>setSelected(j)}/>)}</div>
 <b>{pointStart.toFixed(1)}–{km(pointStart+r.km[selected])} · {labels[layer]} {value(layer,series[selected])}</b>
 <p className="segmentInfo">Midpoint ETA {clock(midpoint)} · Forecast {clock(Math.floor(midpoint/60)*60+30)} IST<br/>
 Visibility {value('visibility',r.rows[slot][selected])} · Cause {value('cause',r.layers.cause?.[slot]?.[selected]??null)} · ML {value('ml',r.layers.ml[slot][selected])} · Humidity {value('relative_humidity_2m',r.layers.relative_humidity_2m[slot][selected])} · PM2.5 {value('pm2_5',r.layers.pm2_5[slot][selected])}</p>
 <p>Fog indicates suspended droplets. Mist is lighter droplet haze. Smog is a proxy for haze or smoke, not an air quality measurement. Other means no specific cause identified.</p>
 <p>{r.layers.precision?.[slot]?.[selected]!=null?
 'This label matched '+Math.round(Number(r.layers.precision[slot][selected])*100)+'% of airport calibration reports when predicted. Local confidence is unknown.':
 r.layers.estimate?.[slot]?.[selected]!=null?'Too few calibration examples for this label.':'Rule or missing data. Confidence unavailable.'}</p>
 {r.layers.trend?.[slot]?.[selected]!=null&&<div className="estimateBox"><small>Winter trend · experimental</small>
 <p>{approx(r.layers.trend[slot][selected])} (range {approx(r.layers.trendLow[slot][selected])} to {approx(r.layers.trendHigh[slot][selected])}). Trained on prior-day forecasts. Live lead times vary. Missed 85% of dense events in airport tests. Excluded from ranking.</p></div>}
 {r.layers.estimate?.[slot]?.[selected]!=null&&<div className="estimateBox">
 <small>Airport-trained estimate · selected stretch</small>
 <div><strong>{approx(r.layers.estimate[slot][selected])}</strong> median estimate</div>
 <p>Model range {approx(r.layers.lower[slot][selected])} to {approx(r.layers.upper[slot][selected])}. 90% range: it contained 89.7% of held-out 2026 airport observations. A lower bound near 0 m means fog could close in completely.</p>
 </div>}
 <p>Dec–Feb mornings, 04:00–09:59 IST: ranking uses the airport-trained estimate, which caught 90.8% of held-out hours below 1 km versus 50% for the raw forecast. Cause comes from a separate classifier, trained on airport METAR fog, mist and haze reports; elsewhere a humidity and PM2.5 rule is used. The ML flag stays experimental and unranked.</p>
 <small>OSRM · Open-Meteo · CAMS</small>
 </div></article>:<div className="waiting" aria-busy={busy} role="status">{busy?'Matching road segments to hourly forecasts…':'Enter a journey to see the map.'}</div>}
 </main></>
}
