# 明安医疗服务网站

基于 Astro、EmDash CMS 与 Cloudflare Workers 构建的医疗服务方案网站。首页展示可发布的医疗方案、服务流程与常见问题；方案详情页提供邮箱咨询表单。站点面向 `mingan.health`。

面向访客的网页界面及 EmDash 方案管理字段使用英文；本 README 使用中文维护。

前台文字最小字号为 16px；首页流程在桌面端每行最多展示三个步骤，较窄屏幕依次调整为两列或单列。

## 功能

- EmDash 后台管理医疗方案，维护医疗领域、医院专长、可提供服务、适用条件和需核实事项。
- 首页展示牙科、健康体检、中医、眼科、创新医学及康养文化六类服务介绍。
- 首页服务流程展示初步咨询、个性化方案、医院协调、赴华就医和后续支持五个步骤。
- 首页常见问题说明服务范围、咨询、资料、费用、医疗安排、出行、语言支持及康养服务。
- FAQ 下方提供免费初步咨询 CTA、服务宣传语和隐私提示。
- 首页按发布时间展示已发布方案，无需站内搜索。
- 尚无已发布方案时，首页展示明确标注的示例路径及服务介绍；正式发布前需替换为核实后的内容。
- 导航标签依据站内锚点显示英文，兼容数据库中仍保存的旧菜单标签。
- 方案详情页和首页咨询弹窗共用免费初步咨询表单：必填邮箱和 Email 联系授权，可选服务、停留时长、行程类型及最多 2000 字符的需求描述；不要求姓名、身份证件或病历。
- 首页提供通用咨询 CTA；线索标记为 `general-inquiry`，并与方案咨询及来源页面一起写入 D1。
- 咨询邮箱、服务偏好、需求描述、联系授权时间、方案标识和来源页面写入 Cloudflare D1，供授权运营人员后续跟进。
- 媒体文件存放于 Cloudflare R2。

网站没有提供诊断或治疗意见。医院能力、医生信息、接诊资格、费用和医疗安排必须在发布前由运营方核实并注明来源。避免提交不必要的健康或身份信息。

## 本地运行

需要 Node.js（当前 cf CLI 要求 ^22.23.0、^24.22.0 或 ^26.12.0）。Windows PowerShell 可使用以下命令，无需全局安装 pnpm：

```sh
npx.cmd --yes pnpm@11 install --frozen-lockfile
npm.cmd run dev
```

首次打开 `/_emdash/admin` 完成 EmDash 初始化及管理员设置。种子文件定义后台结构；不包含未经核实的医院或医疗方案内容。可从管理后台新建并发布方案。

本地调试询盘提交及查看前，执行 `npx.cmd wrangler d1 migrations apply DB --local --persist-to .cloudflare/state` 创建本地询盘表。当前适配器的开发数据保存在 `.cloudflare/state`，需显式指定该目录；此命令不会应用到线上数据库。

## Cloudflare 配置与部署

项目是 Astro SSR + Cloudflare Workers，不是静态 Cloudflare Pages。当前 Astro 适配器生成 `.cloudflare/output`，必须使用 Cloudflare CLI（`cf`）部署。旧版说明中的 `wrangler deploy` 不适用于当前构建产物。

部署配置以 `cloudflare.config.ts` 为准；`wrangler.jsonc` 保留用于 Wrangler 资源管理与 D1 迁移。修改数据库或 KV 时，应同步两份配置的资源 ID。构建会自动添加 Images 与静态资源绑定。

1. 在项目目录登录 Cloudflare：

   ```sh
   npx.cmd cf auth login
   ```

2. 仅当账户中尚无对应资源时创建生产资源；已创建则直接复用：

   ```sh
   npx.cmd wrangler d1 create mingan-health
   npx.cmd wrangler r2 bucket create mingan-health-media
   npx.cmd wrangler kv namespace create SESSION
   ```

