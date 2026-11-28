import * as THREE from './three/three.module.js';

function roundedShape(length,width,radius=.11){
  const s=new THREE.Shape(),x=-length/2,z=-width/2,r=radius;
  s.moveTo(x+r,z);s.lineTo(x+length-r,z);s.quadraticCurveTo(x+length,z,x+length,z+r);
  s.lineTo(x+length,z+width-r);s.quadraticCurveTo(x+length,z+width,x+length-r,z+width);
  s.lineTo(x+r,z+width);s.quadraticCurveTo(x,z+width,x,z+width-r);
  s.lineTo(x,z+r);s.quadraticCurveTo(x,z,x+r,z);return s;
}
function plate(shape,height,bevel=.025){
  const geometry=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:3,curveSegments:32,steps:1});
  geometry.rotateX(-Math.PI/2);geometry.translate(0,-height/2,0);return geometry;
}
function instances(geometry,material,positions){
  const mesh=new THREE.InstancedMesh(geometry,material,positions.length),dummy=new THREE.Object3D();
  positions.forEach((p,i)=>{dummy.position.set(...p);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.castShadow=true;mesh.receiveShadow=true;return mesh;
}
export function createGpuStack(){
  const root=new THREE.Group(),rotors=[],cards=[];
  const materials={
    graphite:new THREE.MeshStandardMaterial({color:0x24282e,metalness:.48,roughness:.38}),
    dark:new THREE.MeshStandardMaterial({color:0x101316,metalness:.2,roughness:.57}),
    blade:new THREE.MeshStandardMaterial({color:0x30363c,metalness:.54,roughness:.32}),
    silver:new THREE.MeshStandardMaterial({color:0xb7c0c9,metalness:.88,roughness:.29}),
    fin:new THREE.MeshStandardMaterial({color:0x8a939c,metalness:.94,roughness:.34}),
    gold:new THREE.MeshPhysicalMaterial({color:0xf0b90b,metalness:.88,roughness:.27,clearcoat:.3,clearcoatRoughness:.25}),
    contact:new THREE.MeshStandardMaterial({color:0xc99526,metalness:.82,roughness:.35}),
  };
  const body=plate(roundedShape(3.2,1.38),.075);
  const face=roundedShape(3.2,1.38);
  for(const x of [-.79,.79]){const hole=new THREE.Path();hole.absarc(x,0,.54,0,Math.PI*2,true);face.holes.push(hole);}
  const shroud=plate(face,.075,.018);
  const bladeShape=new THREE.Shape();
  bladeShape.moveTo(.11,-.045);bladeShape.bezierCurveTo(.24,-.12,.40,-.13,.48,-.045);
  bladeShape.bezierCurveTo(.39,.005,.27,.085,.12,.055);bladeShape.closePath();
  const bladeGeometry=plate(bladeShape,.012,.004);
  const finGeometry=new THREE.BoxGeometry(.017,.25,1.21);
  const sideGeometry=new THREE.BoxGeometry(2.64,.19,.042);
  const ringGeometry=new THREE.TorusGeometry(.51,.025,10,64);ringGeometry.rotateX(Math.PI/2);
  const hubGeometry=new THREE.CylinderGeometry(.122,.13,.06,40);
  const cavityGeometry=new THREE.CylinderGeometry(.512,.512,.025,64);
  const screwGeometry=new THREE.CylinderGeometry(.026,.026,.015,16);
  const contactGeometry=new THREE.BoxGeometry(.035,.032,.1);
  function mesh(geometry,material,parent,position){const m=new THREE.Mesh(geometry,material);m.position.set(...position);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;}
  for(let index=0;index<3;index++){
    const card=new THREE.Group(),trim=index===1?materials.gold:materials.silver;
    card.position.y=(1-index)*1.03;cards.push(card);root.add(card);
    mesh(body,materials.graphite,card,[0,-.17,0]);
    mesh(shroud,trim,card,[0,.16,0]);
    card.add(instances(finGeometry,materials.fin,Array.from({length:65},(_,i)=>[-1.42+i*.044,.005,0])));
    mesh(sideGeometry,trim,card,[0,-.005,.685]);
    mesh(sideGeometry,materials.graphite,card,[0,-.005,-.685]);
    // A dark inset and fine gold edge make the side panel read as machined metal.
    mesh(new THREE.BoxGeometry(.64,.10,.008),materials.graphite,card,[-.64,-.005,.712]);
    mesh(new THREE.BoxGeometry(2.6,.012,.008),materials.contact,card,[0,.099,.713]);
    const emblem=mesh(new THREE.BoxGeometry(.095,.012,.095),materials.gold,card,[0,.224,0]);emblem.rotation.y=Math.PI/4;
    for(const x of [-.79,.79]){
      mesh(cavityGeometry,materials.dark,card,[x,.13,0]);
      mesh(ringGeometry,materials.graphite,card,[x,.202,0]);
      const rotor=new THREE.Group();rotor.position.set(x,.193,0);rotors.push(rotor);card.add(rotor);
      const blades=new THREE.InstancedMesh(bladeGeometry,materials.blade,9),dummy=new THREE.Object3D();
      for(let n=0;n<9;n++){dummy.rotation.y=n*Math.PI*2/9;dummy.updateMatrix();blades.setMatrixAt(n,dummy.matrix);}
      blades.castShadow=true;blades.receiveShadow=true;rotor.add(blades);
      mesh(hubGeometry,materials.graphite,rotor,[0,.024,0]);
      mesh(new THREE.CylinderGeometry(.058,.058,.006,32),trim,rotor,[0,.058,0]);
    }
    card.add(instances(screwGeometry,materials.graphite,[[-1.45,.225,-.55],[1.45,.225,-.55],[-1.45,.225,.55],[1.45,.225,.55]]));
    // PCIe bracket with recessed display ports, ventilation and mounting tabs.
    mesh(new THREE.BoxGeometry(.035,.48,1.48),materials.silver,card,[-1.64,-.025,0]);
    for(const z of [-.45,-.15,.15,.45]){
      mesh(new THREE.BoxGeometry(.009,.10,.21),materials.dark,card,[-1.663,.055,z]);
      mesh(new THREE.BoxGeometry(.011,.065,.16),materials.graphite,card,[-1.670,.055,z]);
    }
    card.add(instances(new THREE.BoxGeometry(.008,.12,.018),materials.dark,Array.from({length:17},(_,i)=>[-1.663,-.13,-.48+i*.06])));
    mesh(new THREE.BoxGeometry(.08,.55,.055),materials.silver,card,[-1.64,-.025,.755]);
    mesh(new THREE.BoxGeometry(1.44,.022,.075),materials.dark,card,[-.34,-.226,.72]);
    card.add(instances(contactGeometry,materials.contact,Array.from({length:28},(_,i)=>[-1.0+i*.05,-.246,.75])));
    // Power connector on the rear edge.
    mesh(new THREE.BoxGeometry(.40,.11,.13),materials.dark,card,[.76,-.04,-.75]);
    card.add(instances(new THREE.BoxGeometry(.028,.027,.006),materials.graphite,Array.from({length:12},(_,i)=>[.60+(i%6)*.059,-.065+Math.floor(i/6)*.047,-.819])));
  }
  root.rotation.y=-.13;
  return{root,cards,rotors,dispose(){const geometries=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);});geometries.forEach(g=>g.dispose());Object.values(materials).forEach(m=>m.dispose());}};
}

export function frameGpuCamera(camera,root,aspect){
  camera.updateMatrixWorld();
  const bounds=new THREE.Box3().setFromObject(root),point=new THREE.Vector3();
  let halfWidth=0,halfHeight=0;
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    point.set(x,y,z).applyMatrix4(camera.matrixWorldInverse);
    halfWidth=Math.max(halfWidth,Math.abs(point.x));halfHeight=Math.max(halfHeight,Math.abs(point.y));
  }
  const height=Math.max(halfHeight,halfWidth/aspect)*1.14;
  camera.left=-height*aspect;camera.right=height*aspect;camera.top=height;camera.bottom=-height;camera.updateProjectionMatrix();
}
