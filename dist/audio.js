// Offline music box and correct-answer chime.
(() => {
  const bar = document.createElement('div')
  bar.style.cssText='display:flex;justify-content:center;gap:12px;padding:6px;background:#fff9f0;position:sticky;top:0;z-index:5'
  document.body.prepend(bar)
  let ctx, music, fx, loop, beat=0, next=0
  const enabled=[true,true]
  const tune=[
    [76,79,81,79,76,0,72,0],[74,76,79,0,74,0,0,0],
    [72,76,81,0,79,76,0,0],[77,76,74,0,72,0,0,0],
    [76,0,79,81,84,0,81,79],[77,0,81,79,76,0,0,0],
    [74,76,77,0,79,0,74,0],[76,74,72,0,0,0,0,0]
  ]
  function note(bus,n,t,length,volume){
    if(!n)return
    const o=ctx.createOscillator(),g=ctx.createGain()
    o.frequency.value=440*2**((n-69)/12)
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(volume,t+.012)
    g.gain.exponentialRampToValueAtTime(.0001,t+length)
    o.connect(g).connect(bus);o.start(t);o.stop(t+length+.01)
  }
  function schedule(){
    if(ctx.state!=='running')return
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
    if(!ctx)return
    music.gain.setTargetAtTime(enabled[0]?1:0,ctx.currentTime,.02)
    fx.gain.setTargetAtTime(enabled[1]?1:0,ctx.currentTime,.01)
  }
  function start(){
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)()
        music=ctx.createGain();fx=ctx.createGain()
        music.connect(ctx.destination);fx.connect(ctx.destination)
        volume();loop=setInterval(schedule,80)
      }
      if(ctx.state!=='running')ctx.resume().catch(()=>{})
    }catch{}
  }
  ;['背景音乐','答对音效'].forEach((label,i)=>{
    const key='petSound'+i,button=document.createElement('button')
    try{enabled[i]=localStorage.getItem(key)!=='off'}catch{}
    function paint(){
      button.textContent=label+(enabled[i]?' 开':' 关')
      button.style.cssText='font-size:14px;min-height:48px;background:'+(enabled[i]?'#ffe2c9':'#eee')
      button.setAttribute('aria-pressed',enabled[i])
    }
    button.onclick=()=>{
      enabled[i]=!enabled[i];volume();paint()
      try{localStorage.setItem(key,enabled[i]?'on':'off')}catch{}
    }
    paint();bar.append(button)
  })
  for(const event of ['click','keydown','pointerdown'])document.addEventListener(event,start,true)
  document.addEventListener('visibilitychange',()=>{
    if(ctx)(document.hidden?ctx.suspend():ctx.resume()).catch(()=>{})
  })
  document.addEventListener('pet-correct',()=>{
    if(!ctx||!enabled[1])return
    const t=ctx.currentTime
    ;[79,84,88].forEach((n,i)=>{
      note(fx,n,t+i*.095,.48,.16)
      note(fx,n+12,t+i*.095,.2,.028)
    })
  })
})()
