# 当前交接入口（2026-11-04）

**2026-11-13 私有部署候选包（未部署）**：`deploy/candidate-20261113-export-flat/` 已生成，包含当前源码构建的 `ruoyi-admin.jar`、配套 `admin-ui`、README、verification、manifest 和 `candidate-20261113-export-flat.zip`。JAR 承接当前 `deploy/ruoyi-admin.jar` 的内置服务器配置，不要求新增外部环境变量；后端 474 项测试、前端构建、包内 JAR 结构/嵌套 JAR/gzip/JAR 加载器检查通过。根基版 `deploy/ruoyi-admin.jar` 与 `deploy/admin-ui/` 未提升，未部署，生产版本未核验。归档 SHA-256 `c81655bbc2d3e377e9522e01194d048923968784e303b49a575abc84c3b24637`。

**2026-11-13 谈话文书导出改造（当前源码，未部署）**：单条集体谈话导出保持“顶层一个 ZIP、内部分学生多个 Word”，但内部条目改为学生主体命名（`姓名_谈话人_yyyyMMdd_类型_HHmm.docx`）、附件统一放 `附件/` 目录并采用导出命名；批量导出改为扁平 ZIP，不再嵌套集体 ZIP，同一会话附件只出现一次；单条个别、行内学生、统一查询单条导出补“1 个 docx + 该场附件逐个下载”；所有导出/附件下载响应带 `download-filename` 头，前端以其为唯一文件名来源；`GET /exportDocx/{sessionId}` 恢复个别 docx、集体 ZIP 语义。后端 `ruoyi-system` 398 项、全模块 Maven 测试 474 项通过，前端 `npm run build:prod` 通过；隔离浏览器以 qa_admin/qa_teacher 验证单条集体、批量、个别+附件、统一查询行/批量、空会话错误，证据与浏览器下载限制见 `qa-runtime/export-qa-20261113.md`。本工作区未部署，生产版本未核验。

**2026-11-09 新私有部署候选**：`deploy/candidate-20261109-class-model/candidate-20261109-class-model.zip` 是后端和管理端配套包，包含按班级管理及最新教师删除／权限修复；包含敏感服务器配置，仅供私下部署。后端 437 项、当前前端自动化 86 项及包内 JAR 的隔离接口／清理 319 项通过；另有历史前端脚本扫描失败及未覆盖项，详见 `docs/系统核查进度清单.md`。本工作区未部署，生产版本未核验。按照用户要求清理了 7 天前部署产物；数据库备份和日志保留，旧的部署路径记录属于历史说明，部分文件现已不存在。

**2026-11-09 教师删除保护**：用户确认实际关联班级、学生或预约时阻止删除，并在前端说明关联；仅所属学院不算班级关联。当前源码已实现，隔离接口及清理 295 项、后端全量 435 项、相关前端自动化 29 项通过，详见 `docs/系统核查进度清单.md`。该修复不包含在已交付的 11 月 9 日包中；未由本工作区部署，生产版本未核验。隐藏预约跨入口并发尚未验证。

**2026-11-09 最新包之后的源码修复**：院管理员或老师若仍关联已逻辑删除学院，原源码仍按该学院授权；现补充登录用户部门删除标志映射并拒绝该学院范围。教师管理中，两名学院管理员同时降权或停用可能使学院失去有效管理员；现对受保护操作增加学院级事务锁及锁定读。后端全量 434 项通过；最新隔离接口和清理 276 项通过，六种两人并发组合各验证 3 次。远程只读聚合、失败复现、回归证据及范围限制见 `docs/系统核查进度清单.md`。这两项修复均不在已交付 `candidate-20261109-concurrency-fix` 中；本工作区未部署它们，生产运行版本未独立核验。

**2026-11-09 最新本地基版**：`deploy/candidate-20261109-concurrency-fix/` 已提升到本地 `deploy/`，包含教师异常角色防护与历史导入跨预览并发防重；上一根基版完整备份在 `deploy/backup-before-baseline-20261109-111333-audit/`。后端 433 项、前端 85 项通过；实际候选 JAR 使用显式本机隔离配置和独立 Redis 完成 199 项检查（`qa-runtime/role-status-result-qrsa0470a5c8b.json`、`qa-runtime/role-status-fixture-qrsa0470a5c8b.json`）。新包含服务器敏感配置，未由本工作区部署；生产实际版本未核验，数据库未迁移。下方 2026-11-08 的基版和未包含修复说明指当时旧包。更多限制见 `docs/系统核查进度清单.md`。

