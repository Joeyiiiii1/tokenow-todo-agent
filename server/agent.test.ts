import assert from "node:assert/strict";
import {test} from "node:test";
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {createAgent,type Intent,type Planner} from "./agent.ts";
import {createJsonTaskStore} from "./task-store.ts";
import type {ChatMessage} from "../shared/chat.ts";
function setup(t:any){const dir=mkdtempSync(join(tmpdir(),"tokenow-test-"));t.after(()=>rmSync(dir,{recursive:true,force:true}));const file=join(dir,"tasks.json");const store=createJsonTaskStore(file);return {store,file};}
function send(plannerReply:unknown,store:ReturnType<typeof createJsonTaskStore>,content:string){return createAgent(store,async()=>plannerReply)([{role:"user",content}]);}
test("README 六句对话：使用显式假模型意图，验证执行器与持久化（不是真实模型验收）",async t=>{
 const {store,file}=setup(t);const intents:Intent[]=[{action:"create",title:"买牛奶"},{action:"create",title:"取快递"},{action:"list",filter:"all"},{action:"complete",query:"牛奶"},{action:"delete",query:"取快递"},{action:"list",filter:"all"}];
 const lines=["帮我记一下买牛奶","再记一条取快递","我有哪些任务？","牛奶买好了","取快递这条删掉吧","再给我看看清单"];
 const agent=createAgent(store,async()=>intents.shift());const history:ChatMessage[]=[];
 for(let i=0;i<lines.length;i++){history.push({role:"user",content:lines[i]!});const answer=await agent(history);history.push({role:"assistant",content:answer});if(i===2){assert.match(answer,/待办.*买牛奶/);assert.match(answer,/待办.*取快递/);}if(i===3){assert.equal(store.list()[0]!.done,true);assert.equal(store.list()[1]!.done,false);}if(i===5){assert.match(answer,/已完成.*买牛奶/);assert.doesNotMatch(answer,/取快递/);}}
 const restarted=execFileSync(process.execPath,["--input-type=module","-e",`import {createJsonTaskStore} from ${JSON.stringify(new URL("./task-store.ts",import.meta.url).href)};console.log(JSON.stringify(createJsonTaskStore(process.argv[1]).list()));`,file],{encoding:"utf8"});
 assert.deepEqual(JSON.parse(restarted),store.list());assert.equal(store.list().length,1);
});
test("洗衣服与衣服洗好了",async t=>{const {store}=setup(t);await send({action:"create",title:"洗衣服"},store,"帮我记一下洗衣服");await send({action:"complete",query:"衣服"},store,"衣服洗好了");assert.equal(store.list()[0]!.done,true);});
test("相同未完成任务不重复新增",async t=>{const {store}=setup(t);await send({action:"create",title:"买牛奶"},store,"记买牛奶");await send({action:"create",title:"买牛奶"},store,"记买牛奶");assert.equal(store.list().length,1);});
test("模糊匹配多个任务时不删除",async t=>{const {store}=setup(t);store.create("买牛奶");store.create("买牛奶和面包");assert.match(await send({action:"delete",query:"牛奶"},store,"删除牛奶"),/多条匹配/);assert.equal(store.list().length,2);});
test("完整名称优先于部分匹配",async t=>{const {store}=setup(t);store.create("买牛奶");store.create("买牛奶和面包");await send({action:"delete",query:"买牛奶"},store,"删除买牛奶");assert.deepEqual(store.list().map(t=>t.title),["买牛奶和面包"]);});
test("没有匹配不影响其他任务",async t=>{const {store}=setup(t);store.create("取快递");assert.match(await send({action:"complete",query:"牛奶"},store,"牛奶买好了"),/没有找到/);assert.equal(store.list()[0]!.done,false);});
test("模型异常与无效 JSON 不修改清单",async t=>{const {store}=setup(t);store.create("取快递");const before=store.list();for(const planner of [async()=>{throw Error("simulated");},async()=>({action:"drop"}),async()=>({action:"create",title:""}),async()=>({action:"delete",query:"取快递",id:"fake"})]){assert.match(await createAgent(store,planner)([{role:"user",content:"测试"}]),/未修改/);assert.deepEqual(store.list(),before);}});
test("不能按模型虚构的关键词执行删除",async t=>{const {store}=setup(t);store.create("取快递");assert.match(await send({action:"delete",query:"取快递"},store,"删除它"),/明确写出/);assert.equal(store.list().length,1);});
test("已完成任务再次完成是幂等操作",async t=>{const {store}=setup(t);store.create("买牛奶");await send({action:"complete",query:"牛奶"},store,"牛奶买好了");assert.match(await send({action:"complete",query:"牛奶"},store,"牛奶买好了"),/已经是已完成/);});
test("支持恢复为待办及状态筛选",async t=>{const {store}=setup(t);const a=store.create("买牛奶");store.update(a.id,{done:true});store.create("取快递");const answer=await send({action:"list",filter:"pending"},store,"未完成任务");assert.match(answer,/取快递/);assert.doesNotMatch(answer,/牛奶/);await send({action:"reopen",query:"牛奶"},store,"牛奶恢复待办");assert.equal(store.list()[0]!.done,false);});
test("并发相同创建不会生成两个任务",async t=>{const {store}=setup(t);const a=createAgent(store,async()=>({action:"create",title:"买牛奶"}));await Promise.all([a([{role:"user",content:"买牛奶"}]),a([{role:"user",content:"买牛奶"}])]);assert.equal(store.list().length,1);});
test("保留扩展字段，损坏文件不覆写",t=>{const {store,file}=setup(t);writeFileSync(file,JSON.stringify([{id:"a",title:"买牛奶",done:false,priority:1}]));store.update("a",{done:true});assert.equal(store.list()[0]!.priority,1);writeFileSync(file,"broken");assert.throws(()=>store.create("新任务"));assert.equal(readFileSync(file,"utf8"),"broken");});
