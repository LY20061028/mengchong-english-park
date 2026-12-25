// The paths follow the original V5 artwork in a 574 x 1021 coordinate system.
// Each sprite has its own viewBox, so adjacent artwork cannot bleed through.
const sprites={
  banner:['rewards','84 60 408 130',
    'M132 100 Q147 73 277 66 Q394 66 445 100 L443 114 Q469 118 486 128 L467 151 L480 184 Q473 187 401 173 L400 157 Q287 139 175 157 L175 173 L99 186 L96 180 L107 151 L90 129 Q108 118 132 114 Z'],
  star:['rewards','230 153 115 109',
    'M278 163 Q287 149 297 163 L310 181 Q344 187 342 198 Q342 205 324 223 L326 246 Q324 266 287 246 Q248 267 249 245 L251 223 Q228 202 234 192 Q239 185 265 181 Z'],
  kitten:['letters','35 385 242 248',
    'M85 470 Q65 396 123 429 Q140 418 154 418 Q174 360 204 428 Q222 439 225 459 L239 460 L238 472 Q260 441 268 460 Q269 467 261 474 Q280 498 255 506 Q235 539 218 546 L217 580 L211 589 Q267 592 269 609 Q253 629 144 630 Q39 623 41 605 L54 593 Q52 585 50 546 Q32 530 49 515 Q80 503 86 555 L88 567 L118 528 L103 520 L90 530 L86 515 L77 512 L79 502 L89 499 Z M50 474 Q52 465 60 468 Q70 455 73 483 Q56 490 50 474 Z M218 413 Q224 405 229 413 Q242 407 242 422 L225 434 Q217 423 218 413 Z'],
  buddy:['rewards','180 622 190 170',
    'M208 665 Q206 608 240 641 Q257 637 275 642 Q313 604 312 666 L330 679 L330 701 L308 722 L316 727 Q350 685 365 712 Q370 724 352 728 Q342 754 317 751 Q336 787 305 779 L286 769 L275 770 Q272 793 248 785 L241 771 Q220 763 225 734 Q181 719 188 701 Q190 690 203 693 L190 685 L193 672 L204 675 Z']
}
function sprite(name,id=name){
  const [sheet,box,path]=sprites[name]
  const clip='v5-'+id
  return `<svg aria-hidden="true" viewBox="${box}" xmlns="http://www.w3.org/2000/svg">
    <defs><clipPath id="${clip}"><path d="${path}"/></clipPath></defs>
    <image href="${sheet}.jpg" width="574" height="1021" preserveAspectRatio="none" clip-path="url(#${clip})"/>
  </svg>`
}
const units=['apple 苹果 🍎,banana 香蕉 🍌,grape 葡萄 🍇,pear 梨 🍐,orange 橙子 🍊,peach 桃子 🍑,lemon 柠檬 🍋,melon 甜瓜 🍈,cherry 樱桃 🍒,kiwi 猕猴桃 🥝','cat 猫 🐱,dog 狗 🐶,pig 猪 🐷,duck 鸭子 🦆,cow 牛 🐮,fish 鱼 🐟,bird 鸟 🐦,bear 熊 🐻,lion 狮子 🦁,fox 狐狸 🦊'].map(s=>s.split(',').map(x=>{let [w,c,e]=x.split(' ');return {w,c,e}}))
// 码工 C：优先采用统一 120 词库中的游戏单元映射（unit 0/1 与原 20 词一致）
if(window.PET_GAME_UNITS&&window.PET_GAME_UNITS.length>=2){for(let i=0;i<2;i++){if(window.PET_GAME_UNITS[i]){units[i]=window.PET_GAME_UNITS[i].map(function(x){return {w:x.w,c:x.c,e:x.e};});}}}
const $=s=>document.querySelector(s),main=$('main'),dlg=$('dialog')
const mascots=['xueqiu','xiaoju','huhu','doudou','tuantuan','tengteng']
const mascot=game=>'art/pet_'+mascots[game]+'.png'
$('.closePause').innerHTML=icons.ic_close
const names=['单词连一连','字母大冒险','双人抢答赛','拼写大作战','语法小侦探','情景对话']
const abc=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const grammar=['She have two cats.|have|has|having|hadly','He like apples.|like|likes|liking|lik','I am ten year old.|year|years|yeares|yers','We play football yesterday.|play|played|plays|playing','I see three dog.|dog|dogs|doges|dogg','This is a bananna.|bananna|banana|banane|bannana','They is happy.|is|are|am|be','It rain yesterday.|rain|rained|rains|raining','I like orenges.|orenges|oranges|orangs|orangees'].map(s=>{let [text,bad,key,...rest]=s.split('|');return {text,bad,key,rest}})
const talks=[
['餐厅点餐','What would you like?','A sandwich, please.','I am seven.','It is blue.'],
['餐厅点餐','Would you like some water?','Yes, please.','At school.','I am Tom.'],
['认识朋友','What is your name?','My name is Amy.','It is red.','Two pears.'],
['认识朋友','How old are you?','I am eight.','On the desk.','It is a book.'],
['街头问路','Where is the park?','It is next to the school.','I like milk.','Nice to meet you.'],
['街头问路','How can I get to the zoo?','Turn left here.','It is a cat.','I am fine.'],
['动物园','What animal do you like?','I like pandas.','I am six.','Good morning.'],
['水果店','How many apples do you want?','Three, please.','It is sunny.','I can swim.']
].map(([scene,text,key,...rest])=>({scene,text,key,rest}))
const btn=(label,fn,cls='',off=false)=>'<button class="'+cls+'" onclick="'+fn+'" '+(off?'disabled':'')+'>'+label+'</button>'
let db={wrong:{},master:{},history:[],grade:1},warning=''
// 与码工B首页/错题本/学情共用同一份本地存档（petGamesV1）；兼容旧版四游戏留下的扁平错题结构
try{Object.assign(db,JSON.parse(localStorage.getItem('petGamesV1')))}catch{}
for(const k of Object.keys(db.wrong||{})){const v=db.wrong[k];if(v&&!v.q){db.wrong[k]={q:{w:v.w||k,c:v.c,e:v.e,letter:!!v.letter},m:v.mode??v.m??0,u:v.unit??v.u??0,w:v.w||k,c:v.c,e:v.e,letter:!!v.letter,unit:v.unit??v.u??0,mode:v.mode??v.m??0,kind:v.letter?'letter':'word'}}}
db.wrong=db.wrong||{};db.master=db.master||{};db.history=Array.isArray(db.history)?db.history:[]
function save(){try{localStorage.setItem('petGamesV1',JSON.stringify(db))}catch{warning='当前浏览器无法保存进度'}}
let m,u,qs,q,index,opts,records,tries,active,locked,owner,score,seconds,clock,typed,hand=false,listen=false,voice=true,review,phase,level,combo,start,events,left,right,done,chosen,replays,round,rec
function say(text,en=false,after){
 if(!window.speechSynthesis){after?.();return}
 speechSynthesis.cancel()
 let s=new SpeechSynthesisUtterance(text);s.lang=en?'en-US':'zh-CN';s.rate=en?.84:1;s.onend=after||null;s.onerror=()=>{if(en&&m===3&&listen&&active&&!locked&&q?.w===text)$('#msg').textContent='看中文拼写吧 · '+q.c}
 speechSynthesis.speak(s)
}
function cheer(){
 document.dispatchEvent(new Event('pet-correct'))
 if(voice)say(['太棒了！','答对啦！','真厉害！','继续加油！'][records.length%4])
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 for(let k=0;k<30;k++){let el=document.createElement('i');el.style.cssText='position:fixed;pointer-events:none;z-index:12;top:-20px;left:'+Math.random()*100+'%;background:'+['#ff8566','#ffc639','#44bbee','#87ce55'][k%4]+';width:9px;height:14px';document.body.append(el);el.animate([{transform:'translateY(0)'},{transform:'translateY(95vh) rotate(600deg)',opacity:0}],900+Math.random()*900).onfinish=()=>el.remove()}
}
function stop(){clearInterval(clock);active=false;rec?.abort();window.speechSynthesis?.cancel()}
function home(){stop();window.scrollTo(0,0);main.className='home';main.innerHTML='<div class="hall"><img src="hall.jpg" alt="游戏乐园">'+[0,1,2,3,4,5].map(k=>'<button aria-label="'+names[k]+'"  onclick="prepare('+k+')"></button>').join('')+'</div><nav>'+btn(icons.ic_book+'错题 '+Object.keys(db.wrong).length,'errors()')+btn(icons.ic_trophy+'成绩','stats()')+btn(voice?'鼓励语音 开':'鼓励语音 关','voice=!voice;home()')+'</nav>'+warning}
function page(title,body){main.className=active?'playing game'+m:'menu'
 if(!active)window.scrollTo(0,0)
 main.innerHTML='<header>'+btn(icons.ic_back+(active?'退出':'返回'),active?'pauseGame()':'home()')+'<b>'+title+'</b><span>'+(active?records.length+' / '+qs.length:icons.nav_partner)+'</span></header>'+body}