**2026-11-08 历史导入修复记录**：不同预览并发导入同一学生同一天曾重复创建，现对相关学生行加事务锁并在锁内重新判断重复；隔离 MySQL／Redis 并发和显式允许重复已回归。此修复未包含在 11 月 8 日旧包，已包含在 11 月 9 日本地基版；本工作区未部署，生产版本未独立核验，普通谈话与导入并发尚未覆盖。详见 `docs/系统核查进度清单.md`。

**2026-11-08 部署包之后的源码修复**：教师角色分配现只接受状态正常的目标角色；异常状态导致角色误绑定的问题已由失败单测复现并修复，后端 433 项及模拟数据真实接口回归通过。此变更晚于已交付 `candidate-20261108-audit-baseline`，该包不包含该修复，生产状态未核验；详见 `docs/系统核查进度清单.md`。

**2026-11-08 历史本地部署基版**：`deploy/candidate-20261108-audit-baseline/` 当时提升到本地 `deploy/`，后续已被 11 月 9 日基版取代；更早的根基版备份在 `deploy/backup-before-baseline-20261108-191300-audit/`。当时后端 432 项、前端 85 项通过；包内 JAR 使用隔离配置通过 168 项检查，证据 `qa-runtime/role-status-result-qrsc359790de7.json`，临时数据已清理。打包时源码快照见该候选包 `source-state.json`；产物包含敏感配置。本工作区未将该包部署到生产，生产版本未独立核验；远程数据库没有写操作。

历史章节中的服务器地址已隐藏，示例配置仅供理解当时结构，不能直接执行；生产连接参数以受保护的实际配置为准。

- **2026-11-08 Excel 临时文件修复**：隔离复现流式导出中间文件残留，本地源码已补清理及异常路径处理；后端全量 432 项和隔离浏览器 62 项检查通过，详细边界与证据见 `docs/系统核查进度清单.md`。历史及生产临时目录未检查或清理，修复未部署。

- **2026-11-08 流式 Excel 尺寸修复**：本地源码移除 POI 流式导出的错误 `A1` 声明；定向测试先失败后通过，后端全量 426 项通过，隔离浏览器四角色下载并以只读解析器验证通过。详情、范围和证据见 `docs/系统核查进度清单.md`；Excel/WPS 和生产未验证，修复未部署。

- **2026-11-08 导出回归**：隔离浏览器点击学生导出，四角色对两名模拟学生的工作簿范围核验通过；浏览器 34 项、完整隔离脚本 53 项通过，临时库及服务已清理。证据及首次测试解析器误报说明见 `docs/系统核查进度清单.md`。未核验生产环境。

- **2026-11-07 持续核查入口**：进度、证据与未覆盖项见 `docs/系统核查进度清单.md`。本地源码修复历史导入重复提示、学生导入学院和组织层级、多角色权限及建表按钮显示，修复无效角色及非法数据范围可能影响过滤的问题，校验角色配置写入，并阻止教师写入逻辑删除的学院；当时后端 424 项、前端 85 项通过，后续后端全量结果见上方 2026-11-08 条目。非法角色配置已有隔离接口回归；历史导入超限提示和管理员建表按钮已有隔离浏览器回归，其余页面组合仍待补测。这些修复未部署。基础版部署状态来自用户反馈，未独立核验；v2 候选未部署。

- **源码及文档范围**：`docs/源码与文档核对范围.md` 记录本轮模块清点、静态检查的边界与测试入口。

- **2026-11-05 远程结构核实**：只读查询远程库得到 47 表、451 字段、89 索引，参见 `docs/远程数据库结构索引.md`。公开 `database/schema.sql` 为 46 表基础快照，当前源码另需参与人迁移。下方 45 表叙述为历史记录。

