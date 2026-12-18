# 蛋白在哪里

在 DeepSeek Harness 中查蛋白表达和亚细胞定位。搜索基因或细胞系，比较 RNA 与免疫荧光证据，点开任意视野即可去 Human Protein Atlas 核对实验记录和原图。

**Where is the protein?** Search human cell lines and proteins, compare RNA and ICC/IF evidence, and open the corresponding Human Protein Atlas images and experiment records from DeepSeek Harness.

[下载 0.1.4 精简版](https://github.com/gugewang76-ops/dsh-celllens/releases/download/v0.1.4/dsh-celllens-0.1.4.tgz) · [使用许可](LICENSE) · [数据来源](NOTICES.md) · [隐私说明](PRIVACY.md) · [分析方法](docs/METHODS.md) · [本地 API](docs/API.md)

![EGFR 蛋白主页，含 RNA 检出比例、定位、证据和实验链接](https://raw.githubusercontent.com/gugewang76-ops/dsh-celllens/v0.1.4/docs/screens/protein.jpg)

显微图来自 Human Protein Atlas v26.0，[EGFR 实验记录](https://v26.proteinatlas.org/ENSG00000146648/subcellular#image_674_H5_5)，A-431，CAB000035，[视野 674_H5_5](https://images.proteinatlas.org/35/674_H5_5_blue_red_green.jpg)。

## 安装

使用 DeepSeek Harness Web 界面。插件声明的宿主范围为 `>=0.3.0-rc.4 <0.4.0`。在 Linux x64、Node.js 24 和 DSH 0.3.0-rc.4 上测试。浏览器推荐近期版本的 Chrome 或 Edge。

[下载 .tgz 和 SHA-256 校验文件](https://github.com/gugewang76-ops/dsh-celllens/releases/tag/v0.1.4)，进入下载目录执行以下命令。示例使用独立的 `protein` 配置，已有配置可替换名称。

```sh
dsh plugin --profile protein add ./dsh-celllens-0.1.4.tgz
dsh --profile protein
```

在侧栏打开「蛋白在哪里」。顶部显示「HPA 26 · 精简库」。安装包已包含可直接运行的前端和一个真实视野，无需单独构建或提供模型密钥。需要移除时，同一配置下运行 `dsh plugin --profile protein remove dsh-celllens`。

## 从一个视野开始

1. 搜索 `EGFR`、`ERBB1`、`P00533` 或 `ENSG00000146648`。若克隆号或别名对应多个基因，选择正确条目后继续。
2. 点蛋白主页的显微图，切换细胞核、目标蛋白等通道，调整缩放与对比度。页面标出每张图的细胞系、抗体和来源。点「实验记录」查看官网视野或层扫组，点「查看原图」打开同一层的 HPA 合并 JPEG。单通道原始文件见「获取原文件」。
3. 试试 `TOMM20` 的 [A-431 实验记录](https://v26.proteinatlas.org/ENSG00000173726/subcellular#image_51_H5_1) 和 [原图](https://images.proteinatlas.org/11562/51_H5_1_blue_red_green.jpg)。更多视野由你选择是否联网加载。共用图像会提示其他关联基因，仍需独立核对抗体特异性。
4. 在「下载与引用」导出显微图像来源表。TSV、CSV、JSON 都包含逐图核验链接。手选的本地 TIFF 会标明来源。

![视野列表、原图链接与荧光通道控制](https://raw.githubusercontent.com/gugewang76-ops/dsh-celllens/v0.1.4/docs/screens/images.jpg)

此图为同一 [HPA EGFR 视野](https://v26.proteinatlas.org/ENSG00000146648/subcellular#image_674_H5_5) 的通道叠加预览。Image courtesy of [Human Protein Atlas](https://www.proteinatlas.org/). 原始 JPEG 与各通道校验值见 [来源清单](data/example/origin.json)。

## 比较与导出

「细胞系主页」按名称或 RRID 定位。「定位浏览」可以按细胞器筛选。「比较工作台」把不同基因与细胞系放在同一张表里。可查看筛选依据、保存比较、导出带缺测状态的矩阵或打印为 PDF。关闭前从「本地记录」导出需要保留的手工观察。

![比较工作台中的 EGFR、TOMM20 和 VIM](https://raw.githubusercontent.com/gugewang76-ops/dsh-celllens/v0.1.4/docs/screens/compare.jpg)

插件附带 `celllens` 技能和五个只读工具。已配置对话模型时可以尝试以下提问。

> 请用 celllens 查询 EGFR 在 A-431 的 RNA 和 ICC/IF 证据，列出抗体、原图、缺失项和数据版本。

## 精简版覆盖范围

数据版本为 `26.20261218.2-compact`。来源包括 [Human Protein Atlas v26](https://v26.proteinatlas.org/about/download) 与 [Cellosaurus](https://www.cellosaurus.org/)。

| 数据 | 本次发布 |
|---|---|
| 可检索基因 | 20,162 个 |
| 细胞系身份记录 | 1,208 条 |
| RNA 定量 | 277 个基因，1,206 株细胞系 |
| ICC/IF 视野 | 13,523 个基因，40 个细胞系，94,947 个不同合并图地址 |
| 离线显微图 | 1 个 EGFR 视野的合并 JPEG 和 4 个单通道 JPEG |
| 质谱丰度 | 未随本版分发，相关字段显示缺测 |

RNA 检出阈值为 1 nTPM。低于阈值和缺测分开展示。图像链接数量不能当作独立实验次数。ICC/IF 的强度受抗体、曝光和批次影响，不能直接跨条件比较。仅供科研资料查阅。

## 校验与许可

预构建客户端位于 `lib/client.js`。技术核验可在干净的 Node.js 24 环境中运行 `npm ci --ignore-scripts` 和 `npm test`。运行 `node scripts/verify-links.mjs` 可离线检查全部视野映射。安装时不会执行编译、下载数据或后台同步。

原创代码保留版权，允许下载、安装和使用。详情见 [LICENSE](LICENSE)。第三方数据与图像各自适用的许可和引用方式见 [NOTICES.md](NOTICES.md)。
