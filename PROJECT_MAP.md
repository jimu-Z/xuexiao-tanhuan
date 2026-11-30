# PROJECT_MAP — 学生谈心谈话管理系统（XueXiaoTanHuan）

> 通读状态：P0 ✅ P1 ✅ P2 ✅ P3 ✅ P4 ✅ P5 ✅ P6 ✅ P7 ✅ P8 ✅
> 覆盖：`RuoYi-Vue-master`（后端 7 模块 + 管理端前端）✅ / `Student-UI` ✅ / `database` ✅ / `deploy` ✅ / `docs` 🟡（仅索引，未逐篇核）/ `scripts·qa-runtime·logs` ✅（已定性为生成物）
> 最后更新 2026-11-05 | 由 AI 通读生成，**每条结论可核查**
> 档位约定：**[确认]** = 读过源码或跑过命令｜**[推测]** = 从代码形态推断｜**[未知]** = 缺信息，见 §10

---

## 1. 一页摘要（≤400 字）

**是什么**：德州学院「学生谈心谈话」管理系统。若依 RuoYi-Vue 3.9.2 二次开发，业务域集中在 `com.ruoyi.talk` 包。老师发起谈话 → 按学生拆记录 → 跟进 → 统计与 Word/Excel 导出。**[确认]** `pom.xml:9,16`

**给谁用**：四类角色 —— `admin`/`school_admin`（全校）、`college_admin`（本院）、`talk_teacher`（本院，只能写本人创建或参与的谈话）。学生端代码完整但**当前不可用**（见 §9 坑 5）。**[确认]** `TalkPermissionUtils.java:19-21,116-125`

**技术栈**：Spring Boot 4.0.3 + MyBatis + MySQL 8 + Redis + Druid（Java 17 编译，本机 Java 21 可编）；前端两套**独立** Vue2 + Element-UI 工程（管理端 6080、学生端 6090），不是 monorepo workspace。**[确认]** `pom.xml:19-20`、`ruoyi-ui/vue.config.js:15`、`Student-UI/vue.config.js:17`

**怎么跑**：见 §5。本机已有可用的 QA 栈在**非默认端口**（MySQL 63406 / Redis 63979 / 后端 63960），免登录接口已实测打通。

**最关键 3 个文件**
1. `ruoyi-system/src/main/java/com/ruoyi/talk/security/TalkPermissionUtils.java` —— 数据权限唯一闸门，**全模块只有 8 处调用它**
2. `ruoyi-system/src/main/java/com/ruoyi/talk/service/impl/TalkSessionServiceImpl.java` —— 谈话主业务与事务边界
3. `ruoyi-system/src/main/resources/mapper/talk/TalkSessionMapper.xml` —— 学院隔离真正落地的地方

**最需注意 3 件事**
1. 学院隔离是**靠 Mapper XML 里 `<if test="params.collegeDeptId != null">` 生效**的：Service 不调 `applyCollegeScope` 就等于没隔离，而且**不报错、静默越权**。
2. `database/schema.sql` **落后于代码三处**（缺 `talk_session_participant` 表、缺 `revision` 列、`talk_person` 只有 50 字符），照它建库当场 500。
3. `TOKEN_SECRET` 无默认值；Redis 端口硬编码 6379 没有环境变量。

---

## 2. 目录地图

| 目录 | 职责 | 改这里会影响 | 备注 |
|---|---|---|---|
| `RuoYi-Vue-master/` | 后端 + 管理端的 Maven 聚合工程根 | 全部业务 | `pom.xml` 聚合 7 模块 |
| `ruoyi-admin/` | 启动模块：`RuoYiApplication`、`application*.yml`、系统级 Controller | 启动、端口、配置、登录入口 | **唯一有 main() 的模块** |
| `ruoyi-framework/` | 安全链、JWT、拦截器、多数据源、全局异常、日志切面、CORS、XSS | 登录/鉴权/错误响应/CORS | 与若依原版差异小 |
| `ruoyi-system/` | **业务重心**：`com/ruoyi/talk/**`（谈话域 130 文件）+ `com/ruoyi/system/**` | 谈话全部功能 | 改动 90% 落在这里 |
| `ruoyi-common/` | 工具、通用实体、注解、Excel/POI 封装、Redis 封装 | 全局 | 被所有模块依赖 |
| `ruoyi-quartz/` | 定时任务（若依内置 + `RyTask.talkBackup`） | 备份任务 | 备份任务当前是坏的，见 §6.6 |
| `ruoyi-generator/` | 代码生成器（若依内置） | 无业务影响 | 业务未用 |
| `ruoyi-ui/` | 管理端 Vue2（6080）；谈话页在 `src/views/talk/`（16 个目录），API 在 `src/api/talk/`（11 模块） | 管理端全部 UI | 39519 文件，绝大多数是 `node_modules` |
| `Student-UI/` | 学生端 Vue2（6090）；仅 6 个页面、2 个 api 模块 | 学生端 | 独立 npm 工程 |
| `database/` | **对外初始化**：`schema.sql`(46 表) / `seed.sql` / `bootstrap-admin.sql` | 全新部署 | 与 `RuoYi-Vue-master/sql/` 是两套 |
| `RuoYi-Vue-master/sql/` | **增量升级** 19 个脚本（v2/v3/v9/v10 + 菜单 + 迁移） | 存量库升级 | 按版本顺序执行 |
| `deploy/` | 构建产物 + 20+ 个历史发布快照 + 元数据（6441 文件） | 生产部署 | **生成物，别手改；也污染全仓 grep** |
| `deploy-backup-20260909-1815/` | 某次部署前的快照（306 文件） | 无 | 生成物 |
| `docs/` | 21 个文档：接口索引、字段清单、审计报告、台账 xlsx | 无（给人看） | **非证据**，需回源码核对 |
| `scripts/` | 15 个零散脚本：Python 造数 + Node 浏览器回归 | 无（QA 用） | 不在任何测试框架里 |
| `qa-runtime/` | QA 运行痕迹（10931 文件：MySQL 数据目录、日志、截图、带口令的 ps1） | 无 | 生成物；**含明文口令，勿外传** |
| `logs/` `outputs/` | 运行日志与导出产物 | 无 | 生成物 |
| `.agents/` `.github/` `.vscode/` | agent skills 定义 / java-upgrade hook / 编辑器配置 | 无 | 元数据；`.github` 无 CI workflow |

**根目录散落文件（无归属目录，单独列出）**

| 文件 | 归属 | 说明 |
|---|---|---|
| `nginx-admin-6080.conf` / `nginx-tanhuan.conf` / `nginx-student-6090.conf` | 运维配置 | 生产反代模板，见 §5.5；student 那份只有注释 |
| `HANDOFF.md` / `SOURCE-SETUP.md` / `远程DSH使用说明.md` | 文档 | 交接与搭建说明，**非证据**，需回源码核对 |
| `remote-dsh-open.ps1` | **与本项目无关** | DSH 的 SSH 隧道脚本（`127.0.0.1:3080`），不要当项目代码读 |
| `qa-test-db-20261028.sql` | 生成物 | 一次 QA 的库快照（被 `.gitignore` 的 `/*.sql` 规则忽略，但实际未跟踪） |
| `*.xlsx` / `学生谈心谈话记录表.docx`（5 个） | 业务模板素材 | 台账/记录表模板，与 `docs/` 下的同名文件是两批 |
| `skills-lock.json` / `.gitignore` | 元数据 | agent skills 版本锁 / 忽略规则 |

