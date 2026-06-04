# CrossSkill

> **版本**: 1.0.1 | 管理多个 AI Agent 技能（Skills）的 Web 界面工具。支持集中存储、软链接管理和跨 Agent 技能共享。

## 📋 目录

- [功能特性](#功能特性)
- [技术架构](#技术架构)
- [安装部署](#安装部署)
- [使用说明](#使用说明)
- [API 文档](#api-文档)
- [目录结构](#目录结构)
- [开发指南](#开发指南)
- [更新日志](#更新日志)

## ✨ 功能特性

### 核心功能

1. **集中存储管理**
   - 所有 Skill 原件存储在 `shared` 目录
   - 通过软链接分发到各个 Agent
   - 统一管理，避免重复存储

2. **多 Agent 支持**
   - 支持 OpenCode、Reasonix、Oh My Pi 等多个 Agent
   - 每个 Agent 独立的技能目录
   - 支持自定义添加新 Agent

3. **软链接管理**
   - 一键链接 Skill 到指定 Agent
   - 一键取消链接
   - 自动检测并移动原件到 shared 目录

4. **智能识别**
   - 自动识别文件夹类型 Skill（含 SKILL.md）
   - 自动识别文件类型 Skill（.md 文件）
   - 从 SKILL.md 或 .md 文件解析 description

5. **Agent 管理**
   - 添加新 Agent（自动创建本地目录和软链接）
   - 编辑 Agent 名称
   - 删除 Agent（保留本地目录）

6. **变更预览**
   - 执行前预览软链接变更
   - 批量应用变更
   - 操作历史记录

### 技术特性

- **单端口部署**：生产模式下前端和后端共享 3001 端口
- **双端口开发**：开发模式下前端 5173，后端 3001
- **实时刷新**：操作后自动刷新数据
- **类型安全**：TypeScript 类型定义
- **响应式设计**：支持桌面和移动端

## 🏗️ 技术架构

### 技术栈

| 层级 | 技术 | 版本 |
|------|------|------|
| 前端 | React + TypeScript | 19.x |
| 构建工具 | Vite | 8.x |
| 后端 | Node.js + Express | 4.x |
| 文件操作 | fs-extra | 11.x |
| 并发运行 | concurrently | 8.x |

### 架构图

```
┌─────────────────────────────────────────────────────────────┐
│                      CrossSkill                          │
├─────────────────────────────────────────────────────────────┤
│  Frontend (React + Vite)                                    │
│  ├── SkillCard 组件                                         │
│  ├── AgentDropdown 组件                                     │
│  ├── AddAgentModal 组件                                     │
│  ├── AgentManager 组件                                      │
│  └── ChangePreview 组件                                     │
├─────────────────────────────────────────────────────────────┤
│  Backend (Express)                                          │
│  ├── /api/skills    - 技能列表                              │
│  ├── /api/agents    - Agent 管理                            │
│  └── /api/apply     - 软链接操作                            │
├─────────────────────────────────────────────────────────────┤
│  Services                                                   │
│  ├── SkillScanner   - 技能扫描和解析                        │
│  ├── AgentManager   - Agent 增删改查                        │
│  └── SymlinkManager - 软链接管理                            │
├─────────────────────────────────────────────────────────────┤
│  File System                                                │
│  ├── E:\skills_house\shared\     - 所有 Skill 原件          │
│  ├── E:\skills_house\opencode\   - OpenCode 技能（软链接）   │
│  ├── E:\skills_house\reasonix\   - Reasonix 技能（软链接）   │
│  └── C:\Users\...\skills\        - 用户目录（软链接到 E 盘） │
└─────────────────────────────────────────────────────────────┘
```

### 数据流

```
用户操作 → 前端 API 调用 → 后端处理 → 文件系统操作 → 返回结果 → 前端刷新
```

## 📦 安装部署

### 前置要求

- Node.js >= 18.x
- npm >= 9.x
- Windows 10/11（软链接需要管理员权限或启用**开发者模式**）

### 安装步骤

只需一条命令即可完成所有依赖安装（后端 + 前端自动安装）：

```bash
git clone <repo-url>
cd crossskill
npm install
```

`npm install` 会自动触发 `postinstall` 脚本安装前端依赖。

### 首次运行配置

第一次启动时会自动运行**配置向导**，扫描本机已安装的 AI Agent 工具并生成配置文件：

```bash
npm start
```

向导会：
1. 自动检测 OpenCode、Reasonix、Oh My Pi、Claude Code 等 Agent
2. 询问 Skills 存储路径（默认 `%USERPROFILE%\skills_house`）
3. 写入配置文件到 `%USERPROFILE%\.config\crossskill\config.json`

也可以手动创建 `config.json`，参考 `server/config.default.json` 模板。

### 启动服务

**生产模式（单个端口，推荐）**
一键启动，自动构建前端并运行：
```bash
cd crossskill
npm start
```
- 访问 http://127.0.0.1:3001
- 前端界面和后端 API 在同一个端口

**开发模式（前后端分离，热更新）**
```bash
cd crossskill
npm run dev
```
- 前端界面 http://127.0.0.1:5173（Vite 热更新）
- 后端 API http://127.0.0.1:3001

**API 服务模式（仅后端，无前端）**
```bash
npm run server
```

**CLI 方式**
```bash
# 全局安装后直接使用
crossskill --port 8080

# 或通过 npx
npx crossskill --build

# 手动触发配置向导
npx crossskill --setup

# 查看版本
npx crossskill --version
```

### 高级选项

| 参数 | 说明 |
|------|------|
| `--port <number>` | 指定端口号（默认 3001） |
| `--config <path>` | 指定配置文件路径 |
| `--build` | 构建前端后启动 |
| `--setup` | 手动触发配置向导 |
| `--no-ui` | 仅启动 API 服务 |
| `--version` | 查看版本号 |

## 📖 使用说明

### 1. 查看所有 Skill

打开前端界面后，默认显示所有已注册的 Skill 卡片。

每个卡片包含：
- **名称**：Skill 的标识符
- **描述**：从 SKILL.md 解析的 description
- **来源**：Skill 的原始 Agent
- **Agent 列表**：可勾选的 Agent 列表

### 2. 链接 Skill 到 Agent

1. 在 Skill 卡片中，勾选目标 Agent
2. 系统自动执行：
   - 如果 Skill 原件不在 shared 目录，自动移动过去
   - **自动将原始 Agent 重新链接**（软链接指向 shared），保证原始 Agent 不丢失访问
   - 在目标 Agent 目录创建软链接
3. 前端自动刷新，显示最新状态

> **注意**：如果 Skill 原件原来在 Agent A 中，链接到 Agent B 时，系统会将原件移至 shared，然后为 Agent A 和 Agent B 分别创建软链接。Agent A 的访问不受影响。

### 3. 取消链接

1. 在 Skill 卡片中，取消勾选 Agent
2. 系统自动删除该 Agent 目录中的软链接
3. shared 目录中的原件保留不变

### 4. 添加新 Agent

1. 点击 **"+ Add Agent"** 按钮
2. 填写表单：
   - **Agent ID**：唯一标识符（如 `claude`）
   - **Display Name**：显示名称（如 `Claude`）
   - **Original Skills Path**：原始路径（如 `C:\Users\xxx\.claude\skills`）
3. 点击 **"Add Agent"**
4. 系统自动执行：
   - 在 `E:\skills_house\` 创建本地目录
   - 如果原始路径存在，移动内容到本地目录
   - 创建软链接从原始路径指向本地目录

### 5. 管理 Agent

1. 点击 **"Manage Agents"** 按钮
2. 可以执行：
   - **编辑**：修改 Agent 显示名称
   - **删除**：从配置中移除 Agent（保留本地目录）

### 6. 自动检测

点击 **"Auto-detect Agents"** 按钮，系统扫描已知路径：
- `C:\Users\<username>\.config\opencode\skills`
- `C:\Users\<username>\.reasonix\skills`
- `C:\Users\<username>\.omp\skills`

## 📡 API 文档

### Skills API

#### GET /api/skills

获取所有 Skill 列表（去重）。

**响应示例：**
```json
{
  "success": true,
  "data": [
    {
      "id": "visio-skill",
      "name": "visio-skill",
      "description": "Generate or modify Microsoft Visio...",
      "path": "E:\\skills_house\\shared\\visio-skill",
      "type": "directory",
      "hasSkillMd": true,
      "agent": "shared",
      "agentName": "Shared (Source)",
      "linkedAgents": {
        "shared": { "exists": true, "isSymlink": false, "isOriginal": true },
        "opencode": { "exists": true, "isSymlink": true, "isOriginal": false },
        "reasonix": { "exists": false, "isSymlink": false, "isOriginal": false }
      }
    }
  ]
}
```

#### GET /api/skills/:agent/:skill

获取单个 Skill 详情。

### Agents API

#### GET /api/agents

获取所有 Agent 列表。

**响应示例：**
```json
{
  "success": true,
  "data": [
    {
      "id": "shared",
      "name": "Shared (Source)",
      "skillsPath": "E:\\skills_house\\shared",
      "isShared": true,
      "exists": true,
      "skillCount": 69
    },
    {
      "id": "opencode",
      "name": "OpenCode",
      "skillsPath": "E:\\skills_house\\opencode",
      "originalPath": "C:\\Users\\xxx\\.config\\opencode\\skills",
      "isShared": false,
      "exists": true,
      "skillCount": 65
    }
  ]
}
```

#### POST /api/agents

添加新 Agent。

**请求体：**
```json
{
  "id": "claude",
  "name": "Claude",
  "originalPath": "C:\\Users\\xxx\\.claude\\skills"
}
```

#### PUT /api/agents/:id

更新 Agent。

**请求体：**
```json
{
  "name": "New Name"
}
```

#### DELETE /api/agents/:id

删除 Agent。

**查询参数：**
- `deleteDirectory`：是否删除本地目录（默认 false）

#### GET /api/agents/scan

扫描已知路径，自动发现 Agent。

### Apply API

#### POST /api/apply/link

链接 Skill 到 Agent。

**请求体：**
```json
{
  "skillName": "visio-skill",
  "targetAgentId": "opencode"
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "success": true,
    "message": "Skill 'visio-skill' linked to agent 'opencode'",
    "source": "E:\\skills_house\\shared\\visio-skill",
    "target": "E:\\skills_house\\opencode\\visio-skill"
  }
}
```

#### POST /api/apply/unlink

取消 Skill 与 Agent 的链接。

**请求体：**
```json
{
  "skillName": "visio-skill",
  "agentId": "opencode"
}
```

#### POST /api/apply

批量应用变更。

**请求体：**
```json
{
  "changes": [
    { "skillId": "visio-skill", "agentId": "opencode", "action": "link" },
    { "skillId": "test-skill", "agentId": "reasonix", "action": "unlink" }
  ]
}
```

#### GET /api/apply/status/:skillName

获取 Skill 的链接状态。

## 📁 目录结构

```
E:\skills_house\
├── shared\                          # 所有 Skill 原件
│   ├── visio-skill\                 # 文件夹类型 Skill
│   │   └── SKILL.md
│   ├── dispatching-parallel-agents.md  # 文件类型 Skill
│   └── ...
│
├── opencode\                        # OpenCode 技能（软链接）
│   ├── visio-skill\                 → E:\skills_house\shared\visio-skill
│   ├── brainstorming\               → E:\skills_house\shared\brainstorming
│   └── ...
│
├── reasonix\                        # Reasonix 技能（软链接）
│   └── ...
│
├── omp\                             # Oh My Pi 技能（软链接）
│   └── ...
│
├── crossskill\                   # CrossSkill 应用
│   ├── server\                      # 后端代码
│   │   ├── index.js                 # Express 服务器入口
│   │   ├── config.json              # Agent 配置文件
│   │   ├── routes\                  # API 路由
│   │   │   ├── skills.js
│   │   │   ├── agents.js
│   │   │   └── apply.js
│   │   └── services\                # 业务服务
│   │       ├── SkillScanner.js      # 技能扫描和解析
│   │       ├── AgentManager.js      # Agent 管理
│   │       └── SymlinkManager.js    # 软链接管理
│   │
│   ├── client\                      # 前端代码
│   │   ├── src\
│   │   │   ├── api\                 # API 调用层
│   │   │   │   └── skills.ts
│   │   │   ├── components\          # React 组件
│   │   │   │   ├── SkillCard.tsx
│   │   │   │   ├── AgentDropdown.tsx
│   │   │   │   ├── AddAgentModal.tsx
│   │   │   │   ├── AgentManager.tsx
│   │   │   │   └── ChangePreview.tsx
│   │   │   ├── hooks\               # 自定义 Hook
│   │   │   │   └── useSkills.ts
│   │   │   ├── types.ts             # TypeScript 类型定义
│   │   │   ├── App.tsx              # 主应用组件
│   │   │   ├── main.tsx             # 入口文件
│   │   │   └── style.css            # 样式文件
│   │   ├── index.html
│   │   ├── vite.config.js
│   │   └── tsconfig.json
│   │
│   ├── package.json                 # 后端依赖
│   └── README.md                    # 本文档
│
└── docs\                            # 项目文档
    ├── superpowers\specs\           # 设计文档
    └── progress\                    # 进度文档
```

## 🛠️ 开发指南

### 项目结构说明

#### 后端服务

- **SkillScanner**：负责扫描 Agent 目录，解析 SKILL.md 和 .md 文件
- **AgentManager**：负责 Agent 的增删改查，管理配置文件
- **SymlinkManager**：负责软链接的创建、删除和状态查询

#### 前端组件

- **SkillCard**：显示单个 Skill 的卡片组件
- **AgentDropdown**：Agent 下拉选择组件
- **AddAgentModal**：添加 Agent 的弹窗组件
- **AgentManager**：管理 Agent 的弹窗组件
- **ChangePreview**：变更预览的弹窗组件

#### 自定义 Hook

- **useSkills**：管理 Skill 数据、Agent 数据和变更状态

### 添加新功能

1. **后端**：在 `server/services/` 添加新的服务类
2. **路由**：在 `server/routes/` 添加新的 API 路由
3. **前端**：在 `client/src/components/` 添加新的组件
4. **类型**：在 `client/src/types.ts` 添加新的类型定义

### 调试技巧

1. **查看后端日志**：在启动后端的终端查看 console.log 输出
2. **查看前端日志**：在浏览器开发者工具的 Console 面板
3. **测试 API**：使用 PowerShell 的 Invoke-WebRequest 或 Postman

### 常见问题

**Q: 创建软链接需要管理员权限吗？**

A: 是的，Windows 上创建软链接需要管理员权限。请以管理员身份运行终端。或者启用 Windows 10/11 的**开发者模式**（设置 → 隐私和安全性 → 开发者选项 → 开发者模式），这可以让普通用户账户创建软链接。

**Q: 如何备份 Skill 数据？**

A: 直接备份 `E:\skills_house\shared\` 目录即可，所有原件都在这里。

**Q: 如何迁移 Agent？**

A: 
1. 修改 `server/config.json` 中的 `originalPath`
2. 更新软链接指向

**Q: 支持哪些类型的 Skill？**

A: 
- 文件夹类型：包含 SKILL.md 的文件夹
- 文件类型：带 frontmatter 的 .md 文件

**Q: 链接 Skill 后，原始 Agent 的目录会丢失文件吗？**

A: 不会。当 Skill 原件从原始 Agent 移动到 shared 后，系统会自动为原始 Agent 创建一个软链接指向 shared 中的新位置。原始 Agent 可以继续正常访问该 Skill。

### 性能优化

1. **缓存**：可以添加 Redis 缓存 Skill 列表
2. **分页**：当 Skill 数量很多时，可以添加分页功能
3. **搜索**：可以添加 Skill 搜索功能

---

## 📄 更新日志

### 1.0.1 (2026-06-03)

- **可分发重构**:
  - 新增 `server/config.js` 配置解析模块，支持 CLI 参数、环境变量、%USERPROFILE% 路径变量、首次运行向导
  - 新增 `server/setup.js` 首次运行配置向导，自动检测本机 Agent 工具
  - 新增 `server/config.default.json` 可移植配置文件模板
  - 新增 `bin/cli.js` CLI 入口，支持 `--port`、`--config`、`--build`、`--setup` 等参数
  - 单进程生产模式：`npm start` 自动构建前端并在一个端口提供服务
  - `postinstall` 自动安装前端依赖，用户只需一条 `npm install`
  - 软链接创建失败时自动降级为文件复制
- **Bug 修复**: 链接 Skill 到目标 Agent 时，原始 Agent 现在会自动重新链接（软链接），不再丢失 Skill 文件
- **清理**: 移除前端模板遗留的未使用文件
- **优化**: 清理前端组件中无效的属性引用

### 1.0.0 (初始版本)

- 初始发布，支持集中 Skill 管理、多 Agent 软链接分发
