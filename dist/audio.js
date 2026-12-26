// 萌宠英语乐园 · 提示音与背景音乐（移动端安全解锁版）
// 说明：Web Audio 在 iPhone/安卓上必须在用户手势中同步 resume 并播放静音缓冲才会真正出声；
// iOS 还存在 interrupted 状态，切后台再回来后需要在下一次点击/触摸时重新 resume。
(() => {
  const bar = document.createElement('div')
  bar.style.cssText='display:flex;justify-content:center;gap:12px;padding:6px;background:#fff9f0;position:sticky;top:0;z-index:5'
  document.body.prepend(bar)
  let ctx, music, fx, loop, beat=0, next=0, silentPlayed=false
  const enabled=[true,true]
  const tune=[
    [76,79,81,79,76,0,72,0],[74,76,79,0,74,0,0,0],
    [72,76,81,0,79,76,0,0],[77,76,74,0,72,0,0,0],
    [76,0,79,81,84,0,81,79],[77,0,81,79,76,0,0,0],
    [74,76,77,0,79,0,74,0],[76,74,72,0,0,0,0,0]
  ]
  function note(bus,n,t,length,volume,type){
    if(!n||!ctx||!bus)return
    try{
      const o=ctx.createOscillator(),g=ctx.createGain()
      o.type=type||'sine'
      o.frequency.value=440*2**((n-69)/12)
      g.gain.setValueAtTime(0.0001,t)
      g.gain.linearRampToValueAtTime(volume,t+.012)
      g.gain.exponentialRampToValueAtTime(.0001,t+length)
      o.connect(g).connect(bus);o.start(t);o.stop(t+length+.01)
    }catch(e){}
  }
  function schedule(){
    if(!ctx||ctx.state!=='running')return
    next=Math.max(next,ctx.currentTime+.01)
    while(next<ctx.currentTime+.18){
      const b=Math.floor(beat/8),i=beat%8
      const bass=[48,43,45,41,48,41,43,48][b]
      note(music,tune[b][i],next,.64,.065)
      if(i%2===0)note(music,bass+[0,7,12,7][i/2],next,.85,.045)
      beat=(beat+1)%64;next+=.29
    }
  }
  function volume(){
    if(!ctx||!music||!fx)return
    try{
      music.gain.setTargetAtTime(enabled[0]?1:0,ctx.currentTime,.02)
      fx.gain.setTargetAtTime(enabled[1]?1:0,ctx.currentTime,.01)
    }catch(e){}
  }
  function syncEnabledFromStorage(){
    try{
      enabled[0]=localStorage.getItem('petSound0')!=='off'
      enabled[1]=localStorage.getItem('petSound1')!=='off'
    }catch(e){}
    volume()
    paintButtons()
  }
  function unlockAudio(){
    try{
      const AC=window.AudioContext||window.webkitAudioContext
      if(!AC)return false
      if(!ctx){
        ctx=new AC()
        music=ctx.createGain();fx=ctx.createGain()
        music.connect(ctx.destination);fx.connect(ctx.destination)
        volume();loop=setInterval(schedule,80)
      }
      // iOS 解锁关键：同步播放一段 1 采样静音缓冲（必须在用户手势调用栈内）
      if(!silentPlayed){
        const buf=ctx.createBuffer(1,1,22050)
        const src=ctx.createBufferSource()
        src.buffer=buf;src.connect(ctx.destination)
        src.start(0)
        silentPlayed=true
      }
      if(ctx.state!=='running')ctx.resume().catch(()=>{})
      next=Math.max(next||0,ctx.currentTime+.02)
      return ctx.state==='running'
    }catch(e){return false}
  }
  const buttons=[]
  function paintButtons(){
    buttons.forEach(({button,i})=>{
      button.textContent=(i===0?'背景音乐':'提示音效')+(enabled[i]?' 开':' 关')
      button.style.cssText='font-size:14px;min-height:48px;background:'+(enabled[i]?'#ffe2c9':'#eee')
      button.setAttribute('aria-pressed',enabled[i])
    })
  }
  ;['背景音乐','提示音效'].forEach((label,i)=>{
    const key='petSound'+i,button=document.createElement('button')
    try{enabled[i]=localStorage.getItem(key)!=='off'}catch(e){}
    button.onclick=()=>{
      unlockAudio()
      enabled[i]=!enabled[i];volume();paintButtons()
      try{localStorage.setItem(key,enabled[i]?'on':'off')}catch(e){}
    }
    buttons.push({button,i})
    bar.append(button)
  })
  paintButtons()
  for(const event of ['pointerdown','touchstart','touchend','mousedown','click','keydown']){
    document.addEventListener(event,unlockAudio,{capture:true,passive:true})
  }
  document.addEventListener('visibilitychange',()=>{
    if(ctx&&!document.hidden){
      ctx.resume().catch(()=>{})
    }
  })
  function playCorrect(){
    if(!ctx||ctx.state!=='running'||!enabled[1])return false
    const t=ctx.currentTime
    ;[79,84,88].forEach((n,i)=>{
      note(fx,n,t+i*.095,.48,.16,'triangle')
      note(fx,n+12,t+i*.095,.2,.028,'sine')
    })
    return true
  }
  // 柔和下行双音作为答错提示音：不依赖系统中文语音包，手机没装中文 TTS 也能听到反馈
  function playWrong(){
    if(!ctx||ctx.state!=='running'||!enabled[1])return false
    const t=ctx.currentTime
    note(fx,64,t,.24,.14,'triangle')
    note(fx,60,t+.13,.34,.14,'triangle')
    note(fx,52,t+.13,.34,.03,'sine')
    return true
  }
  window.addEventListener('pet-sound-change',syncEnabledFromStorage)
  window.addEventListener('storage',e=>{if(e.key==='petSound0'||e.key==='petSound1')syncEnabledFromStorage()})
  document.addEventListener('pet-correct',playCorrect)
  document.addEventListener('pet-wrong',playWrong)
  window.petAudioFx={unlock:unlockAudio,correct:playCorrect,wrong:playWrong,status:()=>({state:ctx?ctx.state:'none',enabledBg:enabled[0],enabledFx:enabled[1]})}
})()