**边界划分**

| 类别 | 位置 |
|---|---|
| 源码 | `RuoYi-Vue-master/ruoyi-*/src/`、`ruoyi-ui/src/`、`Student-UI/src/` |
| 生成物 | `deploy/`、`deploy-backup-*/`、`qa-runtime/`、`logs/`、`outputs/`、`*/target/`、`*/node_modules/`、`*/dist/` |
| 测试 | `RuoYi-Vue-master/ruoyi-*/src/test/java/`（68 个类 / 388 项）；`scripts/*.cjs`、`scripts/test_*.py` 是脚本级回归，不在 JUnit 内 |
| 文档 | `docs/`、`CONTEXT.md`、`GLOSSARY.md`、`CLAUDE.md`、`AGENTS.md`、`docs/adr/`（在 `RuoYi-Vue-master/` 下） |
| 运维配置 | 仓库根三个 `nginx-*.conf`、`deploy/`、`.env.*`、`application*.yml` |

---

## 3. 入口点

| 类型 | 位置 | 说明 |
|---|---|---|
| 程序主入口 | `ruoyi-admin/.../com/ruoyi/RuoYiApplication.java:15-18` | `@SpringBootApplication(exclude=DataSourceAutoConfiguration)` + `@ComponentScan("com.ruoyi")`；显式排除数据源自动配置，Druid 走 `application-druid.yml` 自装配 |
| 配置主文件 | `ruoyi-admin/src/main/resources/application.yml` | 端口 `:20`=6060、token `:99,101`、profile `:11`、Redis `:76-82`、multipart `:59-63`、XSS `:153` |
| 数据源配置 | `application-druid.yml:9-11` | `${DB_URL}` / `${DB_USERNAME:xuexiaotanhua}` / `${DB_PASSWORD:}` |
| HTTP 路由注册 | **无集中注册表**；注解分散在 36 个 `@RestController` | 共 241 个方法级映射；talk 域 95 个（见 §7.1）。前缀两套并存，见 §9 坑 4 |
| 安全过滤链 | `ruoyi-framework/.../config/SecurityConfig.java:113-120` | 匿名白名单 = `/login`、`/register`、`/captchaImage`、静态资源、`/profile/**` |
| 权限判定实现 | `PermissionService.java:27-39`（`@ss.hasPermi`）+ `SysPermissionService.java:60-89` | 落到数据库列 `sys_menu.perms` |
| 管理端前端入口 | `ruoyi-ui/src/main.js` → `permission.js:18-66` 路由守卫 → `router/index.js`（静态 11 个 talk 页）+ `store/modules/permission.js:34-52`（后端菜单推 13 个 talk 页） | **双轨制**，见 §3.1 |
| 学生端前端入口 | `Student-UI/src/main.js:12-34`（守卫直接写在 main.js，无 permission.js）→ `router/index.js` | 白名单只有 `/login`，无角色校验 |
| 定时任务 | `ruoyi-quartz/.../task/RyTask.java:39` `talkBackup()`，靠 Quartz + `sys_job` 驱动 | 当前必然失败，见 §6.6 |
| 消息消费者 | **无** | 全仓无 MQ 依赖 |
| Nginx 入口 | 仓库根 `nginx-admin-6080.conf` / `nginx-tanhuan.conf` / `nginx-student-6090.conf` | 见 §5.5 |

### 3.1 管理端路由双轨制（新增页面必读）

| 轨 | 数量 | 机制 | 文件 |
|---|---|---|---|
| 静态路由 | 11 个 talk 页 | 写死在 `router/index.js`，`hidden` 隐藏 | `:84,97,103,109,115,121,127,133,139,145,151` |
| 动态菜单路由 | 13 个 talk 页 | 后端 `/getRouters` → `selectMenuTreeByUserId` → `component` 字符串经 `loadView` 变组件 | `SysLoginController.java:119-124`、`store/modules/permission.js:66-77`、菜单定义在 `sql/talk_menu*.sql` |

有 9 个页面两轨都有（组件同一份，路径不同，如 `/talk/my-records` 与 `/talk/myrecords`）。**想让新页面对管理员可见 → 必须写 `sys_menu`；想绕过菜单权限直连 → 写静态路由 + `permission.js:12` 白名单。**

---

## 4. 主干链路：老师「发起一次谈话」（表单 → 三张表 → 附件）

选它的理由：这是本系统唯一的核心写动作，一次穿过 Vue 表单 → axios → Spring 安全链 → Controller → Service 事务 → 3 张表 → MyBatis XML，同时暴露权限模型、事务边界与错误处理约定。

| # | 文件:行 | 做了什么（输入 → 输出） |
|---|---|---|
| 1 | `ruoyi-ui/src/views/talk/talkInitiate/index.vue:546` `submitForm()` | 表单校验通过后拼 `data`（`:551-566`）：talkType/talkTime/participants/tags/studentIds/studentDataList |
| 2 | 同文件 `:567-572` | `createTalk` 成功 → 从 `res.data.sessionId` 取回主键存 `savedSessionId`；取不到则抛「未获取到已保存谈话」。**这是附件上传的前置条件** |
| 3 | `ruoyi-ui/src/api/talk/talkInitiate.js:7-12` | `POST /ruoyi-system/talksession/create` |
| 4 | `ruoyi-ui/src/utils/request.js:18,24-36,80` | axios：`baseURL=VUE_APP_BASE_API`，请求拦截器注入 `Authorization: Bearer <token>`，响应拦截器拆 `res.data` |
| 5 | `ruoyi-ui/vue.config.js:13,37-45` | dev-server 把 `/dev-api` 代理到 `http://127.0.0.1:6060` 并 pathRewrite 去前缀 |
| 6 | `TalkSessionController.java:130-143` | 三重护栏：`@PreAuthorize('talk:session:add')` + `@Log(INSERT)` + `@RepeatSubmit`（Redis 防重）。捕 `ServiceException` → `AjaxResult.error` 且置 `writeRejected=true`（`:140`），让前端区分「业务拒绝」与「结果未知」 |
| 7 | `TalkSessionServiceImpl.java:188-255` | `@Transactional`。顺序：校验 → 定学院 → 权限 → 谈话人 → 插 session → participants → tags → 循环插 records |
| 8 | `TalkSessionServiceImpl.java:299-336` | `validateCreateRequest`：首次写库前的全部校验（类型/严格日期/学生非空不重复/individual 恰 1 人/跟进状态合法）→ `java.util.Date` |
| 9 | `TalkSessionServiceImpl.java:389-414` | `resolveSessionCollege`：逐个查学生 → 沿 `dept_type=college` 上溯（`:433-451`，≤32 层、带环路 visited）→ 唯一 collegeDeptId；跨院/学生不存在/无学院即抛异常 |
| 10 | `TalkPermissionUtils.java:83-93` `requireCollegeAccess` | 全局管理员放行；否则须 `collegeDeptId == currentCollegeId()`。`currentCollegeId()`（`:61-72`）在用户部门不是 `dept_type=college` 时返回哨兵 `-1` |
| 11 | `TalkSessionServiceImpl.java:257-296` | `prepareParticipants`：系统教师须在本学院在用；自定义谈话人去重且 ≤100 字；`talk_person` 文本由 `formatParticipants` 拼到 **≤500 字** |
| 12 | `TalkSessionMapper.xml:77` | `insertTalkSession`，`useGeneratedKeys="true" keyProperty="sessionId"` —— **主键回填，第 2 步能拿到 id 的根本原因** |
| 13 | `TalkSessionServiceImpl.java:231-252` | 每个 studentId 插一条 `talk_student_record`：`notified=1`、`teacherNotified=0`，反馈/计划/状态取 `TalkConstants.DEFAULT_*` |
| 14 | `TalkStudentRecordMapper.xml` | 落 `talk_student_record` |
| 15 | `talkInitiate/index.vue:573` → `api/talk/talkAttachment.js` → `TalkAttachmentController` | 会话已存在后按 sessionId 顺序上传附件；失败重试复用 `savedSessionId`，不重复建会话（`:600-606`） |

