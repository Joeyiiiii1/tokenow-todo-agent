// Run locally after filling .env. Makes eight actual DeepSeek requests.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dir=await mkdtemp(join(tmpdir(),'tokenow-live-'));
const base='http://127.0.0.1:3107';let child;let history=[];
async function start(){child=spawn(process.execPath,['--env-file-if-exists=.env','server/index.ts'],{env:{...process.env,PORT:'3107',TASKS_FILE:join(dir,'tasks.json')},stdio:'ignore'});for(let i=0;i<100;i++){try{if((await fetch(base+'/api/tasks')).ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('Server failed to start');}
async function stop(){if(child&&!child.killed){const c=child;await new Promise(resolve=>{c.once('exit',resolve);c.kill();});}}
async function tasks(){return (await fetch(base+'/api/tasks')).json();}
async function say(content){history.push({role:'user',content});const r=await fetch(base+'/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({messages:history})});assert.equal(r.status,200);const body=await r.json();assert.equal(typeof body.reply,'string');history.push({role:'assistant',content:body.reply});}
try{
 await start();assert.deepEqual(await tasks(),[]);
 await say('帮我记一下买牛奶');assert.equal((await tasks())[0]?.title,'买牛奶');
 await say('再记一条取快递');assert.equal((await tasks()).length,2);
 await say('我有哪些任务？');assert.match(history.at(-1).content,/买牛奶/);assert.match(history.at(-1).content,/取快递/);
 await say('牛奶买好了');assert.equal((await tasks())[0]?.done,true);assert.equal((await tasks())[1]?.done,false);
 await say('取快递这条删掉吧');assert.equal((await tasks()).length,1);
 await say('再给我看看清单');assert.match(history.at(-1).content,/已完成.*买牛奶/);assert.doesNotMatch(history.at(-1).content,/取快递/);
 await stop();await start();assert.equal((await tasks())[0]?.done,true);
 await say('帮我记一下洗衣服');await say('衣服洗好了');assert.equal((await tasks()).find(t=>t.title==='洗衣服')?.done,true);
 console.log('LIVE PASS: README 6 turns + laundry + actual process restart.');
}catch{console.error('LIVE FAIL: inspect local model configuration and task results; no secrets logged.');process.exitCode=1;}finally{await stop();await rm(dir,{recursive:true,force:true});}
