import {createFlowControls} from "./dist/flow-controls.js";
import {createFocusAudio,soundPresets} from "./dist/focus-audio.js";
import {installThemedControls} from "./dist/themed-controls.js";
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {JSDOM} from './.mob-build/web-check/node_modules/jsdom/lib/api.js';
import * as core from './dist/core.js';
import * as taskExtras from './dist/task-extras.js';
import * as exportData from './dist/export-data.js';
const html=await readFile('dist/index.html','utf8'), app=await readFile('dist/app.js','utf8'), flow=await readFile('dist/flow.js','utf8');
for(const android of [false,true]) {
 const dom=new JSDOM(html,{url:'http://localhost:4173/#tasks',runScripts:'outside-only',pretendToBeVisual:true});
 const w=dom.window, writes=[], watches=[];
 w.localStorage.setItem('mob:welcome:'+(android?'android':'web'),'true');
 w.localStorage.setItem('mob:device-preferences',JSON.stringify({theme:'forest',photo:'data:image/jpeg;base64,b2xk'}));
 if (android) {
   w.localStorage.setItem('mob:social-device',JSON.stringify('legacy-device'));
   w.localStorage.setItem('mob:android-sessions:second',JSON.stringify([{id:'legacy-tree',day:'2026-11-20',minutes:20}]));
 }
 w.localStorage.setItem('mob:guest',JSON.stringify({settings:{},tasks:[{id:'guest-task',title:'Guest task',createdAt:100,completedDay:''}],sessions:[{id:'guest-session',day:'2026-11-18',minutes:25}]}));
 Object.assign(w,core,taskExtras,exportData,{createFlowControls, createFocusAudio, soundPresets, installThemedControls:()=>{}, getConfig:()=>null,nativeMessage:()=>false,extensionMessage(){},matchMedia:()=>({matches:false,addEventListener(){}}),scrollTo(){}});
 if(android) w.MobAndroid={postMessage(){}};
 w.eval(flow.replace('export function createFlow','function createFlow')+'\n'+app.replace(/^import .*\r?\n/gm,'')+`
 globalThis.test={login:watchAccount, task:saveTask, remove:deleteTask, account:()=>account};
 api={remove:async()=>{},put:async(uid,type,id,value)=>{writes.push({uid,type,id,value})},putSessions:async(uid,rows)=>{writes.push({uid,type:'sessions',rows})},watchIdentity:()=>()=>{},watchSettings:(uid,handler)=>{handler({theme:'photo',photo:'data:image/jpeg;base64,c3luYw=='});return ()=>{}},watchList:(uid,type,handler)=>{watches.push(type);handler([]);return ()=>{}}};
 ` .replaceAll('writes.push','globalThis.writes.push').replaceAll('watches.push','globalThis.watches.push'));
 w.writes=writes;w.watches=watches;
 w.test.login({uid:'first'},'SIGNED_IN');
 await Promise.resolve();
 assert.equal(writes.filter(x=>x.type==='tasks'&&x.id==='guest-task').length,1);
 assert.equal(w.localStorage.getItem('mob:guest').includes('guest-task'),false);
 w.test.login({uid:'second'},'SIGNED_IN');
 await Promise.resolve();
 assert.equal(writes.filter(x=>x.type==='tasks'&&x.uid==='second').length,0,'Guest tasks leaked to second account');
 assert.deepEqual(watches,['tasks','sessions','wilts','tasks','sessions','wilts']);
 assert.equal(writes.filter(x=>x.type==='sessions'&&x.uid==='first').length,1);
 assert.equal(w.document.documentElement.dataset.theme,'photo');
 assert.match(w.document.body.style.getPropertyValue('--custom-background'),/c3luYw==/);
 if(android) {
   assert.equal(w.document.querySelector('#mobile-nav [href="#flow"]'),null);
   assert.equal(writes.find(x=>x.type==='sessions'&&x.uid==='second').rows[0].androidDeviceId,'legacy-device');
 }
 w.test.task({id:'new',title:'Immediate',createdAt:100,date:core.dayKey(),completedDay:''});
 assert.match(w.document.body.textContent,/Immediate/);
 w.test.remove('new');
 await new Promise(resolve=>setTimeout(resolve,100));dom.window.close();
}
console.log('Guest migration IDs, account isolation, immediate task UI and Android history subscription passed.');
