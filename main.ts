import waves from './cove.mp3?inline'
import * as THREE from 'three'
import {createOcean,faceLift} from './ocean'
import {createSky} from './sky'
import {createOtter} from './otter'
const $=(s:string)=>document.querySelector(s) as HTMLElement
const mode=$('#mode') as HTMLSelectElement, guide=$('dialog') as HTMLDialogElement
$('#guide').onclick=()=>{key=0;pressing=false;guide.showModal()}
const {sin,cos,abs,exp,min,max}=Math, limit=(v:number)=>max(0,min(1,v))
const seaSound=new Audio(waves)
seaSound.loop=true
seaSound.volume=.32
const toggle=$('#sound')
toggle.onclick=async()=>{
 try{
 if(seaSound.paused)await seaSound.play()
 else seaSound.pause()
 toggle.textContent=seaSound.paused?'Sound on':'Mute'
 toggle.setAttribute('aria-pressed',String(!seaSound.paused))
 }catch{toggle.textContent='Retry audio'}
}
let n=0,score=0,best=0,d=1,peak=.35,goal=.4,crowd=false,seed=1,stage='',t=0,x=.5,to=.5,choice=0,at=0,timer=0,key=0,history:number[]=[],why='',points=0,duration=6
function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const date=new Date().toLocaleDateString('sv-SE')
function panel(title:string,info:string,buttons:[string,()=>void][]){
 $('#title').textContent=title;$('#info').textContent=info
 $('nav').replaceChildren(...buttons.map(([label,fn])=>{let b=document.createElement('button');b.textContent=label;b.onclick=fn;return b}))
}
function stats(){
 $('#num').textContent='WAVE '+String(n).padStart(2,'0')+(mode.selectedIndex===1?'':' / 10')
 $('#stats').textContent='Score '+score+'  ·  '+(mode.selectedIndex===1?'Free practice':'Best '+best+' / 1000')
}
function reset(){
 score=n=best=0;seed=mode.selectedIndex===2?Number(date.replaceAll('-','')):mode.selectedIndex?Date.now():412
 try{best=Number(localStorage.getItem('lineup'+mode.selectedIndex+(mode.selectedIndex===2?date:'')))}catch{}
 next()
}
function next(){
 n++;d=!mode.selectedIndex?[1,-1,0,1,-1,1,0,-1,1,-1][n-1]:rnd()<.2?0:rnd()<.5?1:-1
 peak=.24+.52*rnd();if(!mode.selectedIndex&&n===1)peak=.32;crowd=!!d&&(mode.selectedIndex?rnd()<.18:n===5||n===9)
 goal=peak+d*.052;duration=mode.selectedIndex?4.5+rnd()*2:7
 stats();start()
}
// +Z points toward shore. Looking forward reverses screen X.
let view=0, pinned=false, webgl=true, speed=0, pressing=false, glide=false, lift=0, drift=0
const cameras=Array.from(document.querySelectorAll<HTMLButtonElement>('#views button:not(#auto)'))
const facing=()=>view===1||view===3?-1:1
let previousView:number|null=null
function releaseLook(){
 if(previousView===null)return
 const old=previousView
 previousView=null
 setView(old)
}
function setView(id:number,manual=false){
 if(manual)previousView=null
 view=webgl?id:0
 if(manual)pinned=true
 $('#auto').setAttribute('aria-pressed',String(!pinned))
 cameras.forEach((b,i)=>b.setAttribute('aria-pressed',String(view===i)))
 if(stage==='read')readPrompt()
}
function readPrompt(){
 const sign=facing()
 const hint=view===1||view===3?'Hold Q or tap Back to see the incoming wave.':(!mode.selectedIndex&&n===1&&view===0&&webgl)?'Move to the white ring with ← →. Choose the longer slope.':'Choose the longer slope. Pass if it closes out or someone is riding.'
 $('#tag').textContent=view===1||view===3?'Look back (3) to check the wave':'← → Line up   ·   A / D Choose a side'
 panel('1  ·  Read the wave',hint,[['A · Left',()=>pick(-sign)],['Pass',()=>pick(0)],['Right · D',()=>pick(sign)]])
}
function start(){
 speed=drift=lift=0;pressing=glide=false
 key=0;stage='read';to=x=.5;t=timer=at=choice=0;history=[x]
 setView(pinned?view:0)
}
function pick(v:number){
 choice=v
 previousView=null
 if(!v||!d||crowd){at=.84;finish();return}
 history=[x];stage='paddle'
 if(!pinned)setView(1)
 key=0;to=x
 panel('2  ·  Paddle toward shore','Hold ↑ or W. Wait for the tail to lift and the board to glide.',[['Hold ↑',()=>{}],['Pop up · Space',take]])
 const stroke=$('nav button')
 stroke.id='stroke'
 stroke.onpointerdown=e=>{stroke.setPointerCapture(e.pointerId);pressing=true}
 stroke.onlostpointercapture=stroke.onpointercancel=stroke.onpointerup=()=>{pressing=false}
 $('nav button:last-child').id='go'
 updateCue()
}
function take(){if(stage==='paddle'){at=max(.001,t);finish()}}
function finish(){
 const off=abs(x-goal)
 points=!d||crowd?(!choice?100:0):choice===d?40+(off<=.073?30:0)+(glide&&at<1?30:0):0
 why=crowd?'Someone is already riding. Leave the line clear.':!d?'The whole crest breaks together. There’s no open shoulder.':
 !choice||choice!==d?'Follow the longer, gentler slope away from the peak.':
 off>.073?((x-goal)*d>0?'Too far out on the shoulder. Move closer to the peak.':'Too deep. Move toward the open shoulder.'):
 at>=1&&glide?'You caught the wave but stayed prone. Press Space as the board glides.':
 speed<.52&&!glide?'Not enough paddle speed. Hold ↑ until the board starts gliding.':
 !glide?(at>.9?'The crest passed under you. Build speed earlier.':'Too early. Wait for the tail to rise and the board to accelerate.'):'You matched the wave and stood as the board started gliding.'
 pressing=false;key=0;releaseLook()
 score+=points;stats()
 if(points===100&&choice){
  stage='ride';timer=0;to=x
  if(!pinned)setView(1)
  panel('You’re up!','Steer with ← → to stay on the shoulder.',[['Finish ride',result]])
  return
 }
 replay()
}
function replay(){
 stage='replay';if(!pinned)setView(0);timer=0;t=0;$('#tag').textContent='Replay · '+(!d?'Closeout':crowd?'Priority':'Orange board · White target')
 panel('+'+points+'  '+(points===100?choice?'Caught it!':'Good call!':'Watch the wave again'),why,[['Skip replay',result]])
}
function result(){
 stage='result';t=1.24
 $('#tag').textContent=!d?'Closeout':crowd?'Priority':d===1?'Left · Screen right':'Right · Screen left'
 panel('+'+points+'  '+(points===100?choice?'Caught it!':'Good call!':'Coach notes'),why,[[n===10&&mode.selectedIndex!==1?'Results':'Next wave →',advance],['Replay',replay],['Retry',()=>{score-=points;stats();start()}]])
}
function advance(){
 if(n!==10||mode.selectedIndex===1){next();return}
 stage='end';best=max(score,best);stats()
 try{localStorage.setItem('lineup'+mode.selectedIndex+(mode.selectedIndex===2?date:''),String(best))}catch{}
 panel('Ten waves · '+score+' / 1000','Retries replace the previous score. '+(mode.selectedIndex?'Academy highlights the takeoff zone.':'Try Free Surf without the target zone.'),[['Play again',reset]])
}
mode.onchange=reset
const movable=()=>['read','paddle','ride'].includes(stage)
window.onkeydown=e=>{
 if(guide.open||e.target===mode)return
 if(e.code==='KeyQ'&&movable()){
  if(!e.repeat){previousView=view;setView(2)}
  return
 }
 if(['Digit1','Digit2','Digit3','Digit4'].includes(e.code)){setView(Number(e.code.slice(-1))-1,true);return}
 if(stage==='paddle'&&['ArrowUp','KeyW'].includes(e.code)){e.preventDefault();pressing=true;return}
 if(movable()&&['ArrowLeft','ArrowRight'].includes(e.key)){
  e.preventDefault();key=e.key==='ArrowLeft'?-1:1;return
 }
 if(e.repeat)return
 if(stage==='read'&&['KeyA','KeyD','KeyP'].includes(e.code))pick(facing()*(e.code==='KeyA'?-1:e.code==='KeyD'?1:0))
 if(e.code==='Space'&&stage==='paddle'){e.preventDefault();take()}
}
mode.addEventListener('change',()=>mode.blur())
window.onkeyup=e=>{if(e.code==='KeyQ')releaseLook();else if(['ArrowUp','KeyW'].includes(e.code))pressing=false;else if(e.key.startsWith('Arrow'))key=0}
window.onblur=()=>{releaseLook();key=0;pressing=false}
cameras.forEach((b,i)=>b.onclick=()=>setView(i,true))
$('#auto').onclick=()=>{previousView=null;pinned=false;setView(stage==='paddle'||stage==='ride'?1:0)}
function updateCue(){
 const offset=(goal-x)*facing()
 const msg=glide?'Gliding!  ·  Pop up now':abs(offset)>.073&&!mode.selectedIndex?(offset>0?'Move right →':'← Move left'):
 speed<.52?'Hold ↑ to build speed':lift>.12?'Tail rising · Keep paddling':'Keep paddling · Watch the nose'
 $('#tag').textContent=msg
 $('#go').classList.toggle('ready',glide)
 $('#stroke').classList.toggle('active',pressing)
 $('#title').textContent=glide?'3  ·  Pop up':'2  ·  Paddle toward shore'
 $('#info').textContent=glide?'The wave is carrying you. Press Space to stand.':'Hold ↑ or W. Wait for the tail to lift and the board to glide.'
}
reset()
let clock=0,steer=0
function tick(dt:number){
 clock+=dt
 if(movable()){
  if(key)to=limit(x+key*facing()*.06)
  steer+=(Math.sign(to-x)-steer)*min(1,dt*8)
  x+=Math.sign(to-x)*min(abs(to-x),dt*(stage==='ride'?.102:.25))
  if(key)to=x
 }
 if(stage==='paddle'){
  speed+=((pressing?1:0)-speed)*(1-exp(-dt*(pressing?1.15:1.55)))
  drift+=dt*(glide?1.18:speed*.47)
  t+=dt*(1.19-.29*speed)/duration
  history.push(x)
  // Horizontal speed and the local face determine when the wave takes over.
  lift=faceLift(x,t,peak,d)
  if(abs(x-goal)>.073)glide=false
  if(!glide&&speed>=.52&&lift>.39&&abs(x-goal)<=.073&&choice===d)glide=true
  updateCue()
  if(t>=1){at=1;finish()}
 }else if(stage==='ride'){
  timer+=dt;t=at+(.99-at)*timer/7
  drift+=dt*1.18
  const distance=(x-peak)*d
  const correction=distance>.29?-d:d
  $('#tag').textContent=distance>.29?'Flat water · Turn back '+(correction*facing()>0?'→':'←'):
   distance>.14?'On the shoulder · Hold your line':(d*facing()>0?'Steer right →':'← Steer left')+'  ·  Follow the shoulder'
  if(timer>1.4&&(distance<-.04||distance>.42)){
   why=distance<0?'The foam caught up. Turn toward the longer slope sooner.':'You outran the wave. Turn back toward the peak before the face flattens.'
   result();return
  }
  if(abs(to-x)<.001&&!key)to=x=limit(x+d*.012*dt)
  if(timer>=7)result()
 }else if(stage==='replay'){
  timer+=dt;t=min(1.24,timer*.46);if(timer>3.1)result()
 }
 $('#meter').hidden=stage!=='paddle'
 $('#meter i').style.left=(glide?100:speed*100)+'%'
 ;($('progress') as HTMLProgressElement).value=limit(t)
}
function draw(c:CanvasRenderingContext2D,w:number){
 const tau=Math.PI*2,sky='#fff0ba',foam='#fff8dc',ink='#073d47',sun='#ff7844'
 function grad(y:number,h:number,a:string,b:string){let g=c.createLinearGradient(0,y,0,h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
 function oval(a:number,b:number,r:number,h:number,color:string,angle=0){c.beginPath();c.ellipse(a,b,r,h,angle,0,tau);c.fillStyle=color;c.fill()}
 function line(f:(a:number)=>number,color:string,size:number,from=0,end=w){
 c.beginPath();for(let a=from;a<=end;a+=2)c.lineTo(a,f(a));c.lineWidth=size;c.strokeStyle=color;c.stroke()}
 c.fillStyle=grad(0,149,'#ffbf9f',sky);c.fillRect(0,0,w,151)
 oval(.73*w,89,42,42,'#fff6ca')
 for(let i=0;i<14;i++)oval((i*173+clock*2)%(w+130)-65,84+i*4,15+i*2,1.4,'#fff6da88')
 for(let i=0;i<4;i++){
 let a=w*.46+i*21,b=78+sin(i*4)*12
 line(u=>b-abs(u-a)*(.41+.18*sin(clock*2+i)),ink,1.7,a-7,a+7)}
 for(let j=0;j<3;j++){
 line(a=>min(158,149+j*5-(53-j*9)*max(0,1-a/(w*(.43-j*.09)))+4*sin(a*.047+j)+2*sin(a*.13)+sin(a*.3)),['#bd9582','#708e86','#376c65'][j],1)
 c.lineTo(w,170);c.lineTo(0,170);c.fillStyle=c.strokeStyle;c.fill()}
 // The lighthouse sits outside the playable wave.
 c.save();c.translate(w*.89,148);c.scale(.85,.85)
 oval(0,0,64,17,'#548971');oval(-32,-6,24,15,'#82ae72')
 c.fillStyle=foam;c.fillRect(-10,-60,20,55)
 c.fillStyle='#ed7552';c.fillRect(-10,-38,20,13);c.fillRect(-14,-61,28,5)
 c.fillStyle='#654843';c.fillRect(-8,-74,16,13);c.fillRect(-3,-49,6,8)
 c.fillStyle='#ffdd84';c.fillRect(-5,-72,10,9)
 oval(0,-75,13,6,'#dc6447')
 oval(19,-9,17,12,'#95b562')
 c.restore()
 c.fillStyle=grad(150,500,'#559eaa','#73debe');c.fillRect(0,150,w,350)
 for(let i=0;i<600;i++){
 let a=(i*193.23+sin(clock+i)*6)%w,b=151+((i*53.71)%343)
 oval(a,b,2+i%13,.4+i%3*.32,abs(a-w*.73)<40&&b<260?'#ffe6aa99':i%2?'#ddffed5c':'#0b697d35')}
 for(let i=0;i<4;i++)line(a=>166+i*15+sin(a*.012+clock+i)*4,'#b2ede293',2)
 const showing=['result','replay','end'].includes(stage), travel=min(1.2,t/.86)
 const middle=226+124*travel+3*sin(clock*2)
 function crest(a:number){
 let q=(a/w-peak)*d,spread=q<0?.084:.235
 return middle+(d?100*(1-exp(-((q/spread)**2))):5*sin(a*.013))+2*sin(a*.046+clock)+sin(a*.08)}
 line(crest,foam,4);c.lineTo(w,550);c.lineTo(0,550);c.fillStyle=grad(middle,middle+160,'#2f9695','#66ddbe');c.fill()
 for(let i=0;i<21;i++)line(a=>crest(a)+i*4+sin(a*.034+i*.35+clock)*i*.22,i%3?'#005e7130':'#e5ffda42',1.7)
 for(let i=0;i<410;i++){
 let a=(i*137.33)%w,b=crest(a)
 oval(a,b+5+i%7,1+i%4,1,'#afffe166')
 if(t>.86&&(!d||(a/w-peak)*d<(t-.86)*.76&&(a/w-peak)*d>-.14)){
 let h=limit((t-.86- max(0,(a/w-peak)*d)*1.3)*5)
 oval(a,b+h*(i%70),6+i%9,4+i%10,i%3?'#fffae6':'#b8ede0')
 oval(a,b-(i%23)*h,2,2,foam)}}
 function surfer(u:number,y:number,color:string,riding:boolean){
 c.save();c.translate(u*w,y)
 const size=color==='#ffcc46'?.65:stage==='read'?1.05:.72
 c.scale(size,size)
 c.rotate(.045*sin(clock*2))
 const fur=color==='#ffcc46'?'#786657':'#a65b38',cream='#ffebc1',brown='#492d29'
 oval(0,12,52,9,'#11625c55')
 oval(0,4,54,13,cream,-.07)
 oval(0,2,51,11,color,-.07)
 oval(34,-1,4,9,cream,-.07)
 oval(0,-13,20,21,fur);oval(0,-12,14,17,cream)
 for(let j of [-1,1]){
 oval(j*11,0,9,5,fur)
 oval(j*20,-18+(stage==='paddle'?j*6*sin(clock*10):0),7,13,fur,j*(riding?1.3:.52))
 oval(j*23,-52,9,10,fur);oval(j*23,-52,5,6,'#ed9980')
 }
 oval(0,-37,31,26,fur)
 oval(0,-30,28,18,cream)
 for(let j of [-1,1]){
 oval(j*13,-38,3.6,clock%4<.15?1:4.8,brown)
 if(clock%4>=.15)oval(j*13-1,-40,1.2,1.4,'white')
 oval(j*20,-30,5,2.8,'#faad91')
 line(v=>-28+2*sin((v+7)*.45)**2,brown,1.6,-7,7)
 }
 oval(0,-32,5,3.6,brown)
 oval(3,-63,9,4,'#508953',-.6);oval(-7,-62,7,3,'#9ec456',.35)
 oval(0,-12,17,4,'#ffc349')
 c.restore()}
 if(crowd)surfer(peak+d*(.085+t*.15),crest(w*(peak+d*(.085+t*.15)))+20,'#ffcc46',true)
 if(stage==='paddle'||showing&&d&&!crowd){
 c.setLineDash([6,6]);line(()=>350,foam,2);c.setLineDash([])
 if(!mode.selectedIndex||showing){
 oval(goal*w,350,.073*w,16,'#fffce655');c.strokeStyle=foam;c.stroke()
 c.fillStyle=ink;c.font='bold 14px Arial';c.textAlign='center';c.fillText('Peak',peak*w,crest(peak*w)-15)}
 }
 let u=showing?history[Math.floor(limit(t/at)*(history.length-1))]:x
 if(showing&&d&&!crowd){
 for(let k=0;k<2;k++){
 c.beginPath();for(let i=0;i<=min(100,t*100);i++){
 let z=i/100,px=k?history[Math.floor(limit(z/at)*(history.length-1))]:.5+(goal-.5)*limit(z*2)
 c.lineTo(px*w,420-z*70)}
 c.strokeStyle=k?'#ff592b':foam;c.lineWidth=4;c.stroke()}}
 let ride=stage==='ride'||showing&&points===100&&!!choice&&t>=at
 if(ride&&showing)u+=d*(t-at)*.34
 surfer(u,ride?crest(u*w)+30:(stage==='read'?392:350)+sin(clock*2)*3,'#ff532b',ride)
 if(stage==='paddle'&&abs(to-x)>.01)oval(to*w,350,5,5,foam)
}
const sea=$('#sea'),canvas=document.createElement('canvas')
sea.append(canvas)
const world=(u:number)=>(u-.5)*16
let center=.5,span=1
function move(e:PointerEvent){
 if(!movable()||guide.open)return
 const box=canvas.getBoundingClientRect()
 to=limit((view===0?center:x)+facing()*((e.clientX-box.left)/box.width-.5)*(view===0?span:.54))
}
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);move(e)}
canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))move(e)}
function setup(){
 const context=canvas.getContext('webgl2',{antialias:true})
 if(!context){
  webgl=false;$('#views').hidden=true
  const ctx=canvas.getContext('2d')!
  return ()=>{
   const w=sea.clientWidth,h=sea.clientHeight
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   ctx.setTransform(1,0,0,h/500,0,0);draw(ctx,w)
  }
 }
 const renderer=new THREE.WebGLRenderer({canvas,context})
 renderer.setPixelRatio(min(devicePixelRatio,1.6))
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1,.1,300)
 const light=new THREE.DirectionalLight(0xffefcc,2.1)
 light.position.set(-5,9,6)
 scene.add(light,new THREE.HemisphereLight(0xfff7ec,0x8ecbd1,1.85))
 const sky=createSky(scene),ocean=createOcean(scene),otter=createOtter(scene)
 const friend=new THREE.Group()
 scene.add(friend)
 const rider=createOtter(friend,0xffcc46)
 const ring=new THREE.Mesh(new THREE.RingGeometry(1.08,1.17,80),new THREE.MeshBasicMaterial({color:0xfffee2,side:THREE.DoubleSide,depthTest:false,transparent:true,opacity:.85}))
 ring.rotation.x=-Math.PI/2
 scene.add(ring)
 const marker=$('#marker')
 let w=0,h=0
 return ()=>{
  if(w!==sea.clientWidth||h!==sea.clientHeight){
   w=sea.clientWidth;h=sea.clientHeight;renderer.setSize(w,h,false)
   camera.aspect=w/h;camera.updateProjectionMatrix()
  }
  const replaying=['replay','result','end'].includes(stage)
  const riding=stage==='ride'||(replaying&&points===100&&!!choice&&t>=at)
  let u=replaying?history[Math.floor(limit(t/at)*(history.length-1))]:x
  if(replaying&&riding)u+=d*(t-at)*.34
  const mobile=limit((1.35-camera.aspect)*1.3)
  center=.5+(u-.5)*(.16+.63*mobile)
  const cx=world(center)
  camera.position.set(cx,5+mobile*1.2,13+mobile*3)
  camera.lookAt(cx,1+mobile*.4,-5)
  camera.fov=view===0?50:view===2?86:78
  camera.updateProjectionMatrix()
  sky(clock)
  const z=replaying?0:drift
  const sample=ocean({clock,t,d,peak,crowd,offset:z})
  const px=world(u),py=sample(px,z)+.095
  const pitch=max(-.12,min(.39,Math.atan2(sample(px,z-.65)-sample(px,z+.65),2.5)))
  const yaw=riding?d*.64+steer*.38:steer*.18
  const eye=py+(riding?.87+.61*limit((stage==='ride'?timer:t-at)*2.6):.87)+.024*sin(clock*5)
  if(view===2){
   camera.position.set(px,eye,z+.23)
   camera.lookAt(px+mobile*(world(peak)-px)*.74,eye+1.55,z-6)
  }else if(view===1||view===3){
   const down=view===3?(riding?1.39:1.15):.26+pitch*.34+(riding?.11:0)
   camera.position.set(px,eye+(view===3?.42:0),z-.13)
   camera.lookAt(px+sin(yaw)*cos(down),camera.position.y-sin(down),z-.13+cos(yaw)*cos(down))
  }
  camera.updateMatrixWorld()
  const projected=new THREE.Vector3(cx+1,py,0).project(camera)
  span=2/projected.x/16
  otter(px,py,z,clock,riding?yaw:replaying?0:steer,riding,view!==0,pressing,pitch)
  friend.visible=crowd
  if(crowd){
   const fx=world(peak+d*(.085+t*.15)),fz=-5.6+7*t
   rider(fx,sample(fx,fz),fz,clock,d,true)
  }
  ring.visible=view===0&&!!d&&!crowd&&(replaying||(!mode.selectedIndex&&(stage==='paddle'||stage==='read'&&n===1)))
  ring.position.set(world(goal),sample(world(goal),z)+.06,z)
  marker.textContent=stage==='read'&&!mode.selectedIndex?(crowd?'Rider · Pass':d?'Peak ▾':'Closeout · Pass'):''
  const pos=new THREE.Vector3(world(peak),sample(world(peak),-6)+.24,-6).project(camera)
  marker.hidden=view===1||view===3||abs(pos.x)>.88||pos.y>.6
  marker.style.left=50+pos.x*50+'%'
  marker.style.top=50-pos.y*50+'%'
  renderer.render(scene,camera)
 }
}
const render=setup()
let last=performance.now()
function frame(now:number){
 if(!guide.open&&!document.hidden){tick(min(.15,(now-last)/1000));render()}
 last=now;requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