3. 将 D1 数据库 ID 和 KV namespace ID 填入 `cloudflare.config.ts` 的 `worker.env.DB.id` 与 `worker.env.SESSION.id`，并同步 `wrangler.jsonc` 的对应 ID。当前配置已填入现有资源 ID。R2 bucket 名称应与配置中的 `mingan-health-media` 一致。
4. 在 Cloudflare 添加并激活 `mingan.health` zone。确认登录的 Workers 账户与该 zone 属于同一个账户。
5. 应用数据库迁移。需要分别处理 EmDash CMS 核心表和本站咨询表，不能只执行其中一种。

   先构建以生成与当前 EmDash 版本匹配的 `.emdash/migrations.json`：

   ```sh
   npm.cmd run build
   ```

   `scripts/cms-migrations.mjs` 复用 Wrangler 的现有登录，通过官方 `wrangler whoami --json` 确定唯一账户，并在内存中获取当前认证凭据，仅传给 EmDash 迁移子进程，不打印或保存 Token。没有登录时先执行 `npx.cmd wrangler login`。账户超过一个时需设置 `CLOUDFLARE_ACCOUNT_ID` 明确选择目标账户。

   也支持显式设置 `CLOUDFLARE_ACCOUNT_ID` 与 `CLOUDFLARE_API_TOKEN`，用于 CI 等环境；Token 需要目标账户的 D1 编辑权限。显式环境变量优先于现有 OAuth 登录，不要保留失效或属于其他账户的 Token。

   检查并应用 CMS 核心迁移：

   ```sh
   npm.cmd run db:cms:check
   npm.cmd run db:cms:migrate
   npm.cmd run db:cms:check
   ```

   检查发现待迁移项时会以非零状态退出，这是检查结果；继续执行迁移命令，核对显示的目标数据库并确认。最后一次检查应通过。迁移命令会依据已执行记录处理待迁移项，EmDash 升级后也应使用新构建生成的清单检查和迁移。

   再应用本站咨询表迁移：

   ```sh
   npx.cmd wrangler d1 migrations apply mingan-health --remote
   ```

   该命令仅应用 `migrations/` 中尚未执行的迁移，包括咨询表、来源页面 URL，以及 `0003_consultation_preferences.sql` 中的服务偏好与授权时间字段，不会创建 EmDash 核心表。新版询盘表单上线前必须先应用这些迁移；旧记录的新增字段为空，授权时间为 NULL。

   使用上述脚本复用 OAuth 时，不会在当前终端设置额外的环境变量。如果自行设置了临时凭据，应在完成后用 `Remove-Item Env:CLOUDFLARE_API_TOKEN` 和 `Remove-Item Env:CLOUDFLARE_ACCOUNT_ID` 清除，再继续使用 cf 的 OAuth 登录部署。

   如果上线后仍显示 `Database migrations are required. Apply the deployment migration manifest and retry.`，先执行 `npm.cmd run db:cms:status`，核对目标数据库、待执行项目及迁移锁，不能仅凭页面提示认定数据库完全没有初始化。迁移中断可能留下部分表结构和仍被占用的锁；不要手动插入迁移完成记录或清空数据库。仅修复数据库通常不需要重新发布 Worker。

   对于确定已停止的迁移：先使用 `npx.cmd wrangler d1 export DB --remote --output <备份文件路径>` 备份，再用状态输出中的实际锁 ID 和目标指纹运行 `npm.cmd run db:cms:migrate -- --take-over-lock <锁ID> --expected-target-fingerprint <目标指纹>`，由 EmDash 官方执行器接管并续跑。仅在确认没有迁移仍在运行时操作，不要复用过期的锁 ID。完成后必须重新检查迁移状态和线上页面。
6. 构建并部署 Worker：

   ```sh
   npm.cmd run deploy
   ```

   脚本先执行 `astro build`，再运行 `cf deploy --prebuilt` 上传刚生成的构建产物，避免重复构建。部署后使用输出中的访问地址检查 Worker 是否正常。
7. 在 Cloudflare Dashboard 打开 Workers & Pages，进入 `mingan-health` Worker 的 Settings → Domains & Routes → Add → Custom Domain，添加实际使用的域名，例如 `mingan.health`。测试时也可使用该 Worker 的 HTTPS 测试地址；域名必须已路由到此 Worker。
8. 访问当前地址下的 `/_emdash/admin` 完成 EmDash 管理员设置；首次初始化会根据构建内嵌的 seed 配置内容类型、字段和菜单。然后在后台创建、核实并发布正式方案。

