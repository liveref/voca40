const $=id=>document.getElementById(id),A=$('audio'),pad=x=>String(x).padStart(2,'0'),svg=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'
const icons={edit:'M4 16L16 4Q18 2 20 4T20 8L8 20L3 21Z M14 6L18 10',hide:'M2 12Q12 -3 22 12Q12 27 2 12 M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',prev:'M6 5V19 M18 5L8 12L18 19Z',next:'M18 5V19 M6 5L16 12L6 19Z',again:'M4 4V10H10 M4 10A8.5 8.5 0 1 1 5 17',loop:'M4 10V8Q4 5 7 5H20L17 2M20 5L17 8 M20 14V16Q20 19 17 19H4L7 16 M4 19L7 22'}
for(let k in icons)$(k).innerHTML=svg(icons[k])
let state={n:0,m:1,marks:{},edits:{}}
try{Object.assign(state,JSON.parse(localStorage.getItem('v40')||'{}'))}catch{}
let {n,m}=state,review=false,repeat=false,shown=true,queue=[],src='',pos=0,serial=0,playing=false,frame
const save=()=>{try{localStorage.setItem('v40',JSON.stringify({...state,n,m}))}catch{$('msg').textContent='이 브라우저에서 진도를 저장할 수 없어요.'}}
const day=()=>Math.floor(n/30),idx=()=>n%30,nameOf=i=>state.edits[i]||words[i],time=()=>T[day()][m],start=()=>time()[idx()],len=()=>time()[idx()+1]-start(),clock=t=>Math.floor(t/60)+':'+pad(Math.floor(t%60))
const url=()=>encodeURI('https://upfile.neungyule.com/file_nebooks/mp3/초중고/Voca/능률VOCA_고등 기본_DAY '+pad(day()+1)+['_표제어','_표제어_뜻',''][m]+'.mp3')
for(let i=1;i<=40;i++)$('day').add(new Option('DAY '+pad(i),i-1))
function list(){
 const q=$('search').value.trim().toLowerCase(),root=$('list')
 root.replaceChildren()
 queue=words.map((_,i)=>i).filter(i=>(review?state.marks[i]===1:q||Math.floor(i/30)===day())&&nameOf(i).toLowerCase().includes(q))
 $('count').textContent=queue.filter(i=>state.marks[i]===2).length+' / '+queue.length+' 완료'
 if(!queue.length)root.textContent=q?'일치하는 단어가 없어요.':'복습할 단어가 없어요.'
 for(let i of queue){
 let b=document.createElement('button'),s=document.createElement('span'),v=document.createElement('b')
 s.textContent=(review||q?pad(Math.floor(i/30)+1)+' · ':'')+pad(i%30+1)
 b.append(s,$('blind').checked?'••••':nameOf(i),v)
 if(i===n)b.className='on'
 if(state.marks[i]===1){v.textContent='↻';v.className='rev'}else if(state.marks[i]===2)v.textContent='✓'
 b.onclick=()=>go(i,true);root.append(b)
 }
 let cur=root.querySelector('.on')
 if(cur)root.scrollTop+=cur.getBoundingClientRect().top-root.getBoundingClientRect().top-105
}
function updateWord(){
 $("gloss").textContent=shown?meaning(n).split("/").map(x=>"["+x[0]+"] "+x.slice(1)).join("  "):""
 $('word').textContent=shown?nameOf(n):'철자 확인'
 $('hide').classList.toggle('on',!shown)
}
function render(){
 if(reading)drawBook()
 $('day').value=day();$('day').style.display=review?'none':'block'
 $('review').textContent='복습함 '+Object.values(state.marks).filter(v=>v===1).length
 $('all').className=review?'':'on';$('review').className=review?'on':''
 $('title').textContent=review?'복습함':'Day '+pad(day()+1)
 let total=Object.values(state.marks).filter(v=>v===2).length
 $('score').textContent=total+' / 1,200';$('fill').style.width=total/12+'%'
 $('num').textContent=pad(idx()+1)+' / 30'
 $('listTitle').textContent=review?'복습할 단어':'단어 목록'
 $('dayPrev').hidden=$('dayNext').hidden=review||reading
 $('dayPrev').disabled=!day();$('dayNext').disabled=day()===39
 $('title').hidden=!reading&&!review
 $('day').style.display=reading||review?'none':'block'
 $('all').classList.toggle('on',!review&&!reading)
 
 Array.from($('modes').children).forEach((b,i)=>b.className=i===m?'on':'')
 $('mark').className=state.marks[n]===1?'active':''
 $('done').className=state.marks[n]===2?'active':''
 updateWord();list()
 $('wave').innerHTML=Array.from(W[day()][m][idx()],c=>'<i style="height:'+(4+(c.charCodeAt(0)-65)*2)+'px"></i>').join('')
 $('end').textContent=clock(len());paint();save()
}
function paint(){
 if(reading)$("bp").textContent=playing?"일시정지":"듣기"
 $('now').textContent=clock(pos)
 let bars=$('wave').children
 for(let j=0;j<bars.length;j++)bars[j].className=j<=pos/len()*bars.length?'lit':''
 $('play').innerHTML=svg(playing?'M9 5V19 M15 5V19':'M7 4L20 12L7 20Z')
 $('play').setAttribute('aria-label',playing?'일시정지':'재생')
}
function stop(){serial++;playing=false;A.pause();cancelAnimationFrame(frame);paint()}
function go(i,run=false){stop();n=i;pos=0;shown=!$('blind').checked;$('msg').textContent='';render();if(run)play()}
function move(delta,run=true,wrap=true){
 let k=queue.indexOf(n),j=k+delta
 if(!queue.length||(!wrap&&j>=queue.length)){stop();pos=0;paint();return}
 go(queue[(j+queue.length)%queue.length],run)
}
function finish(){
 if(!playing)return
 stop();pos=0;paint()
 if(repeat)play()
 else if($('auto').checked)move(1,true,false)
}
function fail(){stop();$("berr").textContent="음원 연결 실패 · 다시 시도해 주세요.";src='';$('msg').textContent='원음을 불러오지 못했어요. 다시 재생하거나 아래 NE능률 공식 듣기를 이용해 주세요.'}
async function play(){
 $("berr").textContent=""
 const id=++serial
 playing=true;paint();$('msg').textContent=''
 try{
 if(src!==url()){src=url();A.src=src;A.load()}
 A.onloadedmetadata=()=>{if(id===serial)A.currentTime=start()+pos}
 A.playbackRate=parseFloat($('speed').value)
 A.currentTime=start()+pos
 await A.play()
 if(id!==serial)return
 function tick(){
 if(id!==serial)return
 if(!A.seeking&&A.readyState>=2){pos=Math.max(0,A.currentTime-start());if(pos>=len()-.035)return finish();paint()}
 frame=requestAnimationFrame(tick)
 }
 tick()
 }catch(e){if(id===serial)fail()}
}
A.onended=finish;A.ontimeupdate=()=>{if(playing&&!A.seeking&&A.currentTime>=start()+len())finish()}
$('play').onclick=()=>playing?stop():play()
$('again').onclick=()=>{stop();pos=0;play()}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1)
$('wave').onclick=e=>{let r=$('wave').getBoundingClientRect();stop();pos=Math.max(0,Math.min(len()-.1,(e.clientX-r.left)/r.width*len()));play()}
$('speed').onchange=()=>A.playbackRate=parseFloat($('speed').value)
$('loop').onclick=()=>{$('loop').classList.toggle('on',repeat=!repeat)}
$('blind').onchange=()=>{shown=!$('blind').checked;updateWord();list()}
$('hide').onclick=$('word').onclick=()=>{shown=!shown;updateWord()}
Array.from($('modes').children).forEach((b,i)=>b.onclick=()=>{m=i;go(n,true)})
$('day').onchange=()=>{$('search').value='';go(30*Number($('day').value))}
$('search').oninput=list
$('all').onclick=()=>{review=false;$('search').value='';go(n)}
$('review').onclick=()=>{
 let i=words.findIndex((w,i)=>state.marks[i]===1)
 if(i<0){$('msg').textContent='‘다시 공부’를 누르면 복습함에 추가돼요.';return}
 review=true;$('search').value='';go(i)
}
function mark(v){
 let k=queue.indexOf(n),next=queue[k+1]
 state.marks[n]=state.marks[n]===v?0:v
 if(review&&state.marks[n]!==1){
 $('search').value=''
 if(next==null)next=words.findIndex((w,i)=>state.marks[i]===1)
 if(next<0){review=false;go(n);$('msg').textContent='복습을 모두 마쳤어요.'}else go(next)
 }else if(!review&&state.marks[n]&&next!=null)go(next)
 else render()
}
$('mark').onclick=()=>mark(1);$('done').onclick=()=>mark(2)
$('edit').onclick=()=>{stop();$('correct').value=nameOf(n);$('dialog').showModal()}
$('cancel').onclick=()=>$('dialog').close()
$('form').onsubmit=e=>{e.preventDefault();let s=$('correct').value.trim();if(!s)return;state.edits[n]=s;$('dialog').close();shown=true;render()}
let reading=false
state.rounds??={}
const meaning=i=>nameOf(i)===words[i]?defs[i]:'※철자 수정됨 · 원음으로 확인'
$('bd').innerHTML=$('day').innerHTML
function drawBook(){
 let d=day(),first=d*30
 $('bd').value=d;$('bm').selectedIndex=m;$('chain').checked=$('auto').checked
 $('backDay').disabled=!d;$('forwardDay').disabled=d===39
 let area=$('spread');area.replaceChildren()
 const num=i=>String(i+1).padStart(4,'0')
 function totals(){
 let counts=[0,0]
 for(let i=first;i<first+30;i++)for(let k of [0,1])if(state.rounds[i]&(1<<k))counts[k]++
 $('rounds').textContent='1회독 '+counts[0]+' / 30　·　2회독 '+counts[1]+' / 30'
 }
 totals()
 for(let a of [first,first+15]){
 let leaf=document.createElement('div');leaf.className='leaf'
 leaf.innerHTML='<h2>DAY <strong>'+pad(d+1)+'</strong><small>'+num(a)+' – '+num(a+14)+'</small></h2>';area.append(leaf)
 for(let i=a;i<a+15;i++){
 let el=document.createElement('div');el.className='entry'+(n===i?' current':'')
 el.innerHTML='<div class="checks"><input type="checkbox"><input type="checkbox"><small>'+num(i)+'</small></div><button class="en"></button><button class="kr"></button><button class="hear" aria-label="'+num(i)+' 듣기">'+svg('M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19')+'</button>'
 el.querySelectorAll('input').forEach((c,k)=>{
 c.checked=!!(state.rounds[i]&(1<<k));c.setAttribute('aria-label',num(i)+' '+(k+1)+'회독')
 c.onchange=()=>{state.rounds[i]=(state.rounds[i]||0)^(1<<k);save();totals()}
 })
 const listen=()=>{if(i===n&&playing)stop();else go(i,true)}
 let [en,kr,hear]=el.querySelectorAll('button')
 hear.onclick=listen
 function show(b,mask){
 b.replaceChildren();b.classList.toggle('covered',mask)
 if(mask){b.textContent=b===en?'단어 보기':'뜻 보기';b.onclick=()=>show(b,false);return}
 if(b===en){b.textContent=nameOf(i);b.onclick=$('maskE').checked?()=>show(b,true):listen}
 else{
 for(let v of meaning(i).split('/')){
 let s=document.createElement('span'),p=document.createElement('b');p.textContent=v[0];s.append(p,v.slice(1));b.append(s)
 }
 b.onclick=$('maskK').checked?()=>show(b,true):listen
 }
 }
 show(en,$('maskE').checked);show(kr,$('maskK').checked);leaf.append(el)
 }
 }
 if($("chain").checked)requestAnimationFrame(()=>{if(reading)area.querySelector('.current')?.scrollIntoView({block:'nearest'})})
}
function mode(on){
 reading=on;document.body.classList.toggle('reading',on);$('mini').classList.toggle('on',on);$('all').style.background=on?'transparent':'';$('all').style.color=on?'inherit':''
 $('search').value='';review=false;repeat=false;$('loop').classList.remove('on');go(n);window.scrollTo(0,0)
}
$('mini').onclick=()=>mode(true)
$('card').onclick=()=>mode(false)
for(let id of ['all','review'])$(id).addEventListener('click',()=>{if(reading)mode(false)},true)
$('maskE').onchange=$('maskK').onchange=drawBook
$('bd').onchange=()=>{go(30*Number($('bd').value));window.scrollTo(0,0)}
$('backDay').onclick=()=>{$('bd').value=day()-1;$('bd').onchange()}
$('forwardDay').onclick=()=>{$('bd').value=day()+1;$('bd').onchange()}
$('bm').onchange=()=>{m=$('bm').selectedIndex;go(n,playing)}
$('bp').onclick=()=>playing?stop():play()
$('chain').onchange=()=>$('auto').checked=$('chain').checked
go(n)

$('dayPrev').onclick=()=>{$('day').value=day()-1;$('day').onchange()}
$('dayNext').onclick=()=>{$('day').value=day()+1;$('day').onchange()}
