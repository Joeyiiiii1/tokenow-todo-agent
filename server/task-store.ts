import { randomUUID } from "node:crypto";
import { existsSync,mkdirSync,readFileSync,renameSync,writeFileSync } from "node:fs";
import { dirname } from "node:path";
export interface Task {id:string;title:string;done:boolean;[key:string]:unknown;}
function parseTasks(value:unknown):Task[]{if(!Array.isArray(value)||value.some(t=>!t||typeof t!=="object"||typeof t.id!=="string"||typeof t.title!=="string"||typeof t.done!=="boolean"))throw Error("Invalid task storage; original file preserved");return value;}
export interface TaskStore {list():Task[];create(title:string):Task;update(id:string,changes:Partial<Pick<Task,"title"|"done">>):Task|undefined;remove(id:string):boolean;}
export function createJsonTaskStore(filename:string):TaskStore {
 function list():Task[]{if(!existsSync(filename))return [];return parseTasks(JSON.parse(readFileSync(filename,"utf8")));}
 function save(tasks:Task[]){mkdirSync(dirname(filename),{recursive:true});const temporary=filename+".tmp";writeFileSync(temporary,JSON.stringify(tasks,null,2)+"\n");renameSync(temporary,filename);}
 return {list,create(title){const task={id:randomUUID(),title,done:false};save([...list(),task]);return task;},update(id,changes){const tasks=list();const task=tasks.find(item=>item.id===id);if(!task)return undefined;Object.assign(task,changes);save(tasks);return task;},remove(id){const tasks=list();const remaining=tasks.filter(task=>task.id!==id);if(remaining.length===tasks.length)return false;save(remaining);return true;}};
}
