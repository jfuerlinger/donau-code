import * as T from 'three/webgpu'
import {view,sunset} from '../../packages/engine/view'
import {landscape,type Pt} from '../../packages/engine/geo'
import {stream} from '../../packages/engine/tiles'
import {physics} from '../../packages/engine/physics'
import {human,vehicle,trees,shadow} from '../../packages/engine/models'
import cfg from '../../cities/linz/manifest.json'
import {heroes} from '../../cities/linz/heroes'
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
const keys=new Set<string>()
function nearby(){
 let best=4,index=-1
 fleet.forEach((m,i)=>{const d=Math.hypot(m.position.x-x,m.position.z-z);if(d<best){best=d;index=i}})
 return index
}
function action(code:string){
 if(code==='Space'&&!ride&&jump===0)gravity=6
 if(code==='KeyE'){
 if(ride){x+=Math.cos(yaw)*1.46;z+=Math.sin(yaw)*1.46;ride=0;speed=0}
 else{const i=nearby();if(i>=0){ride=i+1;x=fleet[i].position.x;z=fleet[i].position.z;yaw=-fleet[i].rotation.y;speed=jump=gravity=0}}
 }
}
onkeydown=e=>{if(!e.repeat)action(e.code);keys.add(e.code)}
onkeyup=e=>keys.delete(e.code)
onblur=()=>keys.clear()
renderer.domElement.onclick=()=>renderer.domElement.requestPointerLock()?.catch(()=>{})
onmousemove=e=>{
 if(document.pointerLockElement||e.buttons){if(ride)orbit+=e.movementX*.004;else yaw+=e.movementX*.004;pitch=T.MathUtils.clamp(pitch+e.movementY*.003,-.23,.99)}
}
const axis=(a:string,b:string)=>Number(keys.has(a))-Number(keys.has(b))
let time=performance.now(),frames=0,stamp=time
const hud=document.querySelector('#hud')!
renderer.setAnimationLoop(()=>{
 const now=performance.now(),dt=Math.max(.001,Math.min(.066,(now-time)/1000));time=now
 const forward=axis('KeyW','KeyS')+axis('ArrowUp','ArrowDown'),steer=axis('KeyD','KeyA')+axis('ArrowRight','ArrowLeft')
 const max=[keys.has('ShiftLeft')?8:4,32,8,12][ride]
 speed=T.MathUtils.damp(speed,(keys.has('Space')&&ride?0:forward)*max*(ride&&forward<0?.35:1),ride?2.45:13,dt)
 yaw+=steer*dt*(ride?Math.min(1,Math.abs(speed)/3)*Math.sign(speed)*1.6:2.6)
 orbit=T.MathUtils.damp(orbit,0,ride?2:12,dt)
 phys.sync(x,z,tiles.loaded,extra)
 const pos=phys.move(x,z,Math.sin(yaw)*speed,-Math.cos(yaw)*speed,dt,ride===1)
 const [l,t,r,b]=cfg.bounds
 const blocked=land.height(pos.x,pos.z)<-.5||pos.x<l+3||pos.z<t+3||pos.x>r-3||pos.z>b-3
 if(blocked||Math.hypot(pos.x-x,pos.z-z)<Math.abs(speed)*dt*.48){if(Math.abs(speed)>4)stress+=5;speed=0}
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
 hud.innerHTML='DONAU CODE<br><small>'+ (ride?'E · Aussteigen    '+Math.round(Math.abs(speed)*3.6)+' km/h':nearby()>=0?'E · '+['Auto','Scooter','Rad'][nearby()]:'WASD · Shift · Leertaste')+'</small>'
 renderer.render(scene,camera)
 if(!document.body.dataset.ready){document.body.dataset.ready='true';document.body.dataset.at=String(Math.round(performance.now()-start))}
 document.body.dataset.pos=[x,z,y,ride].join()
 if(++frames>0&&now-stamp>=1000){document.body.dataset.fps=(frames*1000/(now-stamp)).toFixed(1);frames=0;stamp=now}
})
