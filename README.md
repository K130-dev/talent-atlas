# Talent Atlas

> 企业级人才搜索引擎 - 自然语言混合检索 Demo

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![React](https://img.shields.io/badge/React-18.2.0-61DAFB.svg)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-5.0-646CFF.svg)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-38B2AC.svg)](https://tailwindcss.com/)

![Talent Atlas 浅色首页](docs/ui/home.jpg)

[深色首页](docs/ui/dark.jpg) · [手机端人才档案](docs/ui/profile-mobile.jpg)

## 1. 项目概述

Talent Atlas 是一款面向企业内部的**智能人才搜索引擎**，支持自然语言混合检索（结构化字段 + 非结构化文本）。系统能够解析自然语言 Query，自动提取结构化条件（级别、事业部、技能等）与语义搜索词，返回精准匹配的人才列表。

### 核心价值

- **自然语言优先**：用户无需记忆复杂的检索语法，用自然语言描述即可精准找人
- **可解释的 AI**：Query 解析过程实时可视化，让用户理解 AI 在做什么
- **混合检索能力**：结构化数据与文本向量的联合检索与排序

### 目标用户

- HR 招聘团队
- 业务部门负责人
- 技术管理者
- 内部人才调配负责人

---

## 2. 功能特性

### 2.1 核心功能

| 功能 | 操作 |
|------|------|
| 人才星云 | 拖动旋转，悬停查看员工所在事业部，点击发光节点或姓名打开档案 |
| 自然语言搜索 | 输入「做过国际化项目的机票研发，最好是 P7 以上」，或点击首页示例 |
| 硬过滤 | 在搜索框中选择职级、事业部、职务序列、城市、最高学历和入职来源。手动条件和输入中的条件需要同时满足 |
| 软匹配 | 追加技能和项目关键词，查看结果摘要与档案中的匹配片段 |
| 人才档案 | 切换当前职责、成长经历、优势项和待发展项。工作网络支持缩放、拖动与复位 |
| 权限范围 | 搜索结果可切换「所有员工」和「权限内」。受限档案无法通过星云或卡片打开 |

### 2.2 交互细节

- 输入结束 300 毫秒后更新结果，也可以用 Enter 立即提交。中文输入法组词期间会等待确认。
- 按 `/` 聚焦搜索框，按 Esc 关闭面板或清空搜索。用 Tab 和 Enter 可选择员工节点。
- 点击手动条件上的 × 移除该条件。从文字解析的标签随输入更新。
- 右上角可切换深浅色，主题偏好保存在当前浏览器。首页底部可暂停或复位星云。

---

## 3. 技术架构

### 3.1 技术栈

| 层级 | 技术选型 |
|------|----------|
| **构建工具** | Vite 5.0 |
| **前端框架** | React 18.2 |
| **样式方案** | Tailwind CSS 3.4 + CSS Variables |
| **动画库** | Framer Motion 11 |
| **图标库** | Lucide React |
| **字体** | Manrope 和系统中文字体 |

### 3.2 项目结构

```
talent-atlas/
├── index.html                 # HTML 入口
├── package.json               # 依赖配置
├── vite.config.js             # Vite 配置
├── tailwind.config.js         # Tailwind 配置
├── postcss.config.js          # PostCSS 配置
├── SPEC.md                    # 详细设计规范
├── public/
│   └── favicon.svg            # 网站图标
└── src/
    ├── main.jsx               # React 入口
    ├── App.jsx                 # 根组件
    ├── index.css               # 全局样式
    ├── components/
    │   ├── SearchInput.jsx           # 搜索输入框
    │   ├── ParsedTags.jsx             # 解析标签展示
    │   ├── TalentCard.jsx             # 人才卡片
    │   ├── TalentDetail.jsx           # 人才详情面板
    │   ├── ResultList.jsx             # 结果列表
    │   ├── MatchScore.jsx             # 匹配度环形评分
    │   ├── ExampleQueries.jsx          # 示例查询
    │   ├── SlideOver.jsx              # 侧边抽屉
    │   ├── CustomQueryModal.jsx        # 自定义 Query 弹窗
    │   ├── AddSemanticKeywordModal.jsx # 语义关键词弹窗
    │   └── AiSummaryHighlight.jsx      # AI 摘要高亮
    ├── data/
    │   └── mockData.js          # Mock 数据（10-15 条员工记录）
    └── utils/
        ├── queryParser.js       # Query 解析逻辑
        ├── semanticVectorMock.js # 语义向量模拟
        ├── aiEvaluation.js     # AI 评分模拟
        └── highlightText.js    # 文本高亮工具
```

---

## 4. 快速开始

### 4.1 环境要求

- Node.js >= 16.0
- npm >= 8.0

### 4.2 安装与启动

```bash
# 克隆项目
git clone https://github.com/your-org/talent-atlas.git
cd talent-atlas

# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览生产版本
npm run preview
```

开发服务器默认运行在 `http://localhost:5173`

### 4.3 搜索示例

| # | Query | 解析结果 |
|---|-------|----------|
| 1 | "做过新能源项目的 P6 工程师" | 级别=P6, 语义=新能源项目 |
| 2 | "搜索做过大型分布式系统的技术专家" | 级别=技术专家→P7+, 语义=大型分布式系统 |
| 3 | "P7 以上，有带团队经验，做过商业化产品" | 级别≥P7, 语义=带团队, 商业化产品 |
| 4 | "华东区域，签约超过 500 万的销售" | 区域=华东, 语义=签约500万 |
| 5 | "最近两年晋升过，表现优秀的 P6" | 级别=P6, 时间=近两年, 语义=晋升 |

---

## 5. 设计规范

### 5.1 人才星云

首页保留双行标题和悬浮搜索框。细线和粒子构成可旋转的空间背景，带光圈的节点对应可查看的员工。背景连线仅用于构图，档案里的工作网络才展示模拟协作信息。进入结果页时停止绘制星云，让出阅读空间。

### 5.2 主题与组件

浅色和深色使用同一套 CSS 变量，统一定义在 [atlas.css](src/styles/atlas.css)。[nebula.css](src/styles/nebula.css) 控制员工节点与视图工具，[panels.css](src/styles/panels.css) 控制搜索结果、档案与对话框。

| 用途 | 浅色 | 深色 |
|------|------|------|
| 页面底色 | `#F7F9FF` | `#0D1123` |
| 标题 | `#121936` | `#F0F4FF` |
| 正文 | `#414E70` | `#CCD6F3` |
| 主操作与硬过滤 | `#495FEE` | `#98ADFF` |
| 软匹配与高亮 | `#8051E9` | `#C2A1FF` |

### 5.3 字体与动效

英文与数字采用本地托管的 Manrope 可变字体，中文按平台使用苹方、微软雅黑或思源黑体。字体遵循 [SIL Open Font License](public/Manrope-OFL.txt)。

开启系统「减少动态效果」偏好时，星云和标题默认静止。聚焦员工、打开对话框或切换至后台时暂停星云绘制。

---

## 6. 数据说明

### 6.1 Demo 数据状态

当前版本为 **Demo 定位**，包含：

- **Mock 数据**：10-15 条员工记录
- **Mock Query 解析**：基于规则的正则匹配，非真实 NLP
- **Mock 语义向量**：模拟 embedding 近邻扩展

### 6.2 员工数据 Schema

```javascript
{
  id: string,              // 员工 ID
  name: string,            // 姓名
  avatar: string,          // 头像 URL
  level: string,           // 职级 (P5-P9)
  bu: string,             // 事业部
  tenure: string,          // 司龄
  joinDate: string,        // 入职日期
  projects: [              // 项目经历
    {
      name: string,
      duration: string,
      description: string
    }
  ],
  evaluations: [],         // 考核评价
  peerFeedback: [],       // Peer 反馈
  promotions: [],          // 晋升记录
  tags: []                // 技能标签
}
```

---

## 7. 未来规划

### 7.1 数据层

- **数据源对接**：Workday + HR Plus 系统 → Hive
- **员工信息宽表**：基础信息
- **标签宽表**：技能/特长标签
- **文本字段**：考核、Peer 评价、晋升、目标、主管评价等

### 7.2 核心技术

| 难点 | 描述 |
|------|------|
| **混合检索** | 结构化字段 + 非结构化文本的联合检索 |
| **文本向量化** | 历史积累的文本数据高效 embedding |
| **检索效果** | 模糊文本的召回与排序优化 |
| **性能优化** | 3 万人数据规模的亚秒级检索延迟 |

---

## 8. 贡献指南

欢迎提交 Issue 和 Pull Request。

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 创建 Pull Request

---

## 9. 许可证

本项目采用 [MIT License](LICENSE)。

---

*Internal Use Only*