**加一个同类接口要动的 7 个文件（按序）**
1. `talk/domain/` 实体
2. `talk/mapper/XxxMapper.java` + `resources/mapper/talk/XxxMapper.xml`（**一对，缺一不可**；`mybatis.mapperLocations` 见 `application.yml:110`）
3. `talk/service/IXxxService.java` + `service/impl/XxxServiceImpl.java`（查询接口**必须**调 `TalkPermissionUtils.applyCollegeScope`）
4. `talk/controller/XxxController.java`（前缀二选一，见 §9 坑 4）
5. `ruoyi-ui/src/api/talk/xxx.js`
6. `ruoyi-ui/src/views/talk/xxx/index.vue`
7. `sql/*.sql` 插 `sys_menu`（菜单 + 按钮权限，`INSERT IGNORE` 幂等）+ `sys_role_menu` 授权 —— **漏这步前端按钮不显示、后端 403**

---

## 5. 跑起来（实测）

### 5.1 三栏结论表

| 判定 | 项目 | 命令 | 结果摘录 |
|---|---|---|---|
| **能跑** | 后端编译 | `cd RuoYi-Vue-master && mvn -B -DskipTests -T1C compile` | `BUILD SUCCESS` / 7 模块全 SUCCESS / `28.957 s` |
| **能跑** | 后端测试 | `cd RuoYi-Vue-master && mvn -B test` | `BUILD SUCCESS`；**68 个测试类 388 项，failures 0 / errors 0**；`58.474 s` |
| **能跑** | 管理端构建 | `cd RuoYi-Vue-master/ruoyi-ui && npm run build:prod` | `DONE  Build complete.` |
| **能跑** | 学生端构建 | `cd Student-UI && npm run build:prod` | `DONE  Build complete.` |
| **能跑** | 真实请求（免登录端点） | `curl -s http://127.0.0.1:63960/captchaImage` | `http=200`，body `{"msg":"操作成功","code":200,"captchaEnabled":false}`，23.9 ms |
| **能跑** | 鉴权真的生效 | `curl -s http://127.0.0.1:63960/ruoyi-system/talksession/list`（无 token） | body `{"msg":"请求访问：/ruoyi-system/talksession/list，认证失败，无法访问系统资源","code":401}` —— 注意 **HTTP 状态码仍是 200**，用 `-w %{http_code}` 判断会误判为放行 |
| **跑不通** | 用默认端口启动 | `java -jar ruoyi-admin/target/ruoyi-admin.jar`（不设 DB/REDIS 环境变量） | Tomcat 11 起在 6060，随后 `DruidDataSource - init datasource error` → `CommunicationsException`。根因：MySQL80 服务 `Stopped`，3306 无监听 |
| **未验证** | 用本机活着的栈完整走一遍登录 | — | 已知 63960 在跑、免登录端点通；但**登录取 token 需要口令**，我没有账号口令，故未做登录后链路验证 |

> **本节最重要的一条**：**本机已经有一套活着的 QA 栈，只是不在默认端口上** —— MySQL `127.0.0.1:63406`(PID 7448, v8.0.42)、Redis `127.0.0.1:63979`(PID 22568)、后端 `127.0.0.1:63960`(PID 2204)，均 `netstat` 实测 `LISTENING`。所以「后端跑不起来」只对**默认配置**成立，对这套 QA 栈不成立。配置在 `qa-runtime/ui-20261028/qa.yml`。

### 5.2 从零到跑起来的最短路径（10 条）

```bash
 1  sc query MySQL80                                   # 实测 STATE: 1 STOPPED；或用已活着的 63406 实例
 2  netstat -ano | grep -E ':(3306|6379) '             # 实测无输出 → 立刻知道第 3 步要挂
 3  mysql -uroot -p -e "CREATE DATABASE xuexiaotanhua DEFAULT CHARSET utf8mb4"
 4  mysql -uroot -p xuexiaotanhua < database/schema.sql                  # 46 表
 5  mysql -uroot -p xuexiaotanhua < database/seed.sql                    # 必须先 4 后 5
 6  mysql -uroot -p xuexiaotanhua -e "SET @bootstrap_admin_hash='<60位BCrypt>'; SOURCE database/bootstrap-admin.sql;"
 7  mysql -uroot -p xuexiaotanhua < RuoYi-Vue-master/sql/talk_session_participant_20261105.sql   # → 47 表，不可省
 8  export TOKEN_SECRET=$(openssl rand -base64 48) DB_PASSWORD=<口令> && java -jar RuoYi-Vue-master/ruoyi-admin/target/ruoyi-admin.jar
 9  cd RuoYi-Vue-master/ruoyi-ui && npm run dev          # 6080，/dev-api → 127.0.0.1:6060
10  curl -s http://127.0.0.1:6060/captchaImage           # 期望 {"code":200,...}
```

**诚实标注**：
- 第 1、2、10 步**我实跑过**（输出见 §5.1）。
- 第 3–7 步**没跑**：本机 3306 无服务，我不启停系统服务、不改数据库（本轮只读铁律）。
- 第 7 步**不可省**是硬结论：`grep talk_session_participant database/schema.sql` 命中 0，而 `TalkSessionParticipantMapper.xml:7` 已在查它；本机 63406 的库实测 **47 张表**（`schema.sql` 46 + 迁移 1），反证目标态是 47。
- 第 8 步**已知会在 Redis 上二次卡**：`application.yml:78` 把端口硬编码成 6379，**没有 `REDIS_PORT` 占位符**；本机 Redis 在 63979。
- 第 6 步 `bootstrap-admin.sql` 在 hash 缺失/非 60 位/前缀不对时**静默不插入**，不报错。

### 5.3 关键启动参数速查

