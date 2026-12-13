import * as T from 'three/webgpu'
import {view,sunset} from '../../packages/engine/view'
import {landscape,type Pt} from '../../packages/engine/geo'
import {stream} from '../../packages/engine/tiles'
import {physics} from '../../packages/engine/physics'
import {human,vehicle,trees,shadow} from '../../packages/engine/models'
import cfg from '../../cities/linz/manifest.json'
import {heroes} from '../../cities/linz/heroes'
import {Story} from '../../packages/gameplay/quests'
import data from '../../cities/linz/de.json'
import {hud,ui} from './hud'
const story=new Story(data),display=hud(story)
const start=performance.now()
const [{scene,camera,renderer,sun,sky},land,phys]=await Promise.all([view(),landscape(cfg),physics()])
const root=new T.Group(),skyline=sunset(scene)
scene.add(root);root.add(land.ground)
trees(root,land)
const extra:Pt[][]=[]
const hero=heroes(root,land,extra)
const tiles=stream(root,land,cfg.id,hero.skip)
let [x,z]=cfg.spawn,yaw=-1.98,pitch=.21,orbit=0,speed=0,gravity=0,jump=0,ride=0,stress=0
const check=new URLSearchParams(location.search).get('view')
if(check==='stand'){[x,z]=hero.stadium.world(-20,-36);yaw=-2.53}
if(check==='entry'){[x,z]=hero.stadium.world(-20,-66);yaw=-2.53}
if(check==='office'){[x,z]=hero.office.world(-20,0);yaw=.68}
if(check==='home'){[x,z]=hero.office.world(-56,0);yaw=.681;pitch=.03}
const alex=human(root),shade=shadow(root,1.58)
const parking=[[198.8,-649.9],[202,-648],[204,-652]]
const fleet=parking.map(([a,b],i)=>{
 const m=vehicle(root,i+1);m.position.set(a,land.height(a,b),b);m.rotation.y=-yaw;return m
})
tiles.update(x,z)
await Promise.all([...tiles.pending.values()].slice(0,4))
let menu='',impact=false
const runner=human(root,0xff7846,false)
const beacon=new T.Mesh(new T.OctahedronGeometry(.66),new T.MeshBasicMaterial({color:0x42ffcb}))
root.add(beacon)
function closeMenu(){display.overlay.hidden=true;menu='';story.dialog=false}
function stop(){keys.clear();document.exitPointerLock?.()}
const keys=new Set<string>()
function nearby(){
 let best=4,index=-1
 fleet.forEach((m,i)=>{const d=Math.hypot(m.position.x-x,m.position.z-z);if(d<best){best=d;index=i}})
 return index
}
function action(code:string){
 if(story.dialog){
 if(code==='Escape'){closeMenu();return}
 if(!/^Digit[1-4]$/.test(code)&&code!=='Enter')return
 const i=code==='Enter'?0:Number(code.slice(-1))-1
 if(story.answer(i))closeMenu()
 else if(!story.step.circuit||i===3)story.note(ui.wrong)
 return
 }
 if(code==='KeyJ'||menu==='log'){
 if(menu){if(code.startsWith('quest'))story.select(Number(code.slice(5)));closeMenu()}
 else{menu='log';stop();display.log()}
 return
 }
 if(code==='KeyF'){
 const result=story.interact(x,z,ride,speed)
 if(result==='ok')stop();else story.note(ui[result])
 }
 if(code==='Space'&&!ride&&jump===0)gravity=6
 if(code==='KeyE'){
 if(ride){x+=Math.cos(yaw)*1.46;z+=Math.sin(yaw)*1.46;ride=0;speed=0}
 else{const i=nearby();if(i>=0){ride=i+1;x=fleet[i].position.x;z=fleet[i].position.z;yaw=-fleet[i].rotation.y;speed=jump=gravity=0}}
 }
}
display.overlay.onclick=e=>{const el=(e.target as Element).closest('button');if(el)action(el.dataset.key!);else if(e.target===display.overlay)closeMenu()}
onkeydown=e=>{if(!e.repeat)action(e.code);keys.add(e.code)}
onkeyup=e=>keys.delete(e.code)
onblur=()=>keys.clear()
renderer.domElement.onclick=()=>renderer.domElement.requestPointerLock()?.catch(()=>{})
onmousemove=e=>{
 if(document.pointerLockElement||e.buttons){if(ride)orbit+=e.movementX*.004;else yaw+=e.movementX*.004;pitch=T.MathUtils.clamp(pitch+e.movementY*.003,-.23,.99)}
}
const axis=(a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
let time=performance.now(),frames=0,stamp=time
renderer.setAnimationLoop(()=>{
 const now=performance.now(),dt=Math.max(.001,Math.min(.066,(now-time)/1000));time=now
 if(menu||story.dialog){story.timer-=dt;display.prompt(x,z,yaw,ride,nearby(),stress);return}
 impact=false
 const forward=axis('KeyW','KeyS')+axis('ArrowUp','ArrowDown'),steer=axis('KeyD','KeyA')+axis('ArrowRight','ArrowLeft')
 const max=[keys.has('ShiftLeft')?8:4,32,8,12][ride]
 speed=T.MathUtils.damp(speed,(keys.has('Space')&&ride?0:forward)*max*(ride&&forward<0?.35:1),ride?2.45:13,dt)
 yaw+=steer*dt*(ride?Math.min(1,Math.abs(speed)/3)*Math.sign(speed)*1.6:2.6)
 orbit=T.MathUtils.damp(orbit,0,ride?2:12,dt)
 phys.sync(x,z,tiles.loaded,extra)
 const pos=phys.move(x,z,Math.sin(yaw)*speed,-Math.cos(yaw)*speed,dt,ride===1)
 const [l,t,r,b]=cfg.bounds
 const blocked=land.height(pos.x,pos.z)<-.5||pos.x<l+3||pos.z<t+3||pos.x>r-3||pos.z>b-3
 if(blocked||Math.hypot(pos.x-x,pos.z-z)<Math.abs(speed)*dt*.48){if(Math.abs(speed)>4){stress+=5;impact=true}speed=0}
 if(!blocked){x=pos.x;z=pos.z}
 tiles.update(x,z)
 gravity-=16*dt;jump=Math.max(0,jump+gravity*dt);if(!jump)gravity=0
 const floor=land.height(x,z),y=floor+jump
 if(ride){const car=fleet[ride-1];car.position.set(x,floor,z);car.rotation.y=-yaw}
 alex.body.visible=ride!==1;alex.body.position.set(x,y+(ride===2?.18:0),z);alex.body.rotation.y=-yaw
 alex.animate(dt,speed,ride,!!jump);shade.position.set(x,floor+.055,z);shade.scale.set(ride===1?2.6:1,ride===1?3.5:1,1)
 root.position.set(-x,0,-z)
 const u=-Math.sin(yaw+orbit),v=Math.cos(yaw+orbit),n=phys.behind(x,z,u,v,ride===1?7.4:4.15)
 camera.position.set(u*n,Math.max(land.height(x+u*n,z+v*n)+.55,y+1.23+n*Math.tan(pitch)+(ride===1?.7:0)),v*n)
 for(let f=.2;f<=1;f+=.2)camera.position.y=Math.max(camera.position.y,y+1+(land.height(x+u*n*f,z+v*n*f)+.57-y-1)/f)
 const [su,sv]=hero.stadium.local(x,z)
 if(Math.abs(su)<58&&Math.abs(sv)<40&&floor>15.5)camera.position.y=Math.max(camera.position.y,y+3.99)
 camera.lookAt(0,y+1.18,0)
 if(story.tick(dt,impact)){stress+=20;story.note(ui.failed)}
 const [gx,gz]=story.target,gy=land.height(gx,gz)
 runner.body.visible=!!(story.step?.end||story.step?.search);runner.body.position.set(gx,gy,gz);runner.animate(dt,story.step?.end?3:0)
 beacon.visible=!!story.step&&!story.step.search;beacon.position.set(gx,gy+3.1+Math.sin(now*.003)*.28,gz);beacon.rotation.y=now*.002
 display.prompt(x,z,yaw,ride,nearby(),stress)
 renderer.render(scene,camera)
 if(!document.body.dataset.ready){document.body.dataset.ready='true';document.body.dataset.at=String(Math.round(performance.now()-start))}
 document.body.dataset.pos=[x,z,y,ride].join()
 if(++frames>0&&now-stamp>=1000){document.body.dataset.fps=(frames*1000/(now-stamp)).toFixed(1);frames=0;stamp=now}
})
if(import.meta.env.DEV){
 Object.assign(window,{simulation:{story,place(a:number,b:number,kind=0,heading=0){x=a;z=b;ride=kind;speed=jump=gravity=0;yaw=heading;tiles.update(a,b);return Promise.all([...tiles.pending.values()]).then(()=>true)}}})
}
