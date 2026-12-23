const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const day=(d=new Date())=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);
const clock=t=>new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
const G={ct:['ct','cs'],cs:['ct','cs'],bb:['bb'],sa:['sa'],lg:['lg']};
let store={},col=null,cur='',queue=Promise.resolve(),ready=false;
const all=()=>Object.values(store).sort((a,b)=>(b.date||'').localeCompare(a.date||'')||(b.start||0)-(a.start||0));
const exs=s=>Array.isArray(s.ex)?s.ex:Object.entries(s.ex||{}).map(([n,e])=>({n,...e}));
const did=e=>e.sets.some(Boolean);
const trained=s=>s.t==='s'&&s.k!=='rest'&&exs(s).some(did);
const active=()=>all().find(s=>s.t==='s'&&s.start&&!s.end);
function write(job,id,doc){
 if(doc)store[id]=doc;else delete store[id];
 if(col)queue=queue.then(job).then(()=>$('status').textContent='Saved to your account',()=>$('status').textContent='Could not save. Check your connection and try again.');
 else try{localStorage.setItem('gym',JSON.stringify(store));$('status').textContent='Saved on this device only'}catch(e){$('status').textContent='This browser is not saving your log'}
 stats()}
const gone=new Set();let pickDay='',restEnd=0,month=null;
const save=(id,doc)=>{gone.delete(id);write(()=>col.doc(id).set(doc),id,doc)};
const remove=id=>{gone.add(id);write(()=>col.doc(id).delete(),id)};
const preset=(k,n)=>[k,...Object.keys(W)].flatMap(x=>(W[x]||[]).slice(1)).map(l=>l.split('|')).find(p=>p[0]===n)||[n];
function make(k,n){
 const [,w='',r='',c=3]=preset(k,n),had=s=>s.t==='s'&&exs(s).some(e=>e.n===n&&did(e));
 const s=all().find(s=>s.k===k&&had(s))||all().find(had),old=s&&exs(s).find(e=>e.n===n);
 const L=store.weights?.m?.[k+'|'+n];return{n,w:L?.w??old?.w??w.split('-')[0],r:L?.r??old?.r??r,sets:Array(L?.s||+c).fill(false)}}
function names(k){return[...new Set([...G[k].flatMap(x=>W[x].slice(1).map(l=>l.split('|')[0])),...all().filter(x=>x.t==='x'&&G[k].includes(x.k)).map(x=>x.n)])]}
let sel='';
const KINDS=[['Chest + triceps',['ct','cs'],'red'],['Back + biceps',['bb'],'blue'],['Shoulders + abs',['sa'],'gold'],['Legs + calves',['lg'],'green']];
const monday=()=>{const m=new Date();m.setDate(m.getDate()-(m.getDay()+6)%7);return m};
function line(v,l=[]){
 if(!v.length)return'<small>No entries yet.</small>';
 const lo=Math.min(...v),r=Math.max(...v)-lo,x=i=>v.length>1?20+i*260/(v.length-1):150,y=n=>r?75-(n-lo)/r*50:50,diff=+(v.at(-1)-v[0]).toFixed(1);
 return`<svg viewBox="0 0 300 105"><polyline points="${v.map((n,i)=>x(i)+','+y(n)).join(' ')}"/>${v.map((n,i)=>`<circle cx="${x(i)}" cy="${y(n)}" r="4"/>${v.length<8||!i||i===v.length-1?`<text x="${x(i)}" y="${y(n)-9}">${n}</text><text x="${x(i)}" y="100">${l[i]||''}</text>`:''}`).join('')}</svg>${v.length>1?`<small>Change: ${diff>0?'+':''}${diff} kg</small>`:''}`}