- **2026-11-04 源码核对结论**：`docs/项目页面与接口索引.md` 已由源码重建（35 控制器 / 240 接口 / 谈话业务 94 接口；管理端页面 71、学生端 6）。`database/schema.sql` 已补 `talk_student_photo`，公开初始化结构为 **46 表**。后端测试基线以 `qa-runtime/20261104-acceptance-matrix.md` 的 **382 项**为准。当前四角色与学院边界见 `RuoYi-Vue-master/CONTEXT.md`，下方 2026-10-28 及更早内容按原文保留。

当前领域规则以 `RuoYi-Vue-master/CONTEXT.md` 和 `docs/adr/0003-four-role-college-scope.md` 为准。下方 2026-06-16 内容仅为历史，不再作为角色或部署操作依据。

- **2026-10-28 历史候选版本：`deploy/release-private-20261028-student-photo-preview/`**（含完整 ZIP、`archive.sha256`、`manifest.json`、`verification.json`、`student_photo_20261028.sql`、`README-部署说明.md`）。内容：学生信息管理筛选精简为八项且民族取库内数据、未谈学生起止日期分开选并支持跨月、谈话记录保存前预览与查询预览、记录查询班级筛选与年级倒序、学生照片 ZIP 导入与受限查看。后端 374 项测试通过，JAR/嵌套 JAR/前端 gzip/配置承接/归档哈希已独立复核 PASS。该段原称根目录基版为 10-27 版，仅是当时状态；当前基版见下方 2026-11-06 条目。照片文件存放在 `ruoyi.profile` 同级目录 `<profile>-student-photos`，需纳入备份。证据：`qa-runtime/ui-20261028/final-report-20261028.md`、`qa-runtime/ui-20261028/release-verification-20261028.json`。
- 当前四角色：admin、school_admin、college_admin、talk_teacher；岗位不决定权限。
- 当前发布约定仅包含后端和管理端，学生端及预约、预警等隐藏功能继续停用；实际服务器监听与功能状态尚未独立核验。
- 全角色浏览器阶段已结项：68 passed、1 completed-with-user-exception，详见 `qa-runtime/ui-full-role-20261012/all-role-full-function-report-final-20261020.md`，不是 69 项全部自动化通过。
- 用户指定的后续部署基版：`deploy/ruoyi-admin.jar` + `deploy/admin-ui/`，版本标识及哈希见 `deploy/BASELINE.json`，逐文件校验见 `deploy/baseline-manifest.json`。当前版本为 `candidate-20261106-history-import`（JAR sha256 `918c68bb2615d9a8…2c135461`，归档 sha256 `fd2a479f…22d0dd2a`，后端 397 项测试）。2026-11-06 用户告知已部署该包上线，`BASELINE.json` 的 `productionDeployed` 因此置为 true 并附证据说明；**本工作区没有执行部署，也没有连接生产核验**。替换前的根目录产物备份在 `deploy/backup-before-baseline-20261106-193836/`；同名版本目录保留完整归档，不改日志和其他历史版本。
- 后续功能在当前源码上修改，服务器专用包承接上述基版JAR的内置连接配置；用户明确要求替换JAR和前端、沿用原启动方式即可，不要求新增环境变量或外置配置文件。凭据只在私有部署产物内承接，不输出到消息或写回公开源码。`scripts/create_candidate.py`生成的通用环境变量候选包不能直接作为默认服务器交付；私有打包流程见本地 `qa-runtime/package-student-cn-private.py`。
- 当前基版包含历史谈话批量导入（九列模板下载、逐行预览、疑似重复逐项选择、确认导入、预览缓存与防重复提交）、多人谈话人、标签自动标识、学生照片导入、学生五项中文下拉与预览/执行字典校验。397 项后端测试、前端生产构建、嵌套 JAR CRC 与 gzip 比对通过；页面级验收见 `qa-runtime/current-history-browser.json`。已停用或被占用的字典项保留，不自动覆盖管理员配置。
- 2026-10-21稳定性证据继续保留于 `qa-runtime/stability-20261021/final-report.md`；其中通用候选包及10月20日旧包仅为历史版本，不再作为后续默认交付基版。
- 公开仓库数据库入口：`database/README.md`，基础快照包含 46 表及角色/菜单/字典基础数据，不包含师生资料、谈话、日志或账号哈希；当前源码还需参与人增量迁移，已有环境仅按实际结构选择必要增量脚本。
- 不将历史密码、服务器目录或 Nginx 样例视为当前生产配置。