function prepare(k){stop();m=k;let free=db.grade>0&&units[0].every(x=>db.master[x.w]>=3)
page(names[m],'<article><img class="pet" src="'+mascot(m)+'"><h2>'+names[m]+'</h2><p>'+['先点英文，再选中文。两组共 8 对。','按 A 到 Z 的顺序点完 26 个字母。','宝贝和家长先抢再答，每题 15 秒，共 10 题。','看图或听音拼写 8 个单词，可以用键盘或手写。','先找出句子中有问题的词，再选正确写法，共 6 题。','家长读问题，孩子选回答。下一轮交换角色，共 5 轮。'][m]+'</p><select onchange="db.grade=+this.value;save()">'+[1,2,3].map(v=>'<option value="'+v+'" '+(db.grade===v?'selected':'')+'>'+v+' 年级</option>').join('')+'</select></article>'+(m===3?'<p>'+btn(listen?'听音拼写 ⇄':'看图拼写 ⇄','listen=!listen;prepare(3)')+'</p>':'')+'<div class="row">'+([0,2,3].includes(m)?btn('水果关  ▶','begin(0)','hot')+btn((free?'':icons.ic_lock)+'动物关','begin(1)','blue',!free):btn('开始挑战  ▶','begin(0)','hot'))+'</div>'+([0,2,3].includes(m)&&!free?'水果词汇全部掌握后解锁动物关 · '+units[0].filter(x=>db.master[x.w]>=3).length+'/10':''))}
function begin(unit,rev=null){
 stop();active=true;u=unit;review=rev;records=[];events=[];index=combo=0;score=[0,0];start=Date.now();round=crypto.randomUUID?.()||start+'-'+Math.random();level=db.grade
 qs=rev?[rev]:m===1?abc.map(w=>({w})):shuffle(m===4?grammar:m===5?talks:units[u]).slice(0,[8,26,10,8,6,5][m])
 try{window.dispatchEvent(new CustomEvent('petgame:start',{detail:{mode:m,unit:u,review:!!rev}}))}catch(e){}
 next()
}
function next(){
 rec?.abort();if(records.length===qs.length)return finish()
 if(m===0&&records.length%4===0){left=qs.slice(records.length,records.length+4);right=shuffle(review?[review,...shuffle(units[u].filter(a=>a.w!==review.w)).slice(0,3)]:left);done=[]}
 q=m===0?left.find(x=>!done.includes(x)):qs[records.length];chosen=false;tries=phase=replays=0;typed='';locked=false;owner=-1;seconds=m===2?15:25
 opts=m===2?shuffle([q.c,shuffle(units[u].filter(a=>a.w!==q.w))[0].c]):m>=4?shuffle([q.key,...q.rest]):m===1?level===1?abc:level===2?[...abc].reverse():shuffle(abc):abc
 draw();tick();if(m===3&&listen){if(window.speechSynthesis)say(q.w,true);else $('#msg').textContent=q.c}
}
function tick(){clearInterval(clock);clock=setInterval(()=>{if(document.hidden)return;seconds--;$('#time').textContent=seconds+' 秒';if(seconds<=0){if(m===2)answer('',true);else{feedback('想一想吧',hint());seconds=25}}},1000)}
function hint(){
 switch(m){
  case 0:return '找找 '+q.w+' 对应的 '+q.e+' '+q.c
  case 1:return '下一个字母是 '+q.w
  case 2:return '再想想 '+q.w
  case 3:return q.c+' 的开头是 '+q.w[0].toUpperCase()
  case 4:return phase?'试试 '+q.key:'看看 '+q.bad+' 这个词'
  case 5:return '找找以 '+q.key.split(' ')[0]+' 开头的回答'
 }
}
function feedback(title,detail){
 const el=$('#msg')
 el.className='remind'
 el.innerHTML='<strong>'+title+'</strong> '+detail
 if(voice)say(title)
 if(el.getBoundingClientRect().top<64)el.scrollIntoView({block:'center'})
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  el.animate([{transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'none'}],240)
}
function guide(){
 const count=records.length+(locked?0:1)
 const label=[u?'动物配对':'水果配对','字母顺序','亲子抢答',listen?'听音拼写':'看图拼写',phase?'选出正确写法':'找出小错误',q.scene][m]
 return '<div class="guide"><img alt="" src="'+mascot(m)+'"><b>第 '+count+' '+(m===5?'轮':'题')+'　'+label+'</b><span class="countdown">'+(locked?icons.ic_check:icons.ic_clock)+'<span id="time">'+(locked?'完成':seconds+' 秒')+'</span></span></div>'
}
function draw(msg=''){
 let body='',tip=['先点英文，再选中文','按字母顺序继续吧','准备好就抢答！','拼好后点确认',phase?'选出正确写法':'点出需要修改的词','一起读一读，选出合适的回答'][m]
 if(m===0)body='<div class="grid">'+[left,right].map((arr,j)=>'<div>'+arr.map((a,k)=>btn((done.includes(a)?'✓ ':'')+(j?a.c:a.e+' '+a.w),j?'answer(right['+k+'].c)':'choose('+k+')',done.includes(a)?'paired':!j&&a===q&&chosen?'pick':'',locked||done.includes(a)||j&&!chosen)).join('')+'</div>').join('')+'<svg id="links"></svg></div>'
 if(m===1)body='<div class="clouds"><span class="kitten">'+sprite('kitten')+'</span>'+ (review?'<b>'+q.w.toLowerCase()+'</b>':abc.slice(Math.max(0,abc.indexOf(q.w)-2),abc.indexOf(q.w)+2).map(c=>'<b class="'+(c===q.w?'missing':'')+'">'+(c===q.w&&!locked?'?':c)+'</b>').join(''))+'</div><div class="keys">'+opts.map((v,k)=>btn(v,'answer(opts['+k+'])',records.some(a=>a.w===v)?'done':'',locked||records.some(a=>a.w===v))).join('')+'</div>'
 if(m===2)body='<div class="versus"><span><img alt="" src="art/pet_xiaoju.png">宝贝</span><b>'+score.join(' : ')+'</b><span><img alt="" src="art/pet_doudou.png">家长</span></div><h2>'+q.w+' 是什么意思？</h2><div class="row">'+opts.map((s,k)=>btn(s,'answer(opts['+k+'])','',locked||owner<0)).join('')+'</div><div class="row">'+btn('宝贝<br>抢答','buzz(0)','buzz blue',locked||owner>=0)+btn('家长<br>抢答','buzz(1)','buzz',locked||owner>=0)+'</div>'
 if(m===3)body='<b class="fruit">'+(listen?'听一听':q.e+' '+q.c)+'</b> '+btn('🔊 重听 '+(3-replays),'repeatWord()','',locked||replays>=3)+'<p class="big">'+typed.padEnd(q.w.length,'_')+'</p><div class="row">'+btn(hand?'切换键盘':'切换手写','hand=!hand;draw()','',locked)+btn('退格','edit(-1)','',locked)+btn('确认','answer(typed.toLowerCase())','hot',locked||typed.length!==q.w.length)+'</div>'+(locked?'':hand?'<small>每次写一个大写字母，再点下方候选</small><canvas width="260" height="260"></canvas><div id="suggest"></div>'+btn('清空笔迹','draw()'):'<div class="keys">'+abc.map((c,k)=>btn(c,'edit('+k+')')).join('')+'</div>')
 if(m===4)body='<div class="detective"><span class="lens"></span><b>'+q.text+'</b></div><div class="row">'+q.text.replace(/\.$/,'').split(' ').map((v,k)=>btn(v,'detect('+k+')',phase&&v===q.bad?'pick':'',locked||phase)).join('')+'</div>'
 if(m===5)body='<b>'+q.scene+' · '+((records.length-Number(locked))%2?'宝贝问，家长答':'家长问，宝贝答')+'</b><h2>'+q.text+'</h2>'+btn('🔊 听问题','say(q.text,true)')
 if(m===5||m===4&&phase)body+='<div class="row">'+opts.map((v,k)=>btn(v,'answer(opts['+k+'])',locked&&v===q.key?'done':'',locked)).join('')+'</div>'
 page(names[m],'<progress max="'+qs.length+'" value="'+records.length+'"></progress>'+guide()+'<div id="msg" role="status">'+(msg||tip)+'</div><article>'+body+'</article>'+(locked&&m===5?btn('听示范','say(q.key,true)')+btn(icons.ic_mic+'跟读评分','recordVoice()'):'')+(locked?'<p>'+btn(records.length===qs.length?'查看成绩':'下一题','next()','hot')+'</p>':''))
 if($('canvas'))ink()
 if(m===0)lines()
 if(locked&&records.at(-1).ok)$('#msg').className='bravo'
}
function lines(){
 let el=$('#links');if(!el)return
 let h=el.clientHeight,w=el.clientWidth
 el.innerHTML=left.map((a,k)=>{let ok=done.includes(a),y=(k+.5)*72,z=ok?(right.indexOf(a)+.5)*72:y;return '<line x1="0" x2="'+w+'" y1="'+y+'" y2="'+z+'" stroke="'+(ok?'#E8453C':'#D8D2C8')+'" stroke-width="3" stroke-dasharray="'+(ok?'none':'5 4')+'"/>'}).join('')
}
window.addEventListener('resize',lines)
function choose(k){if(tries)return;q=left[k];chosen=true;draw('选出 '+q.w+' 的意思')}
function buzz(k){if(owner>=0||locked)return;owner=k;draw((k?'家长':'宝贝')+'抢到了！')}
function edit(k){if(locked)return;typed=k<0?typed.slice(0,-1):typed.length<q.w.length?typed+abc[k]:typed;draw()}
function addLetter(n){edit(n-65)}
function repeatWord(){if(replays<3){replays++;draw();say(q.w,true)}}
function detect(k){let word=q.text.replace(/\.$/,'').split(' ')[k];if(word===q.bad){phase=1;draw()}else answer(word)}
function solution(){return m===2||m===0?q.c:m>=4?q.key:q.w}
function answer(v,timeout=false){
 if(locked||!active)return
 let ok=v===solution()&&(m!==4||phase===1)
 events.push({index:records.length,v,ok,timeout,owner,time:Date.now()})
 tries++
 if(!ok&&m!==2&&tries<3){typed='';draw();feedback(tries===1?'再想想吧！':'不太对哟，再试一次！',hint());return}
 clearInterval(clock);locked=true
 if(m===0)done.push(q)
 if(m===2&&ok)score[owner]++
 let child=m===2?owner===0:m!==5||records.length%2===0
 let first=ok&&tries===1
 records.push({...q,first,ok,child,owner,tries,timeout})
 try{window.dispatchEvent(new CustomEvent('petgame:answer',{detail:{mode:m,unit:u,questionId:String(q.w||q.key||index),word:q.w||'',first,ok,child,tries}}))}catch(e){}
 if(child){combo=first?Math.max(combo,0)+1:Math.min(combo,0)-1;if(combo>=3||combo<=-2){level=Math.max(1,Math.min(3,level+Math.sign(combo)));combo=0}}
 draw(ok?'答对啦！':(timeout?'时间到啦，':'一起记住吧，')+(m===4?q.bad+' → ':'')+solution())
 if(ok)cheer()
 else feedback(timeout?'时间到啦！':'不太对哟！','一起记住 '+(m===4?q.bad+' → ':'')+solution())
 if(m===5){let r=round,cur=q;setTimeout(()=>{if(active&&round===r&&q===cur&&locked&&!dlg.open)say(cur.key,true)},voice?1750:50)}
}
function recordVoice(){
 let R=window.SpeechRecognition||window.webkitSpeechRecognition,el=$('#msg')
 if(!R){el.textContent='这里暂不支持识别，请和家长一起跟读';return}
 window.speechSynthesis?.cancel();rec?.abort();let target=q.key;rec=new R();rec.lang='en-US';el.textContent='请跟读 '+target
 rec.onerror=()=>el.textContent='未能识别，点听示范再跟读吧'
 rec.onresult=e=>{let clean=s=>s.toLowerCase().replace(/[^a-z ]/g,'').split(' '),a=clean(target),b=clean(e.results[0][0].transcript);el.textContent='跟读词语匹配度 '+Math.round(100*a.filter((x,i)=>x===b[i]).length/Math.max(a.length,b.length))+'%'}
 try{rec.start()}catch{rec.onerror()}
}
function finish(){
 if(!active)return;stop()
 let child=records.filter(a=>a.child),correct=child.filter(a=>a.first).length,rate=child.length?Math.round(100*correct/child.length):0,valid=rate>=80,day=new Date().toDateString(),reward=0
 if(db.day!==day){db.day=day;db.count={}}
 for(let a of child){
 let id=a.w||a.text
 if(!a.first){
   const isLetter=m===1,isGram=m===4,isTalk=m===5;
   // q/m/u 供本游戏错题复习读取；w/c/e/letter/unit/kind 供码工B错题本与学情读取
   db.wrong[id]={q:a,m:m===2?0:m,u:isLetter?-1:isGram?-2:isTalk?-3:u,w:id,c:isGram?'语法找错':isTalk?'情景对话':(a.c||id),e:isGram?'🔍':isTalk?'💬':(a.e||'📘'),letter:isLetter,unit:isLetter?-1:isGram?-2:isTalk?-3:(u||0),mode:m,kind:isLetter?'letter':isGram?'grammar':isTalk?'talk':'word',text:a.text||'',bad:a.bad||'',key:a.key||'',scene:a.scene||''};
   db.master[id]=(db.master[id]||0)-1
 } else if(review||!db.wrong[id]){delete db.wrong[id];db.master[id]=(db.master[id]||0)+1}
 if(valid&&!review&&(db.count[id]||0)<5){reward++;db.count[id]=(db.count[id]||0)+1}
 }
 let result={session:round,mode:m,unit:u,review:!!review,rate,correct,total:child.length,seconds:Math.ceil((Date.now()-start)/1000),score,coins:reward*3,xp:reward*5,answers:records,events}
 db.history.unshift(result);db.history.length=Math.min(50,db.history.length);save();window.dispatchEvent(new CustomEvent('petgames:result',{detail:result}))
 showResult(result,child,valid,reward)

}
function errors(){stop();page('错题复习',Object.values(db.wrong).map(({q},k)=>'<p>'+btn((q.c||q.text||'字母 '+q.w)+'　练习','retry('+k+')')+'</p>').join('')||'<article class="emptyState"><img alt="" src="art/pet_mianmian.png"><p>暂时没有错题，去玩一局吧！</p></article>')}
function retry(k){let item=Object.values(db.wrong)[k];m=item.m;begin(item.u,item.q)}
function stats(){page('我的成绩',(db.history.length?'<div class="awardPet"></div>':'')+db.history.map(r=>'<article>'+names[r.mode]+'　'+(r.total?r.rate+'%':'未作答')+'<div class="earnings"><span>'+icons.ic_coin+'金币 +'+r.coins+'</span><span>'+icons.ic_star+'经验 +'+r.xp+'</span></div></article>').join('')||'<article class="emptyState"><img alt="" src="art/pet_fengfeng.png"><p>玩完第一局就能看到成绩啦</p></article>')}
function pauseGame(){clearInterval(clock);dlg.showModal()}
function resume(){dlg.close();if(!locked)tick()}
dlg.oncancel=e=>{e.preventDefault();resume()}
document.onkeydown=e=>{if(!active||m!==3||locked||dlg.open)return;if(/^[a-z]$/i.test(e.key))edit(abc.indexOf(e.key.toUpperCase()));else if(e.key==='Backspace')edit(-1);else if(e.key==='Enter'&&typed.length===q.w.length){e.preventDefault();answer(typed.toLowerCase())}}
home()


