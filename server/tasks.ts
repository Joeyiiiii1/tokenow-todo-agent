import { Router } from "express";
import { z } from "zod";
import type { TaskStore } from "./task-store.ts";
const createSchema=z.strictObject({title:z.string().trim().min(1).max(200)});
const updateSchema=createSchema.partial().extend({done:z.boolean().optional()}).refine(c=>Object.keys(c).length>0);
export function taskRouter(tasks:TaskStore){const router=Router();
 router.get("/",(_req,res)=>{res.json(tasks.list());});
 router.post("/",(req,res)=>{const x=createSchema.safeParse(req.body);if(!x.success)return res.status(400).json({error:"请提供 1 至 200 个字符的任务标题。"});res.status(201).json(tasks.create(x.data.title));});
 router.patch("/:id",(req,res)=>{const x=updateSchema.safeParse(req.body);if(!x.success)return res.status(400).json({error:"请提供有效的 title 或 done 字段。"});const t=tasks.update(req.params.id,x.data);if(!t)return res.status(404).json({error:"找不到这条任务。"});res.json(t);});
 router.delete("/:id",(req,res)=>{if(!tasks.remove(req.params.id))return res.status(404).json({error:"找不到这条任务。"});res.sendStatus(204);});return router;}
