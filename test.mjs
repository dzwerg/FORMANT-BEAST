import {Engine} from './web/engine.js'
import {factory,valid,sound} from './web/patch.js'
import assert from 'node:assert/strict'
assert.equal(new Set(factory.map(x=>x.name)).size,128)
for(let i=0;i<1000;i++)for(const c of [false,true])assert(valid(sound(i%128,true,c)))
const b=new Float32Array(128)
let min=1,max=0
for(const p of factory){
 assert(valid(p))
 const e=new Engine(48000)
 e.set(p)
 e.note(1,57,1)
 let sum=0
 for(let i=0;i<375;i++){
 e.render(b)
 for(const x of b){assert(Number.isFinite(x)&&Math.abs(x)<=1);sum+=x*x}
 }
 let rms=Math.sqrt(sum/48000)
 assert(rms>.001,p.name)
 min=Math.min(min,rms);max=Math.max(max,rms)
 e.note(1,57,0)
 for(let i=0;i<1500;i++)e.render(b)
 assert(b.every(x=>Math.abs(x)<.00001))
}
console.log({min,max})
for(const sr of [44100,48000]){
 const e=new Engine(sr)
 e.set(factory[113])
 const start=performance.now()
 for(let i=0;i<3000;i++){
 if(i%50===0)for(let j=0;j<4;j++)e.note(i+j,45+j*4,1)
 e.render(b)
 assert(b.every(Number.isFinite))
 }
 console.log(sr,'12 voices, render/audio',(performance.now()-start)*sr/384000000)
}
