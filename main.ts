import waves from './cove.mp3?inline'
import Phaser from 'phaser'
const $=(s:string)=>document.querySelector(s) as HTMLElement
const mode=$('#mode') as HTMLSelectElement, guide=$('dialog') as HTMLDialogElement
$('#guide').onclick=()=>guide.showModal()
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
 peak=.24+.52*rnd();crowd=!!d&&(mode.selectedIndex?rnd()<.18:n===5||n===9)
 goal=peak+d*.052;duration=mode.selectedIndex?4.5+rnd()*2:7
 stats();start()
}
function start(){
 stage='read';to=x=.5;t=timer=at=choice=0;history=[x];$('#tag').textContent='Otter is waiting · Find the longer shoulder'
 panel('Which way will it peel?',!mode.selectedIndex?'Find the peak, then the longer slope. Pass if the whole crest lifts together or someone is already riding.':'Look for the open shoulder and check for other riders.',[['← Left',()=>pick(-1)],['Pass',()=>pick(0)],['Right →',()=>pick(1)]])
}
function pick(v:number){
 choice=v
 if(!v||!d||crowd){at=.84;finish();return}
 stage='paddle';$('#tag').textContent='Take off as the crest meets the dashed line'
 panel('Paddle toward the shoulder','Tap the water or use ← → to move. Press Space or tap Take off.',[['Take off ↑',take]])
 $('nav button').id='go'
}
function take(){if(stage==='paddle'){at=max(.001,t);finish()}}
function finish(){
 const off=abs(x-goal)
 points=!d||crowd?(!choice?100:0):choice===d?40+(off<=.073?30:0)+(at>=.78&&at<=.94?30:0):0
 why=crowd?'Someone is already riding. Leave the line clear.':!d?'The whole crest breaks together. There’s no open shoulder.':(d>0?'Screen right is the longer shoulder, a left for the rider. ':'Screen left is the longer shoulder, a right for the rider. ')+(!choice||choice!==d?'Look for the longer slope away from the peak.':(off>.073?((x-goal)*d>0?'Too far out on the shoulder. Move closer to the peak. ':'Too deep. Move toward the open shoulder. '):'')+(at<.78?'Too early. Wait for the crest.':at>.94?'Too late. The wave has broken.':off<=.073?'Great position and timing!':''))
 score+=points;stats()
 replay()
}
function replay(){
 stage='replay';timer=0;t=0;$('#tag').textContent='Replay · '+(!d?'Closeout':crowd?'Priority':'You in orange · Guide in white')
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
window.onkeydown=e=>{if(guide.open||e.target===mode)return
 if(e.target===toggle)return; if(stage==='paddle'){if(e.code==='Space'){e.preventDefault();take()}else if(e.key.startsWith('Arrow'))key=e.key==='ArrowLeft'?-1:1}}
window.onkeyup=window.onblur=()=>{key=0}
reset()
let clock=0
function tick(dt:number){
 clock+=dt
 if(stage==='paddle'){
 t+=dt/duration;if(key)to=limit(x+key*.05)
 x+=Math.sign(to-x)*min(abs(to-x),dt*.31);history.push(x)
 if(t>=1){at=1;finish()}
 }else if(stage==='replay'){
 timer+=dt;t=min(1.24,timer*.46);if(timer>3.1)result()
 }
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
 let ride=showing&&points===100&&!!choice&&t>=at
 if(ride)u+=d*(t-at)*.34
 surfer(u,ride?crest(u*w)+30:(stage==='read'?392:350)+sin(clock*2)*3,'#ff532b',ride)
 if(stage==='paddle'&&abs(to-x)>.01)oval(to*w,350,5,5,foam)
}
const sea=$('#sea')
new Phaser.Game({type:Phaser.CANVAS,parent:sea,width:sea.clientWidth,height:sea.clientHeight,scale:{mode:Phaser.Scale.RESIZE},audio:{noAudio:true},scene:{
 create(this:Phaser.Scene){
 const ctx=(this.game.renderer as Phaser.Renderer.Canvas.CanvasRenderer).gameContext
 this.input.on('pointerdown',(p:Phaser.Input.Pointer)=>{if(stage==='paddle')to=limit(p.x/this.scale.width)})
 this.events.on('render',()=>{ctx.save();ctx.setTransform(1,0,0,this.scale.height/500,0,0);draw(ctx,this.scale.width);ctx.restore()})
 },update(_time:number,delta:number){if(!guide.open)tick(min(.05,delta/1000))}
}})