| 参数 | 默认值 | 不设会怎样 | 定义位置 |
|---|---|---|---|
| **`TOKEN_SECRET`** | **无** | **启动即失败**（全清单唯一无默认值者） | `application.yml:101` |
| `DB_URL` | `jdbc:mysql://127.0.0.1:3306/xuexiaotanhua…` | 回落本机库 | `application-druid.yml:9` |
| `DB_USERNAME` | `xuexiaotanhua` | 回落该用户 | `application-druid.yml:10` |
| `DB_PASSWORD` | 空串 | 认证失败（配置在、连不上） | `application-druid.yml:11` |
| `DRUID_PASSWORD` | 空串 | Druid 监控页空密码 | `application-druid.yml:51` |
| `REDIS_HOST` / `REDIS_PASSWORD` | `127.0.0.1` / 空 | 登录与防重提交全废 | `application.yml:76,82` |
| `RUOYI_PROFILE` | `${user.dir}/uploadPath` | 附件落到启动目录 | `application.yml:11` |
| `log.path` | `./logs` | 日志落启动目录 | `logback.xml:3` |
| Redis 端口 | **硬编码 6379，无变量** | 换端口只能改配置或传 `--spring.data.redis.port` | `application.yml:78` |
| 服务端口 | **硬编码 6060，无变量** | 同上 | `application.yml:20` |

### 5.4 端口编队

| 端口 | 用途 | 出处 |
|---|---|---|
| 6060 | 后端 HTTP（生产 nginx 反代到它） | `application.yml:20` |
| 6080 | 管理端（devServer 与 nginx 同端口） | `ruoyi-ui/vue.config.js:15`、`nginx-admin-6080.conf:8` |
| 6090 | 学生端 devServer（生产不上线） | `Student-UI/vue.config.js:17`、`nginx-student-6090.conf:1-4` |
| 3306 / 6379 | 默认 MySQL / Redis（本机均无） | `application-druid.yml:9`、`application.yml:78` |
| **63406** | 本机 QA MySQL（活着） | `qa-runtime/ui-20261028/qa.yml:12` |
| **63960 / 63979 / 63980** | 本机 QA 后端 / Redis / CORS 白名单（活着） | `qa.yml:3,20,7` |
| 63306 / 63860 | 另一套已停的 QA | `qa-runtime/optimization-20261012-135435/qa.yml` |

### 5.5 部署形态（`deploy/` 是生成物，不要手改）

| 事实 | 证据 |
|---|---|
| `deploy/` 一级 40 项、6441 文件，三类混合：构建产物（`admin-ui/`、`ruoyi-admin.jar`）、20+ 个发布快照（`release-*`/`candidate-*`/`backup_*`）、元数据（`BASELINE.json` 等） | `ls -1 deploy`、`find deploy -type f \| wc -l` |
| ⚠️ **`deploy/ruoyi-admin.jar` 把生产配置烤进了 jar**：其内嵌 `application*.yml` 含生产 IP 且**没有** `TOKEN_SECRET`/`DB_URL` 占位符（实测 `prodIP=1`，两处占位符均为 `False`） | 我用 python `zipfile` 读 `BOOT-INF/classes/*.yml` 核对（**未回显任何口令/密钥**） |
| ✅ 对照：`RuoYi-Vue-master/ruoyi-admin/target/ruoyi-admin.jar` 干净（`prodIP=0`，含 `TOKEN_SECRET`/`DB_URL`/`DB_PASSWORD` 占位符） | 同上 |
| **本地联调只能用 `target/ruoyi-admin.jar`**，绝不能用 `deploy/ruoyi-admin.jar` | 上两行 |
| `nginx-admin-6080.conf`：listen 6080，`location /prod-api/` → `proxy_pass http://[历史服务器地址已隐藏]:6060/`，靠**双尾斜杠隐式剥前缀**（无 `rewrite` 指令） | `:8,9,18,24` |
| `nginx-tanhuan.conf` 与上者同构，差异仅文件头注释、去掉 log 两行、末尾注明「v9 暂不上线学生端，不监听 6090」 | `diff` 输出 |
| `nginx-student-6090.conf` **全文只有 4 行注释，没有 server 块** | `:1-4` |
| 三份 nginx **都没有** HTTPS / gzip / `client_max_body_size`；而 `deploy/admin-ui/*.gz` 存在却无 `gzip_static on` → 产物与配置不匹配 | 三文件 grep 零命中 |
| 启动脚本里唯一干净的是 `deploy/release-complete-20261020-212153/start-example.sh`（`dirname $0` 不写死路径、无 IP/口令） | `:3,5,6,8,9` |
| ⚠️ `qa-runtime/ui-20261028/restart-backend-3.ps1` 写死绝对路径 + **PID** + JDK 绝对路径 + **明文口令** | `:2,3,8,13,17,30` |

---

## 6. 领域模型与数据

### 6.1 核心实体（10 个，其余是配套设施）

| 概念 | Java 类 | 表 | 一句话 |
|---|---|---|---|
| 学生 | `TalkStudent.java:16` | `talk_student`（`schema.sql:625`） | 学号唯一；**班级挂在 `dept_id`**，不是独立字段 |
| 教师 | `TalkTeacher.java:12` | `talk_teacher`（`:726`） | 工号唯一；`user_id` 可空指向 `sys_user` |
| 谈话会话 | `TalkSession.java:17` | `talk_session`（`:595`） | 一次谈话的头；`college_dept_id` 是**学院历史快照** |
| 谈话参与人 | `TalkSessionParticipant.java:4` | `talk_session_participant`（**不在 schema.sql**，见 `sql/talk_session_participant_20261105.sql:8-17`） | 系统教师 or 自定义姓名+身份 |
| 学生记录 | `TalkStudentRecord.java:16` | `talk_student_record`（`:687`） | 一名学生一条；反馈/跟进各自独立 |
| 附件 | `TalkAttachment.java:5` | `talk_attachment`（`:567`） | 挂 `session_id`，无 FK |
| 标签 | `TalkTag.java:7` + `TalkSessionTag.java:3` | `talk_tag`（`:707`）+ `talk_session_tag`（`:617`） | `scope_type` = system / college |
| 模板 | `TalkTemplate.java:7` | `talk_template`（`:758`） | `template_type` = system / personal |
| 预约 | `TalkAppointment.java:13` | `talk_appointment`（`:544`） | 确认后**新建会话并回填 `session_id`** |
| 班级 | 无 POJO | `sys_dept`（`dept_type` ∈ school/college/grade/class） | 学院靠上溯找，不是字段 |

配套设施：`talk_alert`(`:521`)、`talk_student_account`(`:661`)、`talk_student_manager`(`:675`)、`talk_class_manager`(`:583`)、`talk_student_photo`(`:775`)、`talk_teacher_class`(`:749` 历史遗留)。

### 6.2 关系：物理外键只有 7 个，其余全靠代码

`grep -n CONSTRAINT database/schema.sql` 全集 12 条，其中 5 条是 Quartz 自带（78/99/173/194/218），**业务侧只有 7 条**：589、590（`talk_class_manager`）、669、670（`talk_student_account`）、681、682（`talk_student_manager`）、782（`talk_student_photo`）。