---

# 交接文档 — 学生谈心谈话管理系统

> 更新时间：2026-06-16

---

## 一、项目概述

基于若依（RuoYi-Vue）框架构建的高校谈心谈话管理系统，面向辅导员、学院书记/副书记的日常谈话管理场景。

| 属性 | 值 |
|------|-----|
| 框架 | RuoYi-Vue (Spring Boot + Vue2 + Element UI) |
| 后端路径 | `RuoYi-Vue-Master/ruoyi-admin/` + `ruoyi-system/src/main/java/com/ruoyi/talk/` |
| 前端路径 | `RuoYi-Vue-Master/ruoyi-ui/src/views/talk/` + `ruoyi-ui/src/api/talk/` |
| 学生端 | `Student-UI/` (独立 Vue2 项目) |
| SQL脚本 | `RuoYi-Vue-Master/sql/` 目录 |
| 构建产物 | `deploy/ruoyi-admin.jar` + `deploy/admin-ui/` |

---

## 二、生产部署状态

### 服务器信息

| 项目 | 值 |
|------|-----|
| 服务器IP | [历史服务器地址已隐藏]（教育网内网，校外无法直接访问） |
| 操作系统 | Linux（宝塔面板管理） |
| JDK | 21（宝塔 Java 项目管理器） |
| Nginx | 1.26.1（宝塔管理） |
| MySQL | [历史服务器地址已隐藏]:3306 |
| Redis | [历史服务器地址已隐藏]:6379（bind 127.0.0.1 [历史服务器地址已隐藏]，protected-mode no） |

### 端口分配（60系）

| 服务 | 端口 | 说明 |
|------|:----:|------|
| 后端 Spring Boot | 6060 | 宝塔 Java 项目管理器运行 JAR |
| 管理端前端 | 6080 | Nginx 静态文件 + 反代 `/prod-api/` → 6060 |
| 学生端前端 | 6090 | 待部署（Nginx 配置已准备好：`nginx-student-6090.conf`） |

### 服务器文件路径

| 资源 | 服务器路径 |
|------|-----------|
| 后端 JAR | `/www/wwwroot/talk/deploy/ruoyi-admin.jar` |
| 管理端前端 | `/www/wwwroot/talk/deploy/admin-ui/` |
| Nginx 管理端配置 | 宝塔 HTML 项目站点 → 设置 → 配置文件 |
| Nginx 学生端配置 | `nginx-student-6090.conf`（待部署到 `/www/server/panel/vhost/nginx/`） |

### Nginx 管理端配置（6080）

```nginx
server {
    listen 6080;
    server_name [历史服务器地址已隐藏];

    location / {
        root /www/wwwroot/talk/deploy/admin-ui;
        index index.html index.htm;
        try_files $uri $uri/ /index.html;
    }

    location /prod-api/ {
        proxy_set_header Host $http_host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header REMOTE-HOST $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_pass http://[历史服务器地址已隐藏]:6060/;
    }

    access_log /www/wwwlogs/tanhuan-admin.log;
    error_log /www/wwwlogs/tanhuan-admin.error.log;
}
```

### 部署流程

1. 本地构建后端：`mvn package -DskipTests`（项目根目录 `RuoYi-Vue-Master/`）
2. 本地构建前端：`npm run build:prod`（`ruoyi-ui/` 目录）
3. 构建产物复制到 `deploy/` 目录
4. 上传 JAR 和 dist 到服务器 `/www/wwwroot/talk/deploy/`
5. 宝塔 Java 项目管理器重启 tanhua 项目
6. 清除浏览器缓存后验证

---

## 三、角色与权限

### 角色定义

