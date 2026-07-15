# 智能出题系统

一款专为教师设计的桌面端智能出题系统，支持多种题型管理、试卷组卷、答案卡生成及导出功能。

## 软件功能

### 试卷管理

集中查看与管理全部试卷，卡片展示考试时长、总分与大题结构，支持新建、编辑、复制、删除，以及 PDF / Word / JSON 导出。

![试卷管理](./output/playwright/ui-screenshots/01-exam-list.jpg)

- **概览统计**：顶部展示试卷总数与题目总数
- **一键操作**：编辑、复制、删除与多格式导出入口集中呈现
- **快速创建**：通过「新建试卷」进入可视化组卷

### 可视化组卷

所见即所得的组卷界面：左侧实时预览试卷排版，右侧出题面板管理大题分区与题目结构。

![可视化组卷](./output/playwright/ui-screenshots/08-exam-builder.jpg)

- **分段管理**：支持选择题、填空题、综合题等大题分区
- **实时预览**：学校名称、考试类型、时长与总分随配置更新
- **多端导出**：组卷完成后可直接导出 PDF 或 Word

### 题库管理

统一管理题目资源，支持按内容搜索，并按题型、难度筛选；列表展示题型、学科、难度星级与标签。

![题库管理](./output/playwright/ui-screenshots/02-question-list.jpg)

- **多题型支持**：单选题、多选题、填空题、大题
- **题目属性**：学科、章节、难度等级（基础/简单/中等/较难/困难）
- **标签系统**：按知识点灵活分类
- **批量操作**：支持批量选择与题库维护

#### 题目编辑

新建或编辑题目时，可配置题干、选项、正确答案与解析，并设置题型、学科、难度、默认分值、章节与标签。

![题目编辑](./output/playwright/ui-screenshots/03-question-editor.jpg)

- **LaTeX 公式**：题干与解析支持 `$inline$` / `$$block$$` 语法，并提供「插入公式」
- **选项管理**：单选/多选题可增减选项并指定正确答案

#### 题目详情

查看完整题目内容，含公式渲染、选项、正确答案、解析说明与元数据。

![题目详情](./output/playwright/ui-screenshots/04-question-detail.jpg)

### 参考答案

根据试卷自动关联生成参考答案，可按对应试卷与学科查看，并导出为 PDF。

![参考答案](./output/playwright/ui-screenshots/05-answer-keys.jpg)

- **自动关联**：答案卡与试卷一一对应
- **答案导出**：支持导出参考答案为 PDF

### 回收站

已删除的试卷进入回收站，可在此恢复，降低误删风险。

![回收站](./output/playwright/ui-screenshots/06-exam-trash.jpg)

### 系统设置

偏好、数据与关于信息对齐管理。

![系统设置](./output/playwright/ui-screenshots/07-settings.jpg)

- **主题切换**：亮色 / 暗色外观模式
- **偏好设置**：默认学科、默认难度、LaTeX 实时预览、自动更新检查
- **数据管理**：完整备份、导入备份（追加 / 覆盖）
- **数据目录**：查看并打开本地数据存储位置

### 导出与数据

- **PDF 导出**：高质量试卷与答案卡导出
- **Word 导出**：便于二次编辑（公式保留为 LaTeX 文本）
- **本地存储**：数据保存在本机，保护隐私
- **完整备份**：试卷、关联题目与参考答案可通过 JSON 备份迁移

## 技术架构

- **前端**：React 18 + TypeScript + Ant Design 6
- **后端**：Electron + Node.js
- **状态管理**：Zustand
- **构建工具**：Electron Vite
- **公式渲染**：KaTeX

## Windows 安装安全说明

正式发布的安装包应使用可信代码签名证书签名。未签名的开发构建可能触发 Windows
SmartScreen 或组织安全策略，且不应要求用户关闭 Smart App Control、网络钓鱼防护等系统级安全功能。

请仅运行来源明确、版本和校验值可核对的安装包；学校统一管理的设备应由管理员通过受信任的软件分发渠道安装。

## 开发指南

### 环境要求

- Node.js >= 18
- npm >= 9

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

### 构建打包

```bash
# Windows 64位
npm run build:win

# 仅构建目录（不打包安装程序）
npm run build:unpack
```

### 代码检查

```bash
# ESLint 检查
npm run lint

# TypeScript 类型检查
npm run typecheck

# Prettier 格式检查
npm run format
```

### 代码格式化

```bash
# ESLint 自动修复
npm run lint:fix

# Prettier 自动格式化
npm run format:fix
```
