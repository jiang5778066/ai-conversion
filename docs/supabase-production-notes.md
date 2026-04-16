# Supabase 生产环境接入说明

## `Supabase Storage` 或 `S3` 代表什么

当前项目还是以内存处理文件、再把结果直接返回浏览器为主，还没有真正的持久化对象存储。

后续如果你要把用户上传文件、生成结果、签名图片这些内容长期保存，一般有两种做法：

1. **Supabase Storage**
   适合希望把认证、数据库、私有文件桶统一放在一个平台上的场景。用户上传原文件、生成导出文件、签名图片、头像等，都很适合放在这里。访问控制可以结合 Bucket 策略和 RLS 做用户级隔离。
2. **兼容 S3 的对象存储**
   适合希望把存储和 Supabase 解耦、需要更强 CDN 分发、或者后续可能迁移到 AWS S3 / Cloudflare R2 / Backblaze B2 这类方案的场景。更适合大文件、重流量、长生命周期管理和多服务架构。

这个项目当前更建议先从 **Supabase Storage** 开始，如果你的目标是：

- 每个用户有自己的私有上传文件
- 生成产物沿用 Supabase 用户身份体系做归属控制
- 首发阶段尽量降低运维复杂度

如果后面出现下面这些情况，再考虑切到 **S3 兼容存储**：

- 文档量明显增大
- 带宽和存储成本开始敏感
- 需要更灵活的对象生命周期策略或外部 CDN 分发

## 建议的存储目录结构

可以先建立一个私有 bucket，例如 `user-files`，路径约定如下：

```text
<user-id>/inputs/<timestamp>-original-file.ext
<user-id>/outputs/<timestamp>-converted-file.ext
<user-id>/signatures/<signature-id>.png
```

这样做的好处是，用户归属、清理规则、后续审计都比较直观。

## 建议的分析埋点方案

当前项目里的 `trackEvent()` 还只是开发阶段日志输出，正式上线前需要接入真实的埋点平台，并且尽量保持现有事件名不变。

首发阶段推荐：

1. **PostHog**
   适合做产品分析、漏斗分析、留存、功能开关，以及运营自己查看事件流。

第一版最小事件集可以先保留这些：

- `tool_view`
- `tool_start`
- `tool_success`
- `tool_limit_hit`
- `sign_in`
- `checkout_start`
- `upgrade`
- `ai_action_start`
- `ai_action_success`

建议统一带上的属性：

- `tool`
- `locale`
- `plan`
- `mode`
- `is_signed_in`
- `used_server_assist`

## 后续如何接入分析埋点

1. 安装埋点 SDK，例如 `posthog-js`。
2. 只在浏览器端初始化，避免服务端重复上报。
3. 把 `src/features/analytics/events.ts` 里的 `console.info` 分支替换成真实埋点调用。
4. 保持事件命名稳定，避免后续仪表盘和漏斗统计失效。
5. 不要把原始文档内容、包含个人信息的文件名、OCR 文本等敏感信息发送到埋点系统。

## 隐私与安全建议

以下内容不要发送到埋点平台：

- 用户上传的文件内容
- OCR 识别文本
- 含有文档内容的 AI 提示词或 AI 返回结果
- Secret Key
- 支付渠道 token

埋点里只保留运营元数据和粗粒度产品行为信号即可。