| 角色 | roleKey | role_id | 数据范围 | 可见菜单数 |
|------|---------|:-------:|---------|:----------:|
| 管理员 | admin | 3 | 全校全部 | 13 (全部) |
| 书记 | talk_secretary | 4 | 本学院及下属部门 | 11 (无预约/标签) |
| 辅导员 | talk_counselor | 5 | 仅自己管理的班级 | 9 (无统计/大屏/教师/预约/标签) |
| 学生 | talk_student | - | 仅自己的记录 | 2 (预约+记录) |

### 数据权限过滤链路

```
HTTP请求 → Controller
              ↓
         ServiceImpl.selectList()
              ↓
    ┌─────────┴──────────┐
    │ applyCounselorFilter() │ ← 辅导员路径：talk_teacher_class JOIN
    │ applySecretaryFilter() │ ← 书记路径：sys_dept.ancestors 匹配
    │ @DataScope AOP         │ ← 教师管理：deptAlias="d"（第八轮新增）
    └─────────┬──────────┘
              ↓
         Mapper XML (#{} 参数化)
              ↓
         返回过滤后数据
```

---

## 四、修复历史摘要

| 轮次 | 日期 | 核心内容 | 修复数 |
|------|------|---------|:------:|
| 第一轮 | — | SQL注入、级联删除、通知机制、空catch、页面整合 | ~20 |
| 第二轮 | — | DateUtils导入、teacher_notified逻辑、标签DB驱动、批量API | ~15 |
| 第三轮 | — | 软删除失效、SQL注入参数化、NPE、Student-UI表格Bug | ~20 |
| 第四轮 | 2026-06-02 | 文件上传校验、DROP TABLE风险、主键冲突、索引建议 | ~55 |
| 第五轮 | 2026-06-15 | 数据权限泄漏×3、菜单缺失×2、安全加固×2 | 10 |
| 第六轮 | 2026-06-15 | 编译错误×1、安全漏洞×1、跟进菜单隐藏×1 | 3 |
| 第七轮 | 2026-06-15 | 跨模块权限依赖×2、部门树过滤×1 | 3 |
| **第八轮** | **2026-06-16** | **生产部署+导入BUG×4、权限×2、仪表盘重构×1、前端优化×5** | **12** |

### 第八轮修复详情（本轮）

| # | 严重度 | 问题 | 修复方案 | 文件 |
|---|:------:|------|---------|------|
| 1 | CRITICAL | SysDeptMapper.xml insertDept 缺少 useGeneratedKeys | 添加 useGeneratedKeys="true" keyProperty="deptId" | SysDeptMapper.xml |
| 2 | CRITICAL | 教师导入"所属学院不能为空" | 改用精确匹配(deptName+parentId=100) + 二次确认 | TalkTeacherServiceImpl.java |
| 3 | CRITICAL | 学生导入"dept_id doesn't have default value" | 增加主键回填安全检查 + 参数校验 | TalkStudentServiceImpl.java |
| 4 | CRITICAL | 学生导入创建 parent_id=0 的脏部门数据 | findOrCreateDept 增加 null 结果跳过 | TalkStudentServiceImpl.java |
| 5 | HIGH | 系统管理员看不到教师管理数据 | 删除自定义过滤，改用 @DataScope 注解 | TalkTeacherServiceImpl.java, TalkTeacherMapper.xml |
| 6 | HIGH | 统一查询 403 | 新增 talk:record:list 权限(菜单2026) | 数据库SQL |
| 7 | MEDIUM | 仪表盘"各学院谈话排名"竞争性 | 替换为工作提醒+预警概览+最近动态 | TalkStatisticsController, dashboardV2/index.vue |
| 8 | MEDIUM | 标签显示 ["mental_health"] 而非中文 | getTagLabel 增加 JSON 数组解析兼容 | talkManagement, talkSession, unifiedQuery |
| 9 | MEDIUM | 我的谈话记录多余列 | 删除跟进状态+教师已读列，谈话内容列拉长 | myRecords/index.vue |
| 10 | MEDIUM | 统一查询多余列和搜索 | 删除跟进状态列和搜索，添加谈话人列 | unifiedQuery/index.vue |
| 11 | LOW | 标签管理标签标识显示英文 | 改为显示 tagName（中文） | talkTag/index.vue |
| 12 | LOW | Student-UI 端口非60系 | 端口改6090，代理改[历史服务器地址已隐藏]:6060 | Student-UI/vue.config.js, .env.production |

