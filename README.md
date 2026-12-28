# Talent Atlas

面向企业内部的人才检索与对比工具。用一句话找同事，打开档案核实项目经历，再把候选人放在一起比较。

![Talent Atlas 中文人才发现首页](docs/directory.jpg)

## 试用

- 输入「做过国际化项目的研发」，查看匹配的项目原文。点开档案里的技能，可以查找其他具备这项技能的人。
- 输入「上海 P7 以上的架构师」，或打开筛选面板，组合城市、组织、职能、职级、司龄、学历与招聘来源。点击条件标签可移除单项。
- 输入「NLP」后打开「仅看权限内」，观察受限档案如何从结果中移除。
- 点击书签保存档案，选择 2 到 3 人并排查看代表项目、评价和晋升记录。手机上可横向滚动对比表。

输入时即时更新。按 `/` 聚焦搜索框，按 `Enter` 提交并记录，按 `Esc` 清空输入或关闭当前面板。收藏、视图偏好和最近 20 次提交的搜索保存在当前浏览器中，可从「搜索历史」逐条移除或清空。对比名单只在当前页面有效。

## 开发

使用 Node.js 22.18 或更高版本与 Yarn Classic 1.22.22。仓库通过 `packageManager` 固定 Yarn 版本。已安装 Corepack 时可使用 `corepack enable`。

```sh
yarn install --frozen-lockfile
yarn dev
```

打开终端提示的本地地址，默认是 [localhost:5173](http://localhost:5173)。

```sh
yarn test
yarn build
yarn playwright install chromium
yarn test:e2e
```

`yarn test` 使用 Node 的内置测试运行器。`yarn build` 先检查类型，再输出静态站点到 `dist/`。浏览器测试在 4173 端口启动生产预览，覆盖桌面和手机视口。如已有 Chromium，可跳过下载并运行 `CHROMIUM_PATH=/usr/bin/chromium yarn test:e2e`。

## 实现与边界

React 19、TypeScript 和 Vite 8。检索由本地规则、全文匹配和相关词表实现，规则与评分见 [SPEC.md](SPEC.md)。

当前包含 14 份完整虚构档案和 1 份受限示例。司龄按演示数据快照展示。头像为合成素材。页面不调用外部模型、向量检索服务或真实人事系统。「联系 HR」只会尝试在本机打开邮件草稿，使用保留的示例邮箱。

**请勿将真实人事数据写入前端。** 浏览器可读取打包的全部示例数据。接入真实系统时，应由服务端鉴权并按人员和字段裁剪搜索、排序、摘要与档案响应。原有 [企业检索方案评估](Talent-Atlas-整体评估.md) 供后续建设参考。

## 素材与许可

项目采用 [MIT](LICENSE)。页面使用本地托管的 [Inter](public/Inter-OFL.txt) 字体与 Lucide 图标。首页地球绘制采用 Natural Earth 公开地理数据，经 world-atlas 转换。详见 [第三方声明](public/THIRD-PARTY-NOTICES.txt)。
