import * as THREE from './three/three.module.js';
import {createGpuStack,frameGpuCamera} from './gpu-model.js';

function studioEnvironment(renderer){
  const studio=new THREE.Scene();studio.background=new THREE.Color(0xd7dce4);
  const panels=[];
  for(const [x,y,z,w,h,intensity] of [[-4,5,3,5,5,5],[5,3,-2,3,6,3],[0,6,-3,5,3,4]]){
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color().setScalar(intensity),side:THREE.DoubleSide}));
    panel.position.set(x,y,z);panel.lookAt(0,0,0);studio.add(panel);panels.push(panel);
  }
  const generator=new THREE.PMREMGenerator(renderer),map=generator.fromScene(studio,.04);
  generator.dispose();panels.forEach(p=>{p.geometry.dispose();p.material.dispose();});return map;
}
export function mountGpuArt(host,{reducedMotion=false}={}){
  const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  Object.assign(renderer.domElement.style,{display:'block',width:'100%',height:'100%'});host.append(renderer.domElement);
  const scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-3,3,3,-3,.1,50);
  camera.position.set(-6.8,5.4,7.8);camera.lookAt(0,0,0);
  let model,environment,resizeObserver,visibilityObserver;
  const floorGeometry=new THREE.PlaneGeometry(12,12),floorMaterial=new THREE.ShadowMaterial({opacity:.14});
  let raf=0,disposed=false,visible=false,lost=false,last=0,elapsed=0,yaw=0,pitch=0,targetYaw=0,targetPitch=0;
  const dispose=()=>{
    disposed=true;cancelAnimationFrame(raf);resizeObserver?.disconnect();visibilityObserver?.disconnect();
    window.removeEventListener('pointermove',pointer);document.removeEventListener('visibilitychange',visibility);
    renderer.domElement.removeEventListener('webglcontextlost',contextLost);renderer.domElement.removeEventListener('webglcontextrestored',contextRestored);
    model?.dispose();environment?.dispose();floorGeometry.dispose();floorMaterial.dispose();renderer.dispose();renderer.domElement.remove();
  };
  function pointer(event){if(event.pointerType==='touch'||reducedMotion)return;const box=host.getBoundingClientRect();targetYaw=THREE.MathUtils.clamp((event.clientX-box.left-box.width/2)/box.width,-1,1)*.1;targetPitch=THREE.MathUtils.clamp((event.clientY-box.top-box.height/2)/box.height,-1,1)*.04;}
  function render(){if(!disposed&&!lost)renderer.render(scene,camera);}
  function loop(now){raf=0;if(disposed||lost||!visible||document.hidden||reducedMotion)return;
    if(now-last>=1000/30){const dt=Math.min((now-last)/1000,.05);last=now;elapsed+=dt;
      yaw+=(targetYaw-yaw)*.055;pitch+=(targetPitch-pitch)*.055;
      model.root.rotation.y=-.13+yaw;model.root.rotation.x=pitch;
      model.cards.forEach((card,i)=>card.position.y=(1-i)*1.03+.035*Math.sin(elapsed*1.15+i*1.6));
      model.rotors.forEach((rotor,i)=>rotor.rotation.y+=(i%2?1:-1)*dt*.85);render();
    }raf=requestAnimationFrame(loop);
  }
  function schedule(){cancelAnimationFrame(raf);raf=0;if(!disposed&&!lost&&visible&&!document.hidden&&!reducedMotion){last=performance.now();raf=requestAnimationFrame(loop);}}
  function visibility(){schedule();}
  function contextLost(event){event.preventDefault();lost=true;cancelAnimationFrame(raf);}
  function contextRestored(){lost=false;environment?.dispose();environment=studioEnvironment(renderer);scene.environment=environment.texture;resize();schedule();}
  function resize(){const box=host.getBoundingClientRect();if(!box.width||!box.height)return;
    renderer.setSize(box.width,box.height,false);
    frameGpuCamera(camera,model.root,box.width/box.height);render();
  }
  try{
    environment=studioEnvironment(renderer);scene.environment=environment.texture;scene.environmentIntensity=.75;
    scene.add(new THREE.HemisphereLight(0xffffff,0xb0a694,2.0));
    const key=new THREE.DirectionalLight(0xfff7e8,4.0);key.position.set(-3,7,5);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
    Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:.1,far:20});key.shadow.bias=-.0004;key.shadow.normalBias=.025;scene.add(key);
    const rim=new THREE.DirectionalLight(0xdbe7ff,2.5);rim.position.set(4,3,-4);scene.add(rim);
    model=createGpuStack();scene.add(model.root);
    const floor=new THREE.Mesh(floorGeometry,floorMaterial);floor.rotation.x=-Math.PI/2;floor.position.y=-1.52;floor.receiveShadow=true;scene.add(floor);
    resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);
    visibilityObserver=new IntersectionObserver(entries=>{visible=entries.at(-1)?.isIntersecting||false;schedule();});visibilityObserver.observe(host);
    window.addEventListener('pointermove',pointer,{passive:true});document.addEventListener('visibilitychange',visibility);
    renderer.domElement.addEventListener('webglcontextlost',contextLost);renderer.domElement.addEventListener('webglcontextrestored',contextRestored);
    resize();return dispose;
  }catch(error){dispose();throw error;}
}