---

## 五、关键代码位置速查

### 后端

| 功能 | 文件 |
|------|------|
| 统计 Controller | `ruoyi-system/.../talk/controller/TalkStatisticsController.java` |
| 预警 Controller | `ruoyi-system/.../talk/controller/TalkAlertController.java` |
| 会话 Controller | `ruoyi-system/.../talk/controller/TalkSessionController.java` |
| 学生 Service | `ruoyi-system/.../talk/service/impl/TalkStudentServiceImpl.java` |
| 教师 Service | `ruoyi-system/.../talk/service/impl/TalkTeacherServiceImpl.java` |
| 部门 Mapper | `ruoyi-system/.../mapper/system/SysDeptMapper.xml` |
| 学生 Mapper | `ruoyi-system/.../mapper/talk/TalkStudentMapper.xml` |
| 记录 Mapper | `ruoyi-system/.../mapper/talk/TalkStudentRecordMapper.xml` |
| 菜单SQL | `sql/talk_menu_fix.sql` |

### 前端

| 功能 | 文件 |
|------|------|
| 仪表盘 | `ruoyi-ui/src/views/talk/dashboardV2/index.vue` |
| 谈话管理 | `ruoyi-ui/src/views/talk/talkManagement/index.vue` |
| 我的记录 | `ruoyi-ui/src/views/talk/myRecords/index.vue` |
| 统一查询 | `ruoyi-ui/src/views/talk/unifiedQuery/index.vue` |
| 标签管理 | `ruoyi-ui/src/views/talk/talkTag/index.vue` |
| 前端路由 | `ruoyi-ui/src/router/index.js` |
| 权限控制 | `ruoyi-ui/src/store/modules/permission.js` |

### 配置文件

| 配置 | 文件 |
|------|------|
| 后端端口/Token | `ruoyi-admin/src/main/resources/application.yml` |
| 数据库连接 | `ruoyi-admin/src/main/resources/application-druid.yml` |
| Redis连接 | `ruoyi-admin/src/main/resources/application.yml` |
| 管理端前端代理 | `ruoyi-ui/vue.config.js` |
| 管理端生产API | `ruoyi-ui/.env.production` |
| 学生端前端代理 | `Student-UI/vue.config.js` |
| 学生端生产API | `Student-UI/.env.production` |
| Nginx 管理端 | `nginx-admin-6080.conf` |
| Nginx 学生端 | `nginx-student-6090.conf` |

---

## 六、已知待办

1. **学生端前端(6090)尚未部署** — 需构建 Student-UI 并在宝塔创建 HTML 项目站点
2. **数据库脏数据** — 历史导入产生的 parent_id=0 部门需手动清理
3. **辅导员 dashboard 显示0学生** — 可能是 talk_teacher_class 与 sys_dept 不匹配
4. **校外无法访问** — [历史服务器地址已隐藏] 是教育网内网IP，需联系学校网络中心申请公网映射或使用校园VPN
5. **deploy/ 目录在 Git 中** — 构建产物不应提交，建议加入 .gitignore

---

## 七、开发注意事项

### 必做规则

- 新增 Mapper insert 语句必须包含 `useGeneratedKeys="true" keyProperty="xxx"`
- 前端标签显示必须兼容 tagValue 可能是 JSON 数组字符串
- 新增查询接口必须在 Service 层调用权限过滤器
- 新增菜单时同步更新 `talk_menu_fix.sql`
- 前端需要部门树时用 `getDeptTree()` 而非 `listDept()`
- SQL 脚本必须使用 `INSERT IGNORE` 保证幂等

### 禁止规则

- 禁止在 Mapper XML 中使用 `${}` 拼接用户输入
- 禁止在统计接口返回未经角色过滤的全量数据
- 禁止使用 @Anonymous 暴露需要认证的接口
- 禁止前端 talk 模块直接调用 `/system/*` 系统级 API

---

## 八、建议技能

下一个 agent 接手时建议 invoke：

- `diagnose` — 调试运行时问题
- `grill-me` — 讨论方案
- `tdd` — 测试驱动开发
