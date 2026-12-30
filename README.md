<h1 align="center">用户经营分析看板</h1>
<p align="center"><strong>User Analytics Dashboard</strong></p>
<p align="center">在虚构的零售市场中，观察用户如何复购、切换渠道、完成任务并收集徽章。</p>
<p align="center">
  <a href="https://yutingzhu-1110.github.io/user-analytics-dashboard/"><img src="preview/live.png" width="210" alt="打开在线演示 · Live Demo"></a>
</p>
<p align="center">纯模拟数据 · 无需登录 · 支持离线运行</p>

[![经营总览：月访客、月买家、任务完成率与星积分。点击进入在线演示。](preview/overview.png)](https://yutingzhu-1110.github.io/user-analytics-dashboard/)

## 试试联动筛选

在 [在线演示](https://yutingzhu-1110.github.io/user-analytics-dashboard/) 中，将报告月切换到 **2041/11**，市场选择 **云湾**，再点 **新客**。指标卡会从整体转化切换到新客占比和复购率，月度趋势同步更新。

![切换报告月、市场和新客筛选后的指标变化](preview/filters.gif)

## 五个分析板块

**01　经营总览** · 切换同比与环比，查看新老客人数和星积分的变化。点击趋势柱可以切换报告月。

展开下方各项查看专题截图。

<details>
<summary><strong>02　新客质量</strong> · 首单来源、首月消费与复购</summary>

按首单渠道或品类查看获客结构，再比较首月购买频次、任务完成率和后续复购表现。

![新客来源与首月消费：首单渠道占比、复购率及价值变化](preview/new.png)

</details>

<details>
<summary><strong>03　老客经营</strong> · 新客转老、续购与回流</summary>

拆分本月老客来源，对照月内复购和跨月留存，判断增长主要来自持续消费还是历史用户回流。

![老客增长来源、次月留存与经营业绩](preview/returning.png)

</details>

<details>
<summary><strong>04　直客与付费</strong> · 渠道交叉与贡献</summary>

比较纯 Direct、纯付费与交叉用户的下单频次和星积分，查看交叉用户当月首次使用两类渠道的先后顺序。

![直客与付费交叉：下单顺序、客群构成与星积分](preview/channels.png)

</details>

<details>
<summary><strong>05　用户迁移与价值</strong> · 渠道流向、跨品类购买与累计贡献</summary>

选择 M1、M3、M6 或 M12，按基期月首笔交易圈定用户，再观察他们在全平台的表现。切换到「全部渠道组合」可查看完整迁移矩阵，每行包含未复购用户。

![基期渠道与观察月去向的行占比热力矩阵](preview/journey.png)

</details>

## 本地运行与技术结构

下载仓库并解压，在现代浏览器中直接打开 `index.html`。无需构建、数据库或后端服务。

- **数据层** · `demo.js` 在浏览器中生成虚构的访问、订单和任务记录，按用户去重并计算跨月指标。
- **展示层** · `dashboard.js` 使用原生 DOM 和 SVG 绘制指标卡、趋势与迁移矩阵，筛选时在本地重新聚合。
- **验证** · 在项目目录用 Node.js 20 或更新版本运行 `node verify.cjs`，校验文件清单、预览素材、任务奖励、48 组基期和五个页面。

## 数据与口径

所有预览均来自纯模拟版本。用户、市场、渠道、订单与互动任务均由固定种子生成。页面不连接真实业务系统，不需要上传任何数据。

每笔订单随机解锁 4–12 项虚拟任务。完成一项得 5 点，每项完成的任务最多获得一枚徽章，再加 3 点。**星积分 = 完成任务数 × 5 + 徽章数 × 3**，没有货币价值。任务完成率和徽章获取率分别用完成数和徽章数除以解锁任务数。

月内复购率指当月买家中购买至少两次的用户占比。观察月复购率只看指定月份，累计复购率从基期次月算起，两者的分母都是基期成交用户。
