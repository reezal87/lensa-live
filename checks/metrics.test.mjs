import assert from 'node:assert/strict';
import {median,quantile,rmsDb,pitchAC,faceMeasures,deviation,scores,csv} from '../dist/metrics.mjs';
assert.equal(median([]),null);assert.equal(median([3,NaN,1,2]),2);assert.equal(quantile([0,10],.25),2.5);
assert.equal(rmsDb(new Float32Array(512)).db,null);
for(const sr of [16000,44100,48000])for(const hz of [85,132,220,350]){const x=Float32Array.from({length:4096},(_,i)=>.25*Math.sin(i*2*Math.PI*hz/sr));const p=pitchAC(x,sr);assert.ok(Math.abs(p.hz-hz)<1,`${sr},${hz}: ${p.hz}`);assert.ok(p.strength>.9);assert.ok(Math.abs(rmsDb(x).db+15.05)<.1)}
assert.equal(pitchAC(new Float32Array(4096),16000).hz,null);
const base=Array.from({length:40},()=>({ear:.25,lip:.1,roll:0}));assert.equal(deviation({ear:.25,lip:.1,roll:0},base),0);assert.equal(deviation({ear:.5,lip:.5,roll:15},base),10);
const rows=Array.from({length:41},(_,i)=>({t:i*.5,hz:132,db:-20,audioActive:true,...base[0]}));const s=scores(rows,rows.at(-1),base);assert.equal(s.continuity,10);assert.equal(s.vocal,10);assert.equal(s.editorial,10);assert.equal(s.deviation,0);
assert.equal(scores([], {t:0},[]).editorial,null);
const c=csv([{t:1,hz:null,db:-20,editorial:null}]);assert.ok(c.includes('1,,,,-20,'));assert.ok(!c.includes('NaN')&&!c.includes('null'));
console.log('Passed: pitch across sample rates, digital level, no-data handling, deviation bounds, warm-up, score formula, CSV blank measurements.');
