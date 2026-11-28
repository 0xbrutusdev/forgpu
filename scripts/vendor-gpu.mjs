// Rebuild the isolated renderer from the inspected public Texel chunks.
// Input files are kept in ignored outputs/upstream by the one-time capture.
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root='outputs/upstream/';
const sources=await Promise.all(['2td6aa0-dtr9s.js','25yvefp7lbyk2.js','3-35voxvwra9h.js'].map(async name=>({name,body:await readFile(root+name,'utf8')})));
const config=sources[0].body.match(/216479,e=>\{"use strict";let t=(\{[\s\S]*?\});e\.s\(\["f",0,t\]\)\}/)?.[1];
if(!config)throw new Error('GPU configuration module was not found.');
const preamble=`/* GPU geometry, animation and shaders adapted from https://texel.run/.
 * Captured 2026-11-27; isolated from the upstream application runtime.
 * Includes Three.js (MIT); see THREE-LICENSE.txt and PROVENANCE.json.
 */
const factories=new Map(),cache=new Map();
const registry={push(chunk){const factory=chunk.at(-1);for(const id of chunk.slice(1,-1))factories.set(id,factory);}};
function load(id){
  if(cache.has(id))return cache.get(id);
  const factory=factories.get(id);if(!factory)throw new Error('Missing GPU module '+id);
  for(const [key,value] of factories)if(value===factory&&!cache.has(key))cache.set(key,{});
  factory({i:load,s(values,target=id){const exports=cache.get(target);for(let i=0;i<values.length;i+=3){const [name,kind,value]=values.slice(i,i+3);if(kind===0)exports[name]=value;else Object.defineProperty(exports,name,{get:value});}}});
  return cache.get(id);
}
factories.set(216479,({s})=>s(['f',0,${config}]));
`;
const body=sources.slice(1).map(({body})=>{
  const prefix='(globalThis.TURBOPACK||(globalThis.TURBOPACK=[]))';
  if(!body.startsWith(prefix))throw new Error('Unexpected module registration.');
  return 'registry'+body.slice(prefix.length);
}).join('\n');
await mkdir('public/vendor',{recursive:true});
await writeFile('public/vendor/gpu-art.js',preamble+body+'\nexport const mountGpuArt=load(239194).mountGpuArt;\n');
await writeFile('public/vendor/PROVENANCE.json',JSON.stringify({origin:'https://texel.run',captured:'2026-11-27',description:'Original GPU geometry, line draw-in, foil shaders, float and pointer tilt. Only module registration adapted; no upstream app, analytics, wallet or API code.',sources:sources.map(({name,body})=>({url:'https://texel.run/_next/static/chunks/'+name,sha256:createHash('sha256').update(body).digest('hex')}))},null,2)+'\n');
console.log('Isolated GPU renderer and provenance written.');
