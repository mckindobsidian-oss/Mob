import {chromium} from './.mob-build/browser-check/node_modules/playwright-core/index.mjs';
import assert from 'node:assert/strict';
import {PGlite} from './.mob-build/sql-check/node_modules/@electric-sql/pglite/dist/index.js';
import {readFile} from 'node:fs/promises';
const uid="00000000-0000-4000-8000-000000000001";
const db=new PGlite();
await db.exec(`create role anon;create role authenticated;create schema auth;create schema mob_internal;
create table auth.users(id uuid primary key); insert into auth.users values('${uid}');
create function auth.uid() returns uuid language sql stable as $$ select '${uid}'::uuid $$;
create table public.mob_settings(theme text constraint mob_settings_theme_check check(theme='plain'));`);
await db.exec(await readFile('supabase/migrations/20261212130000_workspace_sync.sql','utf8'));
await db.exec("set role authenticated");
const b=await chromium.launch({executablePath:process.env.LOCALAPPDATA+'/BraveSoftware/Brave-Browser/Application/brave.exe'});
const origin=process.env.MOB_ORIGIN||'http://127.0.0.1:4173';
const errors=[];
async function client(){
 const p=await b.newPage({serviceWorkers:'block'});
 p.on("pageerror",e=>errors.push(e.message));
 await p.exposeFunction('workspace',async(owner,rev,edits)=>{
   const result=await db.query("select public.mob_workspace_sync($1,$2,$3) as s",[owner,rev,JSON.stringify(edits)]);
   return result.rows[0].s;
 });
 await p.route('**/*',r=>r.request().url().endsWith('/supabase.js')?r.fulfill({contentType:'application/javascript',body:`
 export const getConfig=()=>({}),publicConfig=()=>({});
 export async function connectSupabase(){return {
 watchUser(fn){setTimeout(()=>fn({uid:'${uid}'},'SIGNED_IN'),20)},
 watchIdentity(){return ()=>{}},watchList(uid,type,fn){fn([]);return ()=>{}},watchSettings(uid,fn){fn({onboarded:true});return ()=>{}},
 syncWorkspace:window.workspace,handle:async()=>'tester',put:async()=>{},flowSync:async()=>({epoch:0}),flowSnapshot:async()=>({epoch:0,items:[],hours:[],hidden:[],devices:0,visits:0,range:'today'}),youtubeSeconds:async()=>0
 }}`}) : r.request().url().startsWith(origin)?r.continue():r.abort());
 await p.addInitScript(()=>localStorage.setItem('mob:welcome:web','true'));
 await p.goto(origin+'/#notes');
 await p.waitForFunction(uid=>localStorage.getItem('mob:desk-pull:'+uid),uid,{timeout:15000});
 return p;
}
try{
 const a=await client();
 await a.locator('[data-action=note-new]').first().click();
 await a.fill('#note-title','Notebook');await a.fill('#note-body','Practice endgames');
 await a.goto(origin+'/#tasks');await a.click('[data-action=tag-days]');
 await a.fill('[name=tag]','Chess');
 await a.check('[name=repeat]');await a.getByText('Apply tag').click();
 await a.waitForFunction(uid=>+localStorage.getItem('mob:desk-cursor:'+uid)>=6,uid);
 const other=await client();
 assert.equal(await other.inputValue('#note-body'),'Practice endgames');
 await other.goto(origin+'/#tasks');await other.locator('.filters .tag-chip').last().click();
 assert.equal(await other.locator('.match-list button').count(),5);
 assert.equal(await other.locator('.filters .tag-chip').last().innerText(),'Chess');
 assert.deepEqual(errors,[]);
 console.log('Two independent browser profiles exchanged notes and tagged dates through the migration.');
}finally{await b.close();await db.close()}