| 关系 | 基数 | 外键方式 | 证据 |
|---|---|---|---|
| 学生 → 班级 | N:1 | **逻辑** | `schema.sql:625` 区间无 CONSTRAINT |
| 班级 → 学院 | 树 | 逻辑（`parent_id` 上溯，≤32 层） | `TalkSessionServiceImpl.java:437` |
| 学生 ↔ 教师（管理） | N:M | **物理**双 CASCADE | `:681,682` |
| 班级 ↔ 教师 | N:M | **物理**双 CASCADE | `:589,590` |
| 教师 → 用户 | 1:1 可空 | 逻辑 | `:726` 区间无 CONSTRAINT |
| 学生 → 账号 | 1:1 | **物理**：user_id CASCADE / student_id SET NULL | `:669,670` |
| 会话 ↔ 学生记录 | 1:N | 逻辑 | `:687` |
| 会话 ↔ 附件 | 1:N | 逻辑 | `:567` |
| 会话 ↔ 标签 | N:M | 逻辑，**按字符串连 `talk_tag.tag_key`** | `:617`、`:707` |
| 会话 ↔ 参与人 | N:M | UNIQUE 防重，无 FK | `talk_session_participant_20261105.sql:15` |
| 预约 → 会话 | 1:1 弱 | 逻辑，确认时回填 | `TalkAppointmentServiceImpl.java:137-160` |
| 照片 → 学生 | 1:1 | **物理** CASCADE | `:782` |

### 6.3 状态机（两套，风格完全不同）

**(a) `talk_student_record.followup_status` —— 只校验值域，无转移约束**

- 取值 `{pending, in_progress, completed, none}`（待跟进/跟进中/已完成/无需跟进）—— `TalkConstants.java:20-29`
- `validateFollowupStatus` **只查是否在集合内**，不查当前态 → **4 值任意互转，无终态** —— `TalkConstants.java:33-37`
- 调用点：`TalkStudentRecordServiceImpl.java:94`、`:107`、`TalkSessionServiceImpl.java:332`
- 默认 `pending`：DDL DEFAULT + `TalkConstants.java:98`
- ⚠️ **没有中文兼容键**（对比 `enrollment_status` 在 `:39-55` 有 0/1/2+中文双写）→ 历史库若存了中文跟进值，**更新会被拒**，但显示正常

**(b) `talk_appointment.status` —— 严格单入口，但取值硬编码**

| 转移 | 守卫 | 证据 |
|---|---|---|
| （新建）→ pending | — | `TalkAppointmentServiceImpl.java:92` |
| pending → confirmed | 当前必须 pending；同学院 + 有学院权限；随后建会话回填 | `:112,117,137` |
| pending → rejected | 当前必须 pending | `:191,194` |
| pending → cancelled | 当前必须 pending | `:207,210` |
| confirmed → completed | 当前必须 confirmed | `:222,225` |

无常量表（`grep APPOINTMENT TalkConstants` 命中 0），字符串散落在 service。

### 6.4 持久化与迁移

| 事实 | 证据 |
|---|---|
| 库 `xuexiaotanhua`，utf8mb4，**46 表**（31 若依 + 15 talk） | `application-druid.yml:9`；`grep -c 'CREATE TABLE' database/schema.sql` |
| `database/schema.sql` = 全新空库，无 DROP/USE/CREATE DATABASE | `schema.sql:1-2` |
| `database/seed.sql` = 参考角色/菜单/字典（纯 `INSERT IGNORE`，幂等）；`bootstrap-admin.sql` = 首个 admin | `seed.sql:2-4` |
| `RuoYi-Vue-master/sql/` = 增量升级 19 个文件（2026-03-31 ~ 2026-11-05） | `ls sql/` |
| **最新一版迁移 = `sql/talk_session_participant_20261105.sql`** | 它同时引入 participant 表 + revision 列 + `talk_person` 扩到 500；且 `git status` 显示 `?? RuoYi-Vue-master/sql/talk_session_participant_20261105.sql` —— **从未提交入库**，只靠 README 文字传递 |
| 目标态是 **47 表** | 本机 63406 的库实测 47 表且 participant 存在 |

### 6.5 结构漂移：照 `database/schema.sql` 建库会立刻坏

| # | 漂移 | 代码侧证据 | 后果 |
|---|---|---|---|
| **D1** | `talk_session_participant` 表**不存在** | `TalkSessionParticipantMapper.xml:7,10,13,15` | 新建/查询会话 → `Table doesn't exist` |
| **D2** | `talk_session.revision` 列**不存在** | `TalkSessionMapper.xml:9,24,28,115` | 会话列表/详情 → `Unknown column 'ts.revision'` |
| **D3** | `talk_person` 是 `varchar(50)`，代码允许拼到 **500 字** | `schema.sql:595` vs `TalkSessionServiceImpl.java:294`（`> 500` 才抛） | 多人带身份即 `Data too long` |
| **D4** | `original_student_feedback` 注释是乱码 `COMMENT '????????????????'` | `schema.sql:698` | 不影响运行，DDL 不可读 |
| **D5** | 文件头自称 "all 45 tables"，实为 46；`verification.json` 也是 45 表快照 | `schema.sql:1`、`database/verification.json` | 误以为导完了 |
| **D6** | 班级绑定两套并存：`talk_class_manager`（双物理 FK，**无 POJO**）与 `talk_teacher_class`（裸 `class_name`，无主键无 FK，**有 POJO**） | `:583-592` vs `:749-756`；`find -name TalkClassManager*.java` 空 | 改班级归属时只改一套 |

### 6.6 缓存与异步

| 结论 | 证据 |
|---|---|
| Redis 只有 7 个 key 前缀：`login_tokens:` `captcha_codes:` `sys_config:` `sys_dict:` `repeat_submit:` `rate_limit:` `pwd_err_cnt:` | `CacheConstants.java:13,18,23,28,33,38,43` |
| talk 模块**唯一** Redis 用法 = 踢教师登录态，**无业务缓存** | `TalkTeacherServiceImpl.java:572,580,582` |
| **无** `@Scheduled` / `@Async` / MQ | 全量 grep 命中 0 |
| 唯一定时任务靠 Quartz + `sys_job`：`talkBackup`，cron `0 0 2 * * ?`，启用 | 部署 dump 的 `sys_job` 行 |
| ⚠️ 该任务 `invoke_target='talkBackup'`（应为 `ryTask.talkBackup`）→ 被当 bean 名解析 → `NoSuchBeanDefinitionException`，历史日志 100+ 条全失败 | 部署 dump 的 `sys_job`/`sys_job_log`（**历史快照**，线上现状见 §10） |
| 备份路径不写死但依赖 JVM 属性 `talk.backup.dir`，默认 `${user.home}/talk_backup`，外部 fork `mysqldump` | `RyTask.java:42-43,49-54,56-62` |
| 新库不含该 job（`seed.sql` 里 `talkBackup` 命中 0） | `grep -c` = 0 |

### 6.7 并发控制（常见误读，此处更正）

`talk_session.revision` **不是**死字段，但也不是标准乐观锁：