function log(){
 const rows=Object.entries(store).filter(([,s])=>s.t===tab&&(tab==='w'||s.k==='rest'||s.end||(!s.start&&trained(s)))).sort((a,b)=>b[1].date.localeCompare(a[1].date)||(b[1].start||0)-(a[1].start||0));
 $('recent').textContent=pickDay?'Show all':'Only this day';
 $('hist').innerHTML=(pickDay?rows.filter(([,s])=>s.date===pickDay):rows).map(([id,s])=>`<div class="entry"><div><strong>${esc(s.date)}: ${s.t==='w'?`Body weight ${esc(s.kg)} kg`:esc(W[s.k]?.[0])}</strong>${s.end?`<br>${clock(s.start)} to ${clock(s.end)}, ${Math.round((s.end-s.start)/6e4)} min`:''}${s.t==='w'||s.k==='rest'?'':exs(s).filter(did).map(e=>`<br><small>${esc(e.n)}: ${e.sets.filter(Boolean).length} sets${e.w?`, ${esc(e.w)} kg`:''}${e.r?`, ${esc(e.r)} reps`:''}</small>`).join('')}</div><div class="acts">${s.t==='s'&&s.k!=='rest'?`<button class="copy" data-id="${esc(id)}">Copy</button>`:''}<button class="del" data-id="${esc(id)}">Delete</button></div></div>`).join('')||'<small>Nothing logged.</small>';
 $('hist').querySelectorAll('.copy').forEach(b=>b.onclick=()=>copyWorkout(b.dataset.id));
 $('hist').querySelectorAll('.del').forEach(b=>b.onclick=()=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Confirm?';return}remove(b.dataset.id)})}
function stats(){
 const wk=all().filter(s=>trained(s)&&s.date>=day(monday()));
 $('week').textContent=new Set(wk.map(s=>s.date)).size;
 $('groups').innerHTML=KINDS.map(([n,ks,c])=>{const x=wk.filter(s=>ks.includes(s.k)).length;return`<div class="plate ${c}${x?' on':''}"><b>${x}</b>${n}</div>`}).join('');
 const mins=[...'MTWTFSS'].map((l,i)=>{const d=monday();d.setDate(d.getDate()+i);return[l,Math.round(all().filter(s=>s.end&&s.date===day(d)).reduce((t,s)=>t+(s.end-s.start)/6e4,0))]}),max=Math.max(1,...mins.map(m=>m[1]));
 $('bars').innerHTML=mins.map(([l,v])=>`<div class="bar"><b>${v||''}</b><i style="height:${v/max*70}px"></i><span>${l}</span></div>`).join('');
 const w=all().filter(s=>s.t==='w').reverse().slice(-30);
 $('bw').textContent=w.length?w.at(-1).kg:'–';
 $('chart').innerHTML=line(w.map(x=>Number(x.kg)),w.map(x=>esc(x.date.slice(5))));
 const cm=Number(store.profile?.h),kg=w.length?Number(w.at(-1).kg):0,b=cm&&kg?Math.round(kg/(cm/100)**2*10)/10:0;
 $('bmi').textContent=b?`BMI ${b}: ${b<18.5?'underweight':b<25?'healthy range':b<30?'overweight':'obesity range'}`:cm?'Save your weight at the top to see your BMI.':'Add your height to see your BMI.';
 if(cm&&document.activeElement!==$('ht'))$('ht').value=cm;
 $('mine').innerHTML=Object.entries(store.weights?.m||{}).sort().map(([key,v])=>{const i=key.indexOf('|');return`<div class="entry"><div><strong>${esc(key.slice(i+1))}</strong><br><small>${esc(W[key.slice(0,i)]?.[0])}: ${esc(v.w||'–')} kg × ${esc(v.r||'–')} reps, ${esc(v.s)} sets, ${esc(v.d)}</small></div></div>`}).join('')||'<small>Finish an exercise and it appears here.</small>';
 if(ready)menu();log()}
let tab='s';
function menu(){const wk=all().filter(s=>trained(s)&&s.date>=day(monday())).map(s=>s.k);
 $('pick').innerHTML='<option value="">Choose a muscle group</option>'+Object.entries(W).map(([k,v])=>`<option value="${k}">${wk.includes(k)?'✓ ':''}${v[0]}</option>`).join('');$('pick').value=cur}
function show(){
 const a=active(),L=$('list');$('pick').hidden=!!a;L.innerHTML='';
 if(a)cur=a.k;
 document.body.dataset.k=cur;
 if(!cur)return;
 if(cur==='rest'){L.innerHTML='<button class="go">Log rest day</button>';L.firstChild.onclick=e=>{save(day()+'_rest',{t:'s',k:'rest',date:day()});e.target.textContent='Rest day logged'};return}
 if(!a){sel='';L.innerHTML='<button class="go">Start workout</button>';L.firstChild.onclick=()=>{const t=Date.now();save('s_'+t,{t:'s',k:cur,date:day(),start:t,end:null,ex:[]});show()};return}
 const id='s_'+a.start,k=a.k,put=f=>{const s=structuredClone(store[id]);f(s);save(id,s)};
 const plan=W[k].slice(1).map(l=>l.split('|')[0]),list=[...new Set([...plan,...names(k),...a.ex.map(e=>e.n)])],full=e=>e.sets.every(Boolean),goal=Math.min(plan.length,5);
 L.innerHTML=`<div class="timer"><span>${W[k][0]}</span><strong id="clock"></strong></div><div class="progress"><i id="prog"></i></div><p id="count"></p>
 <h3>${sel?'':a.ex.filter(full).length>=goal?'All planned exercises done':a.ex.some(full)?'Pick your next exercise':'Pick your first exercise'}</h3>
 <div class="next" id="ex">${list.map(n=>{const f=a.ex.some(e=>e.n===n&&full(e));return`<button data-n="${esc(n)}" class="${n===sel?'on':''}${f?' done':''}">${f?'✓ ':''}${esc(n)}${plan.indexOf(n)>4?' (optional)':''}</button>`}).join('')}<button data-n="+">+ New exercise</button></div>
 <div class="row" id="new" hidden><input type="text" id="nn" placeholder="Exercise name" aria-label="New exercise name"><button id="na">Add</button></div><div id="card"></div>`;
 tick();
 const meter=()=>{const n=store[id].ex.filter(full).length;$('count').textContent=`${n} of ${goal} exercises done`;$('prog').style.width=Math.min(100,n/goal*100)+'%'};meter();
 const choose=n=>{sel=n;if(!store[id].ex.some(e=>e.n===n))put(s=>s.ex.push(make(k,n)));show();$('card').scrollIntoView({behavior:'smooth',block:'nearest'})};
 $('ex').onclick=v=>{const n=v.target.closest('button')?.dataset.n;if(n==='+')$('new').hidden=false;else if(n)choose(n)};
 $('na').onclick=()=>{const n=$('nn').value.trim();if(!n)return;save('x_'+Date.now(),{t:'x',k,n,date:''});choose(n)};
 const i=a.ex.findIndex(e=>e.n===sel);
 if(i>=0){const e=a.ex[i],img=PIC[ID[e.n]],d=$('card'),L=store.weights?.m?.[k+'|'+e.n],cx=Object.entries(store).filter(([,x])=>x.t==='x'&&x.n===e.n&&G[k].includes(x.k));
  d.innerHTML=`<h3>${esc(e.n)}</h3>${img?`<img alt="${esc(e.n)}" src="data:image/jpeg;base64,${img}">`:''}
  <div class="row"><label>Weight (kg, optional)<input type="text" data-f="w" value="${esc(e.w)}"></label><label>Reps<input type="text" data-f="r" value="${esc(e.r)}"></label></div>
  <div class="row">${e.sets.map((x,j)=>`<label class="set"><input type="checkbox" data-j="${j}" ${x?'checked':''}>Set ${j+1}</label>`).join('')}</div><div class="ringrow"><svg class="ring" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40"/><circle id="arc" cx="50" cy="50" r="40"/><text id="rt" x="50" y="58"></text></svg><p id="msg" role="status"></p></div><small>${L?`Saved: ${esc(L.w||'–')} kg × ${esc(L.r||'–')} reps, ${esc(L.s)} sets (${esc(L.d)})`:'First time here. Your numbers are saved when you finish.'}</small>
  <div class="row tools"><button data-a="add">+ Add set</button><button data-a="less">− Remove set</button><button data-a="fin">Finish exercise</button></div>
  <div class="row tools"><button data-a="clear">Remove from today</button>${cx.length?'<button data-a="del">Delete from my list</button>':''}</div>`;
  const ring=()=>{const x=store[id].ex[i].sets,n=x.filter(Boolean).length,t=x.length;$('arc').style.strokeDashoffset=251.3*(1-n/t);$('rt').textContent=n+'/'+t;$('msg').textContent=!n?'Tick each set as you finish it.':n===t?'Exercise complete. Nice work!':`Set ${n} done, ${t-n} to go.`;d.classList.toggle('complete',n===t)};ring();
  d.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const z=b.dataset.a;
   if(z==='add'){put(s=>s.ex[i].sets.push(false));show()}
   else if(z==='less'){if(e.sets.length>1){put(s=>s.ex[i].sets.pop());show()}}
   else if(z==='fin'){put(s=>{const x=s.ex[i],n=x.sets.filter(Boolean).length;if(n)x.sets=Array(n).fill(true);else s.ex.splice(i,1)});learn(store[id]);sel='';show()}
   else if(z==='clear'){put(s=>s.ex.splice(i,1));sel='';show()}
   else if(z==='del'){if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete';return}cx.forEach(([xid])=>remove(xid));put(s=>s.ex.splice(i,1));sel='';show()}});
  d.querySelectorAll('input').forEach(el=>el.onchange=()=>{put(s=>{const x=s.ex[i];if(el.dataset.f)x[el.dataset.f]=el.value;else x.sets[el.dataset.j]=el.checked});meter();ring();if(el.dataset.j)restEnd=el.checked&&!full(store[id].ex[i])?Date.now()+90000:0;if(el.dataset.j&&el.checked&&full(store[id].ex[i]))setTimeout(()=>{if(sel===e.n&&active()&&full(store[id].ex[i])){learn(store[id]);sel='';show();$('card').scrollIntoView({behavior:'smooth',block:'nearest'})}},1300);const p=[...$('ex').children].find(b=>b.dataset.n===e.n),f=full(store[id].ex[i]);p.classList.toggle('done',f);p.textContent=(f?'✓ ':'')+e.n})}
 const btn=(text,cls,fn)=>{const b=document.createElement('button');b.textContent=text;b.className=cls;b.onclick=()=>fn(b);L.append(b)};
 btn('Stop and save workout','go',()=>{put(s=>s.end=Date.now());learn(store[id]);cur='';menu();show()});
 btn('Discard workout','wide',b=>{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to discard';return}remove(id);cur='';menu();show()})}
function tick(){const a=active(),el=$('clock');if(!a||!el)return;const t=Math.floor((Date.now()-a.start)/1000),p=n=>String(n).padStart(2,'0');el.textContent=`${Math.floor(t/3600)}:${p(Math.floor(t/60)%60)}:${p(t%60)}`}
setInterval(tick,1000);
$('pick').onchange=e=>{cur=e.target.value;show()};
$('date').onchange=e=>{pickDay=e.target.value;log()};
$('recent').onclick=()=>{if(!$('date').value)$('date').value=$('wkdate').value=day();$('wkdate').onchange();pickDay=pickDay?'':$('date').value;log()};
document.querySelector('.tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;tab=b.dataset.tab;[...b.parentNode.children].forEach(x=>x.classList.toggle('on',x===b));log()};
$('addkg').onclick=()=>{const kg=+$('kg').value;if(kg>0){const t=Date.now();save('w_'+t,{t:'w',date:day(),start:t,kg});$('kg').value=''}};
function start(msg){stats();if(ready)return;ready=true;$('status').textContent=msg;menu();$('date').value=day();$('pick').disabled=$('addkg').disabled=false;show()}
(async()=>{
 const db=await window.claude?.use('db'),user=await window.claude?.use('user'),uid=await user?.id();
 if(db&&uid){col=db.collection('data/users/'+uid);
  col.onSnapshot(q=>{if(q.metadata?.fromCache&&!q.docs.length)return;q.docs.forEach(x=>{if(!gone.has(x.id))store[x.id]=structuredClone(x.data())});start('Your log is saved to your account')},()=>$('status').textContent='Could not load your log. Reload to try again.')}
 else{try{store=JSON.parse(localStorage.getItem('gym'))||{}}catch(e){}start('Saved on this device only')}
})();
setInterval(()=>{const b=$('rest'+'bar'),left=Math.ceil((restEnd-Date.now())/1000);b.hidden=left<=0||!active();if(!b.hidden)b.textContent=`Rest ${left}s · tap to skip`},500);
$('restbar').onclick=e=>{restEnd=0;e.target.hidden=true};
async function saveFile(filename,data,type){
 const d=await window.claude?.use('downloads');if(d)return d.save({filename,data});
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=filename;a.click()}
$('export').onclick=()=>{if(ready)saveFile(`repsync-${day()}.json`,JSON.stringify(store),'application/json').catch(()=>$('bmsg').textContent='The backup was not saved.')};
function week(){const d=new Date(($('wkdate').value||day())+'T12:00');d.setDate(d.getDate()-(d.getDay()+6)%7);const from=day(d);d.setDate(d.getDate()+6);return[from,day(d)]}
const cell=v=>{let t=String(v??'');if(/^[=+\-@]/.test(t))t="'"+t;return'"'+t.replace(/"/g,'""')+'"'};
$('wkdate').onchange=()=>$('wkmsg').textContent=`Week: ${week().join(' to ')}`;
$('csv').onclick=()=>{if(!ready)return;const[from,to]=week(),rows=[];
 all().reverse().filter(s=>s.date>=from&&s.date<=to).forEach(s=>{
  if(s.t==='w')rows.push([s.date,'Body weight','','','','','',s.kg,'']);
  else if(s.t==='s'){const head=[s.date,W[s.k]?.[0],s.start?clock(s.start):'',s.end?clock(s.end):'',s.end?Math.round((s.end-s.start)/6e4):''];
   if(s.k==='rest')rows.push([...head,'','','','']);else exs(s).filter(did).forEach(e=>rows.push([...head,e.n,e.sets.filter(Boolean).length,e.w,e.r]))}});
 if(!rows.length){$('wkmsg').textContent=`Nothing logged from ${from} to ${to}.`;return}
 rows.unshift(['Date','Muscle group','Start','End','Minutes','Exercise','Sets done','Weight (kg)','Reps']);
 saveFile(`repsync-week-${from}.csv`,'\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv').then(()=>$('wkmsg').textContent=`Exported ${from} to ${to}.`,()=>$('wkmsg').textContent='The export was not saved.')};
$('addht').onclick=()=>{if(!ready)return;const v=Number($('ht').value);if(v>=100&&v<=250)save('profile',{t:'p',date:'',h:v});else $('bmi').textContent='Enter your height in cm, for example 170.'};
$('import').onchange=async e=>{if(!ready)return;try{
 const good=Object.entries(JSON.parse(await e.target.files[0].text())).filter(([id,d])=>/^[\w-]{1,60}$/.test(id)&&['s','w','x','p','l'].includes(d?.t)&&/^(\d{4}-\d\d-\d\d)?$/.test(d.date));
 good.forEach(([id,d])=>save(id,d));$('bmsg').textContent=`Restored ${good.length} entries.`;show()}catch(err){$('bmsg').textContent='That file is not a RepSync backup.'}e.target.value=''};
if(!window.claude&&'serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
function learn(s){const m={...store.weights?.m};exs(s).filter(did).forEach(e=>m[s.k+'|'+e.n]={w:e.w,r:e.r,s:e.sets.length,d:s.date});save('weights',{t:'l',date:'',m})}
function copyWorkout(id){
 if(active()){$('status').textContent='Finish or discard your current workout before copying another.';return}
 const o=store[id];if(!o)return;const t=Date.now();
 save('s_'+t,{t:'s',k:o.k,date:day(),start:t,end:null,ex:exs(o).filter(did).map(e=>({n:e.n,w:e.w,r:e.r,sets:e.sets.map(()=>false)}))});
 cur=o.k;sel='';menu();show();window.scrollTo({top:0,behavior:'smooth'})}
$('wcsv').onclick=()=>{const rows=[['Muscle group','Exercise','Weight (kg)','Reps','Sets','Last updated'],...Object.entries(store.weights?.m||{}).sort().map(([key,v])=>{const i=key.indexOf('|');return[W[key.slice(0,i)]?.[0],key.slice(i+1),v.w,v.r,v.s,v.d]})];
 saveFile('repsync-weights.csv','\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv').catch(()=>{})};
