import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Vector3,OrthographicCamera} from '../public/vendor/three/three.module.js';
import {createGpuStack,frameGpuCamera} from '../public/vendor/gpu-model.js';

test('solid GPU scene has finite geometry, opaque surfaces and rotating fans',()=>{
  const model=createGpuStack();
  try{
    assert.equal(model.cards.length,3);assert.equal(model.rotors.length,6);
    const bounds=new Box3().setFromObject(model.root),size=bounds.getSize(new Vector3());
    assert.ok(size.toArray().every(n=>Number.isFinite(n)&&n>0));
    let triangles=0,instanced=0;
    model.root.traverse(o=>{if(!o.isMesh)return;assert.equal(o.material.transparent,false);assert.ok(o.material.isMeshStandardMaterial);if(o.isInstancedMesh)instanced++;
      const positions=o.geometry.getAttribute('position');assert.ok(positions.array.every(Number.isFinite));
      triangles+=(o.geometry.index?.count||positions.count)/3*(o.count||1);
    });
    assert.ok(instanced>0,'Repeated fins and fan blades should share draw calls.');
    assert.ok(triangles<120000,'Hero geometry should remain within its mobile rendering budget.');
  }finally{model.dispose();}
});
test('camera framing keeps the full model inside phone, tablet and desktop layouts',()=>{
  const model=createGpuStack();
  try{for(const aspect of [320/280,390/312,768/614,512/448]){
    const camera=new OrthographicCamera(-3,3,3,-3,.1,50);camera.position.set(-6.8,5.4,7.8);camera.lookAt(0,0,0);frameGpuCamera(camera,model.root,aspect);
    for(const card of model.cards)card.position.y+=.035;
    const bounds=new Box3().setFromObject(model.root);
    for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
      const p=new Vector3(x,y,z).project(camera);assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1,'GPU should not clip at the viewport edge.');
    }
    for(const card of model.cards)card.position.y-=.035;
  }}finally{model.dispose();}
});
test('model disposal releases shared geometry and materials once',()=>{
  const model=createGpuStack(),resources=new Set();let released=0;
  model.root.traverse(o=>{if(o.isMesh){resources.add(o.geometry);resources.add(o.material);}});
  resources.forEach(resource=>resource.addEventListener('dispose',()=>released++));model.dispose();assert.equal(released,resources.size);
});