1. 先取行锁 —— `TalkSessionServiceImpl.java:103` → `select session_id ... for update`（`TalkSessionMapper.xml:185`）
2. 锁内读当前行，比对前端回传的 revision —— `TalkSessionServiceImpl.java:108`
3. 不一致抛「该谈话已被其他人修改，请刷新后重新编辑」 —— `:109`
4. 更新时 `revision = revision + 1` —— `TalkSessionMapper.xml:115`

即**悲观锁 + Java 侧版本比对**，正确但每次写多一条 `FOR UPDATE`。注意 `:107` 的前置条件是 `storedSpeakers 非空` —— **没有参与人的旧会话不受版本保护**。

---

## 7. 接口与外部依赖

### 7.1 谈话域 95 个端点（共 11 个控制器）

其余 25 个若依内置控制器（system/monitor/tool/common）是框架自带、未改动，不复述。

| 控制器 | 前缀 (file:line) | 端点数 | 权限串特征 |
|---|---|---|---|
| `TalkSessionController` | `/ruoyi-system/talksession` `:49` | 16 | `talk:session:add/list/export/query/edit/remove` |
| `TalkStudentController` | `/ruoyi-system/talk` `:50` | 14 | `talk:student:*` + `talk:teacher:list` |
| `TalkTeacherController` | `/talk/teacher` `:48` | 12 | `talk:teacher:*` |
| `TalkStudentRecordController` | `/ruoyi-system/talkrecord` `:34` | 9 | `talk:record:*`；**`:141` 无注解**（见 §7.5） |
| `TalkAppointmentController` | `/talk/appointment` `:31` | 8 | `talk:appointment:*`；**4 个串在 SQL 里不存在** |
| `TalkAlertController` | `/talk/alert` `:17` | 6 | `talk:alert:*`；`remove` 在 SQL 里不存在 |
| `TalkTagController` | `/ruoyi-system/talktag` `:19` | 6 | `talk:tag:*` |
| `TalkTemplateController` | `/ruoyi-system/talktemplate` `:24` | 5 | `talk:template:*` |
| `TalkAttachmentController` | `/ruoyi-system/talkattachment` `:24` | 5 | 复用 `talk:session:*` |
| `TalkStatisticsController` | `/ruoyi-system/talk/statistics` `:33` | 5 | `talk:dashboard:view` 等 |
| `StudentPhotoController` | `/ruoyi-system/student-photo` `:19` | 4 | `talk:student:import/list` |

**[确认] 前缀两套并存**：8 个用 `/ruoyi-system/*`，3 个用 `/talk/*`。这会影响网关/安全规则/XSS 覆盖（`application.yml:153` 的 `urlPatterns` 两类都不覆盖）。

### 7.2 鉴权链路（11 跳）

| 跳 | 事实 | 证据 |
|---|---|---|
| 1 | 前端带 `Authorization` 头；token 存 cookie `Admin-Token` | `ruoyi-ui/src/utils/request.js:18,36`；`utils/auth.js:3` |
| 2 | 后端取头、剥离 `Bearer ` | `TokenService.java:218-225`；`Constants.java:106` |
| 3 | 头名可配，实值 `Authorization` | `TokenService.java:37-38`；`application.yml:99` |
| 4 | HS512 验签用 `token.secret` | `TokenService.java:41-42,182,195` |
| 5 | **token 只是指针**，`LoginUser` 实体存 Redis（TTL = expireTime 分钟） | `TokenService.java:74,154` |
| 6 | 每请求**重查库**刷新权限，不信任 token 内快照 | `JwtAuthenticationTokenFilter.java:55-62` |
| 7 | 无 token 时静默放行，交 Spring Security 拦 | `JwtAuthenticationTokenFilter.java:70` |
| 8 | 匿名仅白名单，其余 `authenticated` | `SecurityConfig.java:113-120` |
| 9 | `@ss` = `PermissionService`，`hasPermi` 做集合包含 | `PermissionService.java:27-39,155-158` |
| 10 | `admin`/`school_admin` 直接得 `*:*:*`，否则按角色合并菜单权限 | `SysPermissionService.java:60-89`；`Constants.java:76` |
| 11 | 最终落到数据库列 `sys_menu.perms` | `SysMenuMapper.xml:104-112` |

**前后端是同一套权限串**：前端 `hasPermi.js:11-12` 读 `store.getters.permissions`，来源 `/getInfo`（`SysLoginController.java:82,108`），与后端 `getMenuPermission(user)` 同源。改 `sys_menu.perms` 一处两边同时生效；但**前端隐藏按钮 ≠ 后端安全**。

### 7.3 外部依赖：只有三样能让你起不来

| 依赖 | 代码里在哪调用 | 挂掉会怎样 |
|---|---|---|
| **MySQL** | `application-druid.yml:9-11`；`mapper/**` | **进程起不来**（已实测 CommunicationsException） |
| **Redis** | `TokenService.java:74,154`、`SysLoginService.java:116`、`SysPasswordService.java:50,65,81`、`SysConfigServiceImpl.java:64`、`SameUrlDataInterceptor.java:68` | 应用能起，但**登录/鉴权全废**——token 无处落盘，每请求 401。**鉴权强依赖 Redis，不是纯缓存** |
| **`TOKEN_SECRET`** | `application.yml:101` → `TokenService.java:41-42` | **启动即失败** |
| 本地文件系统 | profile → `{profile}/upload`；静态映射 `/profile` → `file:{profile}/` (`ResourcesConfig.java:37-38`) | 上传/下载 500；`/profile` 404 |
| POI 4.1.2 | `ExcelUtil.java:566`、`TalkDocxService.java:183,403,460` | 仅导入导出不可用；导出不落服务器文件 |
| jjwt 0.9.1 | `TokenService.java:178-195` | 库；secret 缺失在注入期即失败 |
| kaptcha 2.3.3 | `CaptchaController.java` + `CaptchaConfig.java` | 验证码图裂，登录卡住 |
| yauaa / oshi / springdoc | UA 解析 / 服务器监控 / swagger **已关闭** | 无影响 |

**没有第三方 SaaS / MQ / 对象存储 / 支付 / 模型 API** [确认]。全库 grep `aliyun|minio|kafka|rabbitmq|wechat|alipay|stripe|openai|dashscope|qiniu|sms` 仅 4 处命中且均非集成（`pom.xml` 的 Maven 镜像 URL + UA 正则）。无 HTTP 出站客户端。

### 7.4 环境变量全清单

见 §5.3。补充：**业务代码里 `System.getenv`/`System.getProperty` 共 0 处**，配置全走 Spring `@Value`/`${}`；前端只有 `VUE_APP_BASE_API`、`VUE_APP_PROXY_TARGET`、`VUE_APP_TITLE`、`port`。

### 7.5 对外暴露面（免登录可达）

