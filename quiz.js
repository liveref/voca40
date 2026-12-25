const Q=$('quiz'),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
state.history??=[];state.missed??={};
const normalize=s=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ')
function senses(i){
 const set=new Set()
 const add=x=>{x=normalize(x).replace(/[~·\s]/g,'');if(x)set.add(x)}
 for(const part of defs[i].split('/')){
 for(let v of part.slice(1).split(/\d+\.\s*|,\s*/)){
 if(!v.trim())continue
 for(let t of [v.replace(/\[.*?\]/g,''),v.replace(/[가-힣]+\[(.*?)\]/g,'$1')]){
 add(t.replace(/[()]/g,''));add(t.replace(/\(.*?\)/g,''))
 }
 }
 }
 return set
}
function grade(i,dir,raw){
 let a=normalize(raw)
 if(!a)return false
 if(dir==='en')return a===normalize(nameOf(i))
 const keys=senses(i),parts=a.split(/[,，/;·]+/).map(x=>x.replace(/[~\s]/g,'')).filter(Boolean)
 return parts.length>0&&parts.every(x=>keys.has(x))
}
const definition=i=>defs[i].split('/').map(v=>'['+v[0]+'] '+v.slice(1)).join(' · ')
const typ={en:'영어 쓰기',ko:'뜻 쓰기',mix:'섞어서 풀기'}
const ids=()=>words.map((_,i)=>i)
function scope(s){
 return ids().filter(i=>(s==='all'||(s==='wrong'?state.missed[i]:s==='review'?state.marks[i]===1:Math.floor(i/30)===Number(s)))&&nameOf(i)===words[i])
}
function draw(html){
 Q.innerHTML=html+'<small class="muted">0024번부터는 음성 인식 철자와 학습용 기본 뜻을 기준으로 채점합니다. 직접 수정한 철자가 원래와 다른 항목은 출제에서 제외합니다. 기록은 현재 브라우저에 저장됩니다.</small><p id="storewarn" role="status"></p>'
 if($('msg').textContent.includes('저장할 수'))$('storewarn').textContent=$('msg').textContent
 window.scrollTo(0,0)
}
function setup(){
 const last=state.history[0],wrong=scope('wrong').length
 draw('<div class="row"><h2>단어 시험</h2><span class="tag">남은 오답 '+wrong+'개</span></div>'+
 (state.session?'<div class="sheet row">진행 중 · '+(state.session.at+1)+' / '+state.session.items.length+'<button class="primary" id="resume">이어서 풀기</button></div>':'')+
 '<article><span class="tag">VOCA 40   /   TEST</span><h2>출제 방식</h2><div class="tabs" id="types"><button data-t="en">영어 쓰기</button><button data-t="ko">뜻 쓰기</button><button data-t="mix">혼합</button></div><p id="guide"></p>'+
 '<div class="qgrid"><label>시험 범위<select id="range">'+Array.from({length:40},(_,d)=>'<option value="'+d+'">DAY '+pad(d+1)+'</option>').join('')+'<option value="all">전체 40일</option><option value="review">복습함</option><option value="wrong">남은 오답</option></select></label><label>문항 수<select id="size"><option>5</option><option>10</option><option>20</option><option selected>30</option><option value="0">범위 전체</option></select></label></div><b>채점 방식</b><div class="tabs" id="grading"><button id="batch">일괄 채점</button><button id="each">한 문제씩 채점</button></div><p id="how"></p><p id="desc"></p><button class="primary wide" id="begin"></button></article>'+
 '<article><div class="row"><h2>최근 시험 기록</h2>'+(last?'<button id="last" class="soft">최근 결과 보기</button>':'')+'</div>'+
 (state.history.slice(0,8).map(h=>'<div class="row qrow"><div>'+esc(h.label)+'<small>'+esc(h.date)+' · '+h.right+' / '+h.total+'개</small></div><b>'+h.score+'점</b></div>').join('')||'<p>첫 시험을 마치면 여기에 점수가 기록돼요.</p>')+'</article>')
 if(last)$('last').onclick=result
 if(state.session)$('resume').onclick=question
 $('range').value=day()
 let instant=!!state.instant
 function toggle(val){
  instant=val
  $('each').className=val?'on':''
  $('batch').className=val?'':'on'
  $('how').textContent=val?'한 문제를 풀 때마다 내 답과 정답을 비교한 뒤 다음으로 넘어갑니다.':'모두 푼 뒤 한 번에 채점합니다. 제출 전에는 이전 답을 바꿀 수 있어요.'
 }
 $('each').onclick=()=>toggle(true);$('batch').onclick=()=>toggle(false);toggle(instant)
 let type=state.testType||'en'
 function update(){
 for(const b of $('types').children)b.className=b.dataset.t===type?'on':''
 $('guide').textContent=type==='en'?'한글 뜻을 보고 영어 철자를 쓰세요. 대소문자는 구분하지 않아요.':type==='ko'?'영단어를 보고 등록된 한글 뜻 중 하나를 쓰세요.':'영어 철자와 한글 뜻을 번갈아 써 보세요.'
 let pool=scope($('range').value),count=Math.min(pool.length,+$('size').value||pool.length)
 $('desc').textContent='출제 가능 '+pool.length+'개 · 무작위 순서 · 빈칸은 오답 처리'
 $('begin').disabled=!count;$('begin').textContent=count?count+'문제 시작하기':'출제할 단어가 없어요'
 }
 for(const b of $('types').children)b.onclick=()=>{type=b.dataset.t;update()}
 $('range').onchange=$('size').onchange=update;update()
 $('begin').onclick=()=>{
 let pool=scope($('range').value)
 for(let i=pool.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
 state.testType=type
 startQuiz(pool.slice(0,+$('size').value||pool.length).map((i,j)=>({i,dir:type==='mix'?(j%2?'ko':'en'):type})),$('range').selectedOptions[0].textContent+' · '+typ[type],instant)
 }
}
function startQuiz(items,label,instant=!!state.instant){
 if(!items.length)return
 if(state.session&&!confirm('진행 중인 시험을 종료하고 새 시험을 시작할까요?'))return
 state.instant=instant;state.session={items,label:label+' · '+(instant?'한 문제씩 채점':'일괄 채점'),instant,at:0};save();question()
}
function clue(i){
 const same=ids().filter(j=>defs[i]===defs[j]&&nameOf(j)!==nameOf(i))
 if(!same.length)return ''
 const w=nameOf(i)
 let k=1
 while(k<w.length-1&&same.some(j=>nameOf(j).startsWith(w.slice(0,k))))k++
 return ' · '+w.slice(0,k)+'… ('+w.length+'자)'
}
function question(){
 let s=state.session,a=s.items[s.at],en=a.dir==='en',last=s.at===s.items.length-1
 draw('<article><div class="row"><b>'+esc(s.label)+'</b><button id="pauseQ">저장하고 나가기</button></div><div class="bar"><div style="width:'+100*s.at/s.items.length+'%"></div></div><p class="row"><span>'+typ[a.dir]+'</span><b>'+(s.at+1)+' / '+s.items.length+'</b></p><div class="prompt">'+esc(en?definition(a.i)+clue(a.i):nameOf(a.i))+'</div><form id="response"><label for="answer">'+(en?'영어 단어 또는 숙어':'한글 뜻 한 가지')+'</label><input id="answer" maxlength="140" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" lang="'+(en?'en':'ko')+'" placeholder="답을 직접 입력하세요"><div class="row"><button type="button" id="before" '+(s.at?'':'disabled')+'>이전</button><button type="button" id="skip">모르겠어요</button><button class="primary" id="advance">'+(last?'채점하기':'다음 →')+'</button></div></form><p id="hint" role="status"></p></article>')
 let input=$('answer');input.value=a.raw||'';input.oninput=()=>{a.raw=input.value;save()};if(!a.checked)input.focus({preventScroll:true})
 $('pauseQ').onclick=setup;$('before').onclick=()=>{s.at--;save();question()}
 if(s.instant){
  $('before').hidden=true
  $('advance').textContent='채점하기'
  if(a.checked){feedback();return}
 }
 function feedback(){
  let good=s.items.slice(0,s.at+1).filter(x=>x.ok).length
  $('response').innerHTML='<div class="sheet verdict '+(a.ok?'yes':'no')+'" role="status"><div class="row"><b>'+(a.manual?'직접 인정':a.ok?'정답이에요':'다시 기억해 보세요')+'</b><small>정답 '+good+' / '+(s.at+1)+'</small></div><p>내 답　'+esc(a.raw||'미응답')+'</p><strong>'+esc(a.word)+'</strong><div>'+esc(definition(a.i))+'</div></div><div class="row"><div id="override"></div><button type="button" class="primary" id="continue">'+(last?'최종 결과 보기':'다음 문제 →')+'</button></div>'
  if(!en&&a.raw&&(!a.ok||a.manual)){
   let btn=document.createElement('button')
   btn.className='soft';btn.type='button';btn.textContent=a.manual?'인정 취소':'같은 뜻으로 인정'
   btn.onclick=()=>{a.ok=a.manual=!a.manual;save();feedback()};$('override').append(btn)
  }
  $('response').onsubmit=e=>e.preventDefault()
  $('continue').onclick=advance
  $('continue').focus({preventScroll:true})
  Q.querySelector('.bar div').style.width=100*(s.at+1)/s.items.length+'%'
 }
 function submitOne(){
  if(!s.instant)return advance()
  a.raw=a.raw.trim();a.word=nameOf(a.i);a.ok=grade(a.i,a.dir,a.raw);a.checked=true
  save();question()
 }
 function advance(){if(last)finishQuiz();else{s.at++;save();question()}}
 $('skip').onclick=()=>{a.raw='';submitOne()}
 $('response').onsubmit=e=>{e.preventDefault();a.raw=input.value;if(!a.raw.trim()){$('hint').textContent='답을 쓰거나 ‘모르겠어요’를 눌러 주세요.';return}submitOne()}
}
function finishQuiz(){
 let s=state.session
 for(const a of s.items){
 if(!a.checked){a.raw=(a.raw||'').trim();a.ok=grade(a.i,a.dir,a.raw);a.word=nameOf(a.i)}
 a.previous=state.marks[a.i]||0
 if(a.ok)delete state.missed[a.i]
 else{state.missed[a.i]=true;state.marks[a.i]=1}
 }
 state.last=s;delete state.session
 state.history.unshift({label:s.label,total:s.items.length,date:new Date().toLocaleString('ko-KR',{timeZone:'Asia/Seoul'})})
 state.history.length=Math.min(state.history.length,30);scoreQuiz();result()
}
function scoreQuiz(){
 let h=state.history[0];h.right=state.last.items.filter(a=>a.ok).length;h.score=Math.round(100*h.right/h.total);save()
 $('review').textContent='복습함 '+Object.values(state.marks).filter(x=>x===1).length
}
function result(){
 const s=state.last,h=state.history[0],miss=s.items.filter(a=>!a.ok)
 draw('<article><span class="tag">'+esc(h.label)+'</span><div class="row"><h2 class="big">'+h.score+'점</h2><b>정답 '+h.right+'개 · 오답 '+miss.length+'개</b></div><div class="bar"><div style="width:'+h.score+'%"></div></div><p>'+(miss.length?'틀린 단어는 복습함에 저장했어요. 재시험에서 맞히면 남은 오답에서 빠지고 복습함에는 유지됩니다.':'전부 맞혔어요! 다른 방향으로도 시험해 보세요.')+'</p><div class="qtools">'+(miss.length?'<button class="primary" id="retry">오답 '+miss.length+'개 재시험</button>':'')+'<button class="soft" id="newQuiz">새 시험</button></div></article><article><h2>답안 확인</h2><p>등록된 뜻과 표현만 다른 경우 직접 정답으로 인정할 수 있어요.</p><div id="answers"></div></article>')
 $('newQuiz').onclick=setup
 if(miss.length)$('retry').onclick=()=>startQuiz(miss.map(({i,dir})=>({i,dir})),'오답 재시험',!!s.instant)
 const rows=$('answers')
 for(const a of [...miss,...s.items.filter(a=>a.ok)]){
 let r=document.createElement('div');r.className='qrow'
 r.innerHTML='<div class="row"><strong>'+String(a.i+1).padStart(4,'0')+'　'+esc(a.word)+'</strong><b class="'+(a.ok?'good':'bad')+'">'+(a.manual?'직접 인정':a.ok?'정답':'오답')+'</b></div>'+esc(definition(a.i))+'<small>'+typ[a.dir]+' · 내 답　'+esc(a.raw||'미응답')+'</small>'
 if(a.dir==='ko'&&a.raw&&(!a.ok||a.manual)){
 let btn=document.createElement('button');btn.className='soft';btn.textContent=a.manual?'인정 취소':'같은 뜻으로 인정'
 btn.onclick=()=>{a.ok=a.manual=!a.manual;if(a.ok){delete state.missed[a.i];if(state.marks[a.i]===1)state.marks[a.i]=a.previous}else{state.missed[a.i]=true;state.marks[a.i]=1}scoreQuiz();let y=window.scrollY;result();window.scrollTo(0,y)}
 r.append(btn)
 }
 rows.append(r)
 }
}
$('exam').onclick=()=>{stop();Q.hidden=false;document.body.classList.add('testing');setup()}
for(const id of ['all','review','mini'])$(id).addEventListener('click',()=>{if(!Q.hidden){Q.hidden=true;document.body.classList.remove('testing');render()}},true)