构建产物包含 Cloudflare Images 绑定 `IMAGES`；如果账户部署时提示该绑定不可用，请在 Cloudflare Images/Workers 配置中启用并绑定 Images 服务。不要在生产环境使用虚构医院信息作为正式方案。

上线前还需确定谁会定期检查 D1 中的新咨询，并补齐实际运营方联系邮箱、数据保留期限及咨询处理说明。当前项目不发送咨询邮件通知；客户提交后只会将记录写入 D1，不会自动通知运营人员。

## 域名与后台认证

项目不在 Astro `site`、EmDash `siteUrl` 或 Worker 变量中写死生产域名，也不配置固定的 Passkey 来源列表。后台登录跳转及 Passkey 认证使用当前请求地址，因此已绑定到同一 Worker 的自定义域名和 HTTPS 测试地址都可作为后台入口。

正式公开地址可在 EmDash 后台的站点设置中修改 Site URL/域名。该设置用于公开链接、sitemap 和页面 canonical；未设置时，本站页面 canonical 使用当前访问地址。设置域名前必须先在 Cloudflare 绑定域名并完成 DNS/HTTPS 配置，CMS 的设置不会代替 Cloudflare 路由。

不要在 Cloudflare 控制台额外设置 `EMDASH_SITE_URL` 或 `SITE_URL` 来覆盖当前请求地址；也不要保留旧的 `EMDASH_ALLOWED_ORIGINS` 固定列表，否则仍可能影响测试域名的认证。旧 `PUBLIC_SITE_URL` 变量在本站已不再使用。

Passkey 与注册时使用的 RP ID（通常为域名）绑定。换到无关的测试域名，或在当前按请求域名配置下切换根域与 www 时，原 Passkey 不保证可用；应在已登录会话中为要使用的域名注册对应凭据，或使用已配置的其他登录方式进入。不要在新域名验证成功前删除旧凭据。HTTPS 为线上 Passkey 的必要条件，本地 localhost 可使用浏览器提供的开发例外。

## 咨询跟进

登录 EmDash 后台后，点击侧栏中的“询盘管理”，可在保留后台导航的页面内查看询盘。入口为 `/_emdash/admin/plugins/medical-inquiries/inquiries`。本站通过本地原生插件注册导航和 React 页面，复用下述服务端列表，不修改 EmDash 核心文件，也不新增依赖。列表仅允许角色等级至少为 50 的管理员访问，并设置 `private, no-store` 禁止缓存，页面文字最小为 16px。

表单提交后，记录存储在 D1 的 `consultations` 表中，状态初始为 `new`。授权管理员可访问 `/admin/consultations` 查看咨询列表、服务偏好、需求描述和联系授权时间，按状态筛选，并通过邮箱和来源页面快捷跟进；EmDash 登录会话会保护该页面。接口校验选项、邮箱、需求长度和必选联系授权，拒绝无效提交。当前版本仍不发送自动邮件通知，状态更新需后续接入管理操作或通过 D1 工具处理。

## 主要目录

- `src/pages/`：首页、方案详情、咨询接口及确认页
- `src/pages/admin/consultations.astro`：受 EmDash 管理员会话保护的咨询列表
- `src/plugins/inquiries/`：询盘后台导航注册和嵌入式查看页面
- `src/layouts/`：全站布局和导航
- `src/components/ConsultationForm.astro`：首页和方案详情共用的询盘表单
- `src/lib/consultation.ts`：表单选项及提交校验
- `public/styles/site.css`：站点样式
- `public/images/`：站点使用的公共图片；`faq-hospital.webp` 用于首页 FAQ 区块，`consultation-reception.webp` 用于首页咨询 CTA 区块
- `seed/seed.json`：EmDash 内容类型与主导航
- `migrations/`：D1 咨询数据表
- `scripts/cms-migrations.mjs`：复用 Cloudflare 登录执行 CMS 核心迁移和状态检查
- `cloudflare.config.ts`：构建和 cf 部署使用的 Worker 与资源绑定
- `wrangler.jsonc`：Wrangler 资源管理及 D1 迁移配置

## 验证

```sh
npm.cmd run test:consultations
npm.cmd run emdash:validate
npm.cmd run build
```