| 暴露点 | 判断 | 证据 |
|---|---|---|
| `/login`、`/register`、`/captchaImage` permitAll | 设计如此 | `SecurityConfig.java:115` |
| 静态资源 `/*.html`、`/**.css`、`/**.js` permitAll | 设计如此 | `:120` |
| **`/profile/**` GET permitAll** | ⚠️ **越权风险**：附件与照片匿名可读，仅靠 UUID 文件名保护 → 知道 URL 即可下他人谈话附件 | `:120` + `ResourcesConfig.java:37-38` |
| `@Anonymous` | **全库 0 命中** → `PermitAllUrlProperties` 收集为空 | grep 输出 |
| CORS | 白名单默认仅 `127.0.0.1:6080`、`localhost:6080`，**不含 6090** | `ResourcesConfig.java:30` |
| XSS 过滤 | `/system/*,/monitor/*,/tool/*`，**`/talk/*` 与 `/ruoyi-system/talk*` 不在内** | `application.yml:153` |
| `PUT /ruoyi-system/talkrecord/submitFeedback` | 唯一无 `@PreAuthorize` 的谈话端点；仍需登录，用 `getUsername()` 与 `studentCode` 手工比对（`:144-148`）→ 设计如此的行级校验，但绕过 `talk:record:edit` | `TalkStudentRecordController.java:141` |

---

## 8. 约定与标准答案（照这些抄，不要照规则猜）

标准答案统一取**模板库竖切片**（`TalkTemplate`）—— 它不掺会话业务，是 7 层里最干净的一条。

| 维度 | 标准答案 | 位置 |
|---|---|---|
| **命名·后端** | Controller 动词固定 `list/getInfo/add/edit/remove`；Service 固定 `selectXxxList/selectXxxById/insertXxx/updateXxx/deleteXxxByIds`；接口 `I` 前缀、实现 `Impl` 后缀 | `TalkTemplateController.java:32,49,57,65,73`；`TalkTemplateServiceImpl.java:27,34,42,52,73` |
| **命名·前端** | 目录=模块 camelCase，入口固定 `index.vue`、详情 `detail.vue`；api 函数 `list/get/add/update/del`+实体 | `views/talk/talkTemplate/index.vue`；`api/talk/talkTemplate.js:3,7,11,15,19` |
| **命名·数据库** | 表 `talk_`+单数；列 snake_case；每表固定 `create_by/create_time/update_by/update_time/del_flag`；Java camelCase 由 resultMap 显式映射 | `schema.sql:758-771`；`TalkTemplateMapper.xml:8-20` |
| **分层竖切片** | Controller(`@PreAuthorize`→`startPage`→service→`getDataTable`) → Service(`applyCollegeScope`→mapper) → Mapper 接口 → XML(`<where><if>`+`#{}`) → 表 | `TalkTemplateController.java:30-37`；`TalkTemplateServiceImpl.java:27-32`；`TalkTemplateMapper.xml:24-30` |
| **错误处理·业务拒绝** | `throw new ServiceException("中文原因")` → 全局处理器把 `getMessage()` **原样**回前端 | `TalkTemplateServiceImpl.java:114,134,160`；`GlobalExceptionHandler.java:68-75` |
| **错误处理·系统异常** | 只回固定文案「系统内部错误，请联系管理员」，堆栈仅进日志 —— **这就是两者的分界线** | `GlobalExceptionHandler.java:113-134` |
| **日志** | 只给写接口挂 `@Log(title=中文模块名, businessType=INSERT/UPDATE/DELETE)`，查询不挂；INFO 落 `sys-info`、ERROR 落 `sys-error` | `TalkTemplateController.java:55,63,71`（`:30/:39/:47` 无 @Log）；`logback.xml:29,51` |
| **测试** | `new` Controller + Mockito mock Service + `ReflectionTestUtils.setField` 注入私有字段 + `verify` 参数；**不启 Spring、不连库**。全仓 `@SpringBootTest` = **0 处** | `ruoyi-system/src/test/.../TalkPreviewDetailsTest.java:14-30` |

**前端页面约定**：根节点 `<div class="app-container">`；查询区 `class="talk-filter-form"`（全局样式 `assets/styles/talk-filters.scss`，`main.js:10` 引入）；列表统一用全局注册的 `RightToolbar` + `Pagination`（`main.js:25,27`）；中文标签用 `$talkLabel`/`$talkTags`（`main.js:51-52` ← `utils/talkLabels.js`）；弹窗 `$modal`（`plugins/index.js:9-25`）；下载 `this.download`（`main.js:49`）；可复用组件 `components/TalkRecordPreview/index.vue`（58 行，`talkInitiate:253`、`unifiedQuery:131` 在用）。

### 8.1 历史热度

41 条提交（2026-05-27 ~ 2026-10-28）：`feat` 16、`fix` 14、`chore` 6、`style` 2、`refactor` 1、`merge` 1、`docs` 1。

| 排名 | 文件 | 次数 | 为什么改这么多次 |
|---|---|---|---|
| 1 | `ruoyi-ui/src/views/talk/talkStudent/index.vue` | 19 | 学生 CRUD + 导入预览/覆盖 + 照片导入 + 详情 + 筛选全挤在一个页面 **[推测]** |
| 2 | `TalkStudentServiceImpl.java` | 19 | 保存/导入/组织创建/未谈查询/照片全在一个 impl **[推测]** |
| 3 | `TalkStudentMapper.xml` | 17 | 列表/导出/未谈/统计复用同批语句，学院隔离条件要十几处逐个补 **[推测]** |
| 4–10 | `TalkStudentRecordMapper.xml` 16、`TalkSessionController.java` 15、`unifiedQuery/index.vue` 14、`TalkStudentMapper.java` 12、`talkSession/index.vue` 11、`TalkStudentRecord.java` 11、`TalkStudentController.java` 11 | | |

### 8.2 技术债（只记事实，不含升级建议）

| 事实 | 证据 |
|---|---|
| 源码 `TODO` 共 **2 处且同一文件**：`ruoyi-ui/src/utils/generator/js.js:85,202`，是若依生成器模板，非本项目欠债 | 只扫源码树（排除 `deploy/` 的 minified chunk） |
| `FIXME` / `HACK`：**0 处**；Java `@Deprecated`：**全仓 0 处** | grep 输出 |
| 未见被注释掉的大段业务代码 | 连续 ≥10 行注释块扫描，仅命中若依自带路由注释 |
| 版本钉死：spring-boot **4.0.3**(:21)、mybatis-spring-boot 4.0.1、druid 1.2.28、poi **4.1.2**(:29)、jjwt **0.9.1**(:31)、velocity 2.3、jaxb-api 2.3.1、springdoc **3.0.2**(:33) | `pom.xml:19-33` |
| 跨代痕迹：jjwt 0.9.1 / poi 4.1.2 / velocity 2.3 / jaxb-api 2.3.1 都是 javax 时代产物，而 Boot 4.0.3 全栈 jakarta | **[推测]** 过时；**[未知]** 匹配性 |

---

## 9. 五个坑

