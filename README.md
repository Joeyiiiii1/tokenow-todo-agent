# 小明 · todo-agent

Tokenow Tech 实战题的独立重做实现。用户通过中文对话添加、查看、完成、删除和恢复待办，任务保存在本机 JSON 文件中。前端为 React，服务端为 Express，模型通过 OpenAI SDK 调用 DeepSeek。模型生成结构化意图，由程序校验后执行；任务 ID 从实际存储解析。

项目依据已读取的 TokeNow/todo-agent 模板源码重建，参考提交为 `d3f495f6ffc73a9f5bd715a64d951cc4f5505e7a`，不是原仓库的完整克隆，也不声称只修改了 agent.ts。

## 本地运行

需要 Node.js >= 24.12，以及能够访问 npm 和 DeepSeek API 的网络。

当前尚无 `package-lock.json`：本环境连接 npm 时出现 `ENOTFOUND registry.npmjs.org`，依赖安装、构建和类型检查未完成，不能声称已可用 `npm ci` 安装。首次请在联网环境执行：

```sh
npm install
```

成功生成并保留 `package-lock.json` 后，后续可使用：

```sh
npm ci
```

在项目根目录自行创建 `.env`，填写自己的密钥：

```dotenv
DEEPSEEK_API_KEY=your_deepseek_api_key
DEEPSEEK_MODEL=deepseek-flash
```

`deepseek-flash` 是代码当前默认模型；当前账号是否可调用该模型尚未验证，如不可用，请填写账号实际支持的模型 ID。

```sh
npm run dev
```

该命令先构建前端，再启动服务。访问 http://127.0.0.1:3000 。`.env`、依赖、构建产物、运行数据均已列入 `.gitignore`，不得提交真实密钥。

## 验证

```sh
npm test
npm run typecheck
npm run build
# 配好 .env 且安装好依赖后，以下命令会实际调用 DeepSeek 并产生 API 费用：
npm run test:live
```

2026-11-28 本地重跑 `npm test`：12 项通过、0 项失败。其中六句验收对话使用注入的模拟模型意图，验证执行器与持久化；不代表真实 DeepSeek 的中文理解或端到端验收通过。真实模型测试尚未执行通过。具体对话及限制见 [SUBMIT.md](SUBMIT.md)。

## 限制

单用户、单进程本地应用，无登录鉴权，请勿直接开放公网服务。聊天记录不持久化；任务清单持久化。未实现到期日、子任务、优先级和批量指令。指代不清或匹配多个任务时要求澄清。构建、类型检查、HTTP 集成及真实模型对话目前尚未验证通过。
