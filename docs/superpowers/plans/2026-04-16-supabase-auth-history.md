# Supabase 认证与历史记录实施方案

> **给执行型智能体的说明：** 必须配合 `superpowers:subagent-driven-development`（推荐）或 `superpowers:executing-plans` 按任务逐步落地。步骤使用复选框 `- [ ]` 进行跟踪。

**目标：** 用 Supabase 支持的认证与会话流程、以及可持久化的工作流历史记录，替换当前的 demo 登录与本地历史记录方案。

**架构说明：** 增加 Supabase SSR 客户端工具和服务端会话读取层，引入 `profiles`、`subscriptions`、`workflow_history` 三张表的 SQL migration，并将 UI/API 中原本依赖 demo cookie 的用户方案读取逻辑，替换为 Supabase 数据源。账单页面暂时仍保留 demo 行为，但把套餐切换结果写入 `subscriptions` 表，便于后续接入真实支付。

**技术栈：** Next.js App Router、Supabase SSR、Supabase Postgres、Vitest

---

### 任务 1：补齐 Supabase 基础设施

**涉及文件：**
- 修改：`package.json`
- 修改：`.env.example`
- 新增：`src/features/supabase/client.ts`
- 新增：`src/features/supabase/server.ts`
- 新增：`src/features/supabase/admin.ts`

- [ ] 安装 Supabase 依赖，并补齐所需环境变量名称。
- [ ] 增加浏览器端、服务端、管理端三类客户端封装。

### 任务 2：新增数据库结构

**涉及文件：**
- 新增：`supabase/migrations/20260416_init_auth_history.sql`

- [ ] 创建 `profiles`、`subscriptions`、`workflow_history` 三张表。
- [ ] 为登录用户添加 RLS 策略。
- [ ] 增加触发器逻辑：新用户注册后自动初始化 `profiles` 记录和默认的 `free` 套餐记录。

### 任务 3：替换 demo 会话读取逻辑

**涉及文件：**
- 新增：`src/features/auth/session.ts`
- 修改：`src/app/[locale]/layout.tsx`
- 修改：`src/app/[locale]/page.tsx`
- 修改：`src/app/[locale]/[toolSlug]/page.tsx`
- 修改：`src/app/[locale]/account/page.tsx`
- 修改：`src/app/[locale]/account/billing/page.tsx`
- 修改：`src/app/api/ai/route.ts`
- 修改：`src/app/api/tools/assist/route.ts`

- [ ] 从 Supabase 读取当前用户和生效中的套餐信息。
- [ ] 保留公开页面与工具的匿名访问能力。
- [ ] 所有权限判断都改用数据库中的订阅信息。

### 任务 4：替换 demo 认证动作

**涉及文件：**
- 修改：`src/features/auth/actions.ts`
- 修改：`src/app/[locale]/signin/page.tsx`
- 修改：`src/app/[locale]/pricing/page.tsx`

- [ ] 把 demo 登录替换成邮箱密码注册 / 登录。
- [ ] 把 demo 退出登录替换成 Supabase sign-out。
- [ ] 套餐切换暂时仍视为 demo 账单动作，但写入 `subscriptions` 表。

### 任务 5：把工作流历史记录改成数据库读写

**涉及文件：**
- 新增：`src/app/api/history/route.ts`
- 修改：`src/components/account/history-panel.tsx`
- 修改：`src/components/tools/tool-runner.tsx`
- 修改：`src/features/tools/client-ledger.ts`

- [ ] 新增基于 `workflow_history` 的登录态 GET/POST 历史记录接口。
- [ ] 历史记录面板改为渲染服务端持久化数据。
- [ ] 工具执行成功后，通过接口写入历史记录。
- [ ] 匿名用户的本地使用次数限制仍然保留。

### 任务 6：验证与补充文档

**涉及文件：**
- 新增：`src/features/auth/session.test.ts`
- 新增：`src/features/tools/client-ledger.test.ts`
- 新增：`docs/supabase-production-notes.md`

- [ ] 为套餐解析逻辑和匿名使用次数逻辑补充聚焦测试。
- [ ] 跑通定向测试和生产构建。
- [ ] 补充说明 `Supabase Storage 或 S3` 的含义，以及后续如何接入埋点分析。