| # | 坑 | 现象 → 证据 → 后果 |
|---|---|---|
| **1** | **漏挂 `applyCollegeScope` 就是静默越权** | XML 靠 `<if test="params.collegeDeptId != null">` 生效（`TalkSessionMapper.xml:48`、`TalkStudentMapper.xml:95`）。全模块**只有 8 处**调用，分布在 5 个 impl + 1 个 docx 服务：`TalkSessionServiceImpl:83`、`TalkStudentRecordServiceImpl:48,62`、`TalkStudentServiceImpl:891`、`TalkTagServiceImpl:24,40`、`TalkTemplateServiceImpl:29`、`TalkDocxService:383`。而 `TalkAlertServiceImpl`、`StudentPhotoService` 对 `TalkPermissionUtils` 的引用是 **0**。**后果**：院管理员/老师一条查询就拉到全校数据，**不报错、不记日志** |
| **2** | `TOKEN_SECRET` 无默认值 | `application.yml:101` `secret: ${TOKEN_SECRET}` 无 `:默认值`。**后果**：不设环境变量启动即失败，报错落在 JWT 装配期，极易被误判为「Spring Boot 4 兼容问题」而查错方向 |
| **3** | `Student-UI/vue.config.js` 开发代理写死生产 IP | 两处 `target:'http://[历史服务器地址已隐藏]:6060'`（`:21,28`）。**影响面核实**：只影响 `npm run dev`(6090)，**不影响 `build:prod`**（生产走 `.env.production` 的 `/prod-api` + nginx）；且 `nginx-tanhuan.conf` 末尾明写「v9 暂不上线学生端，不监听 6090」。**后果**：本地改学生端后请求打生产后端，**登录态与写入全落生产库** |
| **4** | 控制器路由前缀有两套 | 8 个 `/ruoyi-system/*` vs 3 个 `/talk/*`（见 §7.1）。前端必须逐字拼，如 `api/talk/talkTemplate.js:4` = `/ruoyi-system/talktemplate/list`。**后果**：按若依习惯写 `/talk/xxx`、前端抄 `/ruoyi-system/xxx`，得到 **404 而不是 403**，排查方向跑偏到权限 |
| **5** | **学生端现在完全不可用（双重阻断）** | ① `StudentImportRelationsService.java:81` 建学生账号时 `user.setStatus("1")`（停用）→ 登录被 `UserDetailsServiceImpl.java:51-55` 抛 `user.blocked` 拦下；② 即使手工启用，`talk_student` 角色只授了菜单 2000，而 2000 是**目录、`perms` 为空**（`sql/talk_menu.sql:5`），学生端每个数据接口都要 `talk:record:list`/`talk:appointment:*`/`talk:teacher:list` → 必然 403。**代码里没有解开这两关的开关** |

> 附带第 6 条候选（不算入五个）：`deploy/` 里堆了 8+ 份前端构建产物（minified `chunk-*.js`），会让全仓 grep 假阳性、也会有人误改后被下次构建覆盖。

---

## 10. 未知清单（需要人回答）

| # | 问题 | 答案会改变什么 |
|---|---|---|
| 1 | 生产库 `talk_student_record.followup_status` 现在有没有中文/旧值？ | 决定 `validateFollowupStatus` 会不会挡住老数据更新（它没有中文兼容键） |
| 2 | 线上 `sys_job` id=100 的 `invoke_target` 现在是否已改成 `ryTask.talkBackup`？ | 决定备份到底在跑还是每晚必然失败（我只看到历史 dump 里是坏的） |
| 3 | 生产库 `talk_person` 现有最长值多少字符？ | 决定 D3 从 50 扩到 500 前会不会截断丢数据 |
| 4 | 那 7 个缺失权限串（`talk:appointment:confirm/reject/cancel/add/edit/remove`、`talk:alert:remove`）是要在生产库手补 `sys_menu`，还是这些操作本来就只给管理员？ | 决定非管理员角色点「确认预约/删提醒」是该 403 还是该能点 |
| 5 | `Student-UI` 还要不要上生产？（`nginx-tanhuan.conf` 说暂不上，`vue.config.js` 写死生产 IP 又像要上） | 决定是修代理还是直接归档学生端 |
| 6 | `talkSession/index.vue` 与 `talkStudentRecord/index.vue` 是无入口的死代码，可以删，还是留作历史备份？ | 决定 2 个页面（合计约 600 行）是清理还是维护 |
| 7 | 生产环境的 `cors.allowed-origins` 是否已加白 6090？仓库里没有 deploy 层的覆盖值 | 决定学生端（若上线）会不会被 CORS 拦死 |
| 8 | `/profile/**` 匿名可读是否要收紧成鉴权后下载？ | 产品决策：当前知道 UUID 文件名即可匿名下载他人谈话附件 |
| 9 | `deploy/` 那 8+ 份构建产物里，哪一份是当前生产 6080 的真实基线？（目录无版本标记） | 决定「线上到底跑的是哪个包」 |
| 10 | 本机 63406 那个 MySQL 实例（PID 7448）的 datadir / 启动脚本在哪？ | 决定我能不能安全复用它做完整验证，而不碰生产 |

---

## 11. 风险与热点文件

**脆弱点**

| 风险 | 说明 | 证据 |
|---|---|---|
| 缺集成测试 | 388 项测试**全部不连库**（`@SpringBootTest` = 0），MyBatis XML 的真实 SQL 只靠 mock 断言，D1–D3 这类漂移测试抓不到 | `grep -rn 'SpringBootTest' --include='*.java' \| wc -l` = 0 |
| 单点：Redis | 鉴权链强依赖，不是纯缓存 → Redis 挂 = 全站登录不可用 | `TokenService.java:74,154` |
| 单点：MySQL | Druid 启动期初始化，连不上直接起不来 | 已实测 |
| 迁移无版本控制 | 最新迁移脚本 `??` 未提交，只靠 README 文字传递 | `git status --porcelain` |
| 无监控 | 没有 actuator/metrics，只有 logback 三个文件 | 全库 grep |
| 迁移无回滚 | `sql/` 下 19 个脚本全是前向 DDL，无 down 脚本 | `ls sql/` |
| 构建产物含生产口令 | `deploy/ruoyi-admin.jar` 内联生产 IP 且无占位符 | §5.5 |

**改这些地方之前先看 §9**

| 文件 | 改动次数 | 依赖它的人 |
|---|---|---|
| `views/talk/talkStudent/index.vue` | 19 | 学生管理整页（菜单 2001） |
| `TalkStudentServiceImpl.java` | 19 | `ITalkStudentService` 被 4 个生产类 + 5 个测试类引用（含 `SysDeptController`——删部门时查学生数） |
| `TalkStudentMapper.xml` | 17 | 学生列表/导出/未谈/统计共用 |
| `TalkStudentRecordMapper.xml` | 16 | 记录列表/统一查询/导出 |
| `api/talk/talkStudent.js` | — | 被 alertsV2、talkInitiate、talkManagement、talkSession、talkStudent/detail、teacher 六处共用 |
| `api/talk/talkSession.js` | — | 被 talkManagement、talkSession、talkStudent/detail、advancedQuery、myRecords、TalkRecordPreview 六处共用（导出/附件都走它） |

---

## 附录：本轮临时文件

`.ai-scratch/` 下有 5 份调查员笔记（`A-domain-data` 未写文件；`B-interfaces.md`、`C-conventions.md`、`D-frontend.md`、`E-deploy.md`、`p5-inventory.sh`）与若干命令脚本，**均为过程留档，可随时删除**。除此之外**未修改任何源码、配置或数据库**。
