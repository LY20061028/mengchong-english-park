// Uppercase stroke templates. Compare normalized ink in both directions.
const forms='15 51 95,33 73|11 15 19,11 71 93 75 15,75 97 79 19|92 71 31 13 17 39 79 98|11 19 69 97 93 61 11|91 11 19 99,15 75|91 11 19,15 75|92 71 31 13 17 39 79 97 95 55|11 19,91 99,15 95|51 59|11 91,51 59,19 99|91 97 79 39 17|11 19,91 15 99|11 19 99|19 11 55 91 99|19 11 99 91|51 21 13 17 39 79 97 93 71 51|19 11 71 93 75 15|51 21 13 17 39 79 97 93 71 51,66 99|19 11 71 93 75 15,55 99|92 71 31 13 35 75 97 79 39 18|11 91,51 59|11 17 39 79 97 91|11 59 91|11 39 55 79 91|11 99,19 91|11 55 91,55 59|11 91 19 99'.replace('15 51 95,33 73','19 51 99,36 76')
function normalize(lines){
 const pts=lines.flat(),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y,s=Math.max(w,h,1),out=[]
 for(const line of lines)line.forEach(([a,b],i)=>{
   let [c,d]=line[i-1]||line[i],n=Math.max(1,Math.ceil(Math.hypot(c-a,d-b)*24/s))
   for(let j=0;j<n;j++)out.push([(a+(c-a)*j/n-x-w/2)/s,(b+(d-b)*j/n-y-h/2)/s])
 })
 return out
}
const templates=forms.split('|').map((v,i)=>['ABCDEFGHIIJKLMNOPQRSTUVWXYZ'[i],normalize(v.split(',').map(l=>l.split(' ').map(s=>[+s[0],+s[1]])))])
function distance(a,b){return a.reduce((sum,[x,y])=>{let best=2;for(let [u,v] of b)best=Math.min(best,(x-u)**2+(y-v)**2);return sum+best},0)/a.length}
function ink(){
 const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),lines=[]
 ctx.lineWidth=7;ctx.lineCap='round';ctx.strokeStyle='#364863'
 function point(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*260/r.width,(e.clientY-r.top)*260/r.height]}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);let p=point(e);lines.push([p]);ctx.beginPath();ctx.moveTo(...p)}
 canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){let p=point(e);lines.at(-1).push(p);ctx.lineTo(...p);ctx.stroke()}}
 canvas.onpointerup=()=>{
  const a=normalize(lines),rank=templates.map(([c,b])=>[c,distance(a,b)+distance(b,a)]).sort((x,y)=>x[1]-y[1])
  document.querySelector('#suggest').innerHTML=[...new Set(rank.map(r=>r[0]))].slice(0,4).map(c=>btn(c,'addLetter('+c.charCodeAt(0)+')')).join(' ')
 }
}