// 码工 C：公共规则结算后同步游戏内存错题与掌握值
window.petSyncGameDB=function(){try{const gd=JSON.parse(localStorage.getItem('petGamesV1'));if(gd&&typeof db!=='undefined'){db.master=Object.assign({},gd.master||{});db.wrong=Object.assign({},gd.wrong||{})}}catch(e){}};

function showResult(r,child,valid,reward){
 const missed=child.filter(a=>!a.first).slice(0,5).map(a=>a.w||a.key)
 const stars=valid?3:r.rate>=50?2:1
 const note=review?'复习不发放奖励':!valid?'首次正确率达到 80% 可获奖励':reward<child.length?'部分知识点今日奖励已领满':'每一次练习，都是进步！'
 const title=m===2?score.join(' : ')+'　'+(score[0]===score[1]?'平局':score[0]>score[1]?'宝贝获胜':'家长获胜'):valid?'太棒了！继续保持呀！':'一起再练一练吧！'
 const duration=(r.seconds>=60?Math.floor(r.seconds/60)+'分':'')+(r.seconds%60)+'秒'
 page('闯关结算',`
  <section class="celebration">
   ${valid?'<div class="banner" role="img" aria-label="闯关成功">'+sprite('banner')+'</div>':'<h2 class="ribbon">继续加油</h2>'}
   <div class="stars" aria-label="${stars} 颗星">${[2,1,3].map(n=>'<span class="'+(n>stars?'empty':'')+'">'+sprite('star','star'+n)+'</span>').join('')}</div>
   <strong>${title}</strong>
  </section>
  <section class="report">
   <b class="badge">${icons.ic_trophy}宝贝的成绩</b>
   <div>首次正确率<strong>${r.total?r.rate+'%':'—'}</strong><i class="seal">${icons.ic_check}</i></div>
   <div>首次答对<strong>${r.correct}<small> / ${r.total}</small></strong><i class="seal">${icons.ic_check}</i></div>
   <div>用时<strong class="duration">${duration}</strong><i class="seal">${icons.ic_clock}</i></div>
  </section>
  <section class="prizes">
   <div><b>获得金币</b><strong><i class="coin"></i>+${r.coins}</strong></div>
   <div><b>获得经验</b><strong><i class="xp"></i>+${r.xp}</strong></div>
  </section>
  <div class="buddy"><span>${sprite("buddy")}</span><b>${note}</b></div>
  ${missed.length?'<div class="missed">再练一练　'+missed.join('、')+'</div>':''}
  <div class="row">${btn('↻ 再来一局','begin(u,review)','hot')}${btn(icons.ic_book+'去复习','errors()')}</div>
  ${btn(icons.nav_game+'返回大厅','home()','backHall')}${warning}`)
 main.className='result'
}

