# NEON TaskFlow

<div align="center">

**赛博朋克风格的全功能桌面任务管理应用**

基于 Electron + React + TypeScript + SQLite 构建

</div>

## 功能

- **任务管理** — 创建、编辑、删除、完成，支持优先级、截止日期、项目分组、标签、子任务、循环任务
- **看板视图** — 自定义阶段，拖拽管理任务流
- **日历视图** — 按日期查看和安排任务
- **番茄钟** — 内置专注计时器，自动记录到日报
- **时间日志** — 记录每日工作时间，关联任务
- **数据统计** — 完成率、项目分布、日趋势
- **智能列表** — 自定义筛选条件保存为列表
- **NLP 自然语言** — 输入"明天下午3点开会 #工作 !高"自动解析
- **AI 命令中心** — 支持 20 种意图，批量操作、复合指令、标签管理、看板控制、番茄钟控制
- **快捷键** — `Ctrl+K` 命令面板，`?` 查看所有快捷键
- **赛博朋克主题** — 霓虹光效、玻璃拟态、扫描线动画

## 技术栈

| 层 | 技术 |
|---|------|
| 桌面框架 | Electron 31 |
| 前端 | React 18 + TypeScript 5.5 |
| 构建 | Vite 5 |
| 状态管理 | Zustand |
| 样式 | Tailwind CSS 3 |
| 数据库 | SQLite (sql.js) |
| AI | OpenAI SDK (兼容 DeepSeek) |
| 测试 | Vitest + Testing Library |

## 快速开始

```bash
# 安装依赖
npm install

# 开发模式
npm run electron:dev

# 构建安装包
npm run electron:build
```

## 使用 AI 功能

1. 在设置中填入 API Key（支持 DeepSeek / OpenAI）
2. 在命令中心使用自然语言控制应用

**示例命令：**

| 命令 | 效果 |
|------|------|
| `明天下午3点开会 #工作 !高` | 创建带日期、项目、优先级的任务 |
| `删除所有已完成任务` | 批量清理 |
| `把所有P3任务改为P2` | 批量修改 |
| `创建标签#紧急红色，给任务A打上这个标签` | 复合指令 |
| `开始一个45分钟的番茄钟` | 番茄钟控制 |
| `生成本周工作报告` | 生成报告 |
| `记录2小时开发时间到任务X` | 时间记录 |

## 项目结构

```
src/
├── ai/            # AI 命令解析、意图分类、提示词
├── components/    # React 组件
│   ├── ai/        # AI 命令中心、设置
│   ├── board/     # 看板视图
│   ├── calendar/  # 日历视图
│   ├── common/    # 通用组件
│   ├── dailylog/  # 日报
│   ├── layout/    # 布局
│   ├── pomodoro/  # 番茄钟
│   ├── stats/     # 统计
│   ├── tags/      # 标签
│   └── tasks/     # 任务列表、详情
├── hooks/         # 自定义 Hook
├── stores/        # Zustand 状态管理
├── theme/         # 赛博朋克主题
├── types/         # TypeScript 类型
└── utils/         # 工具函数 (NLP 等)
electron/          # Electron 主进程
├── database.ts    # 数据库初始化、迁移、备份
└── ipc-handlers.ts # IPC 通信处理
```

## 许可证

MIT
