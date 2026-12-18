# 数据归属、引用与分发说明

本插件的原创代码适用 [下载和使用许可](LICENSE)。本声明单独列明第三方资料的来源和适用条款。下列数据、图片及第三方组件的许可独立于本项目的代码许可。

## Human Protein Atlas

来源为 [Human Protein Atlas v26.0](https://v26.proteinatlas.org/about/download)，人类 Ensembl 109。使用 proteinatlas.tsv、rna_cell_lines、rna_celline、subcellular_location、subcellular_locations 和 proteinatlas.xml。应用做了筛选、去重、身份对齐、字段翻译、百分位和相关性计算。HPA 对其数据库中可授权的内容采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，并提醒使用者分别核对受第三方约束的部分。参见 [HPA 许可与引用说明](https://www.proteinatlas.org/about/licence)。

- 细胞系转录组引用 Jin H 等，Nature Communications，2023，[10.1038/s41467-023-41132-w](https://doi.org/10.1038/s41467-023-41132-w)。
- 细胞内定位和显微图像引用 Thul PJ 等，Science，2017，[10.1126/science.aal3321](https://doi.org/10.1126/science.aal3321)。
- 安装包内示例署名 Human Protein Atlas。[EGFR，ENSG00000146648](https://v26.proteinatlas.org/ENSG00000146648/subcellular)，A-431，CAB000035，视野 674_H5_5。[来源合成图](https://images.proteinatlas.org/35/674_H5_5_blue_red_green.jpg)和各单通道 JPEG 按原始字节保存。逐文件 URL、SHA-256 和署名见 [origin.json](data/example/origin.json)。应用可调整显示、叠加通道和缩放。界面截图仅展示相应视窗。使用其他图片时请另行保留对应版本、条目和图像 URL。

图像来源链接取自 HPA v26 的 ICC/IF 实验记录和公开的亚细胞定位页面。应用保留官网合并 JPEG 的完整地址，并把官网公开的视野编号、层扫组及层号用于导航。单通道叠加或亮度等操作只改变屏幕显示。共用图像只代表数据库中的关联。示例可核对 [EGFR 实验视野](https://v26.proteinatlas.org/ENSG00000146648/subcellular#image_674_H5_5) 或 [TOMM20 实验视野](https://v26.proteinatlas.org/ENSG00000173726/subcellular#image_51_H5_1)。免疫荧光方法见 [HPA 亚细胞定位实验说明](https://www.proteinatlas.org/humanproteome/subcellular/method)。

数据版本为 26.20261218.2-compact。整理日期为 2026-12-18。HPA 总览另见 Uhlén M 等，Science，2015，[10.1126/science.1260419](https://doi.org/10.1126/science.1260419)。[Human Protein Atlas](https://www.proteinatlas.org/) 保留网站上的版本资料与具体条目。本版只包含人类细胞系相关的精简目录。未收录或未署名的其他站点内容不在本包中。

## Cellosaurus

[Cellosaurus](https://www.cellosaurus.org/) 57.0，2026-10-22，CALIPHO group，SIB Swiss Institute of Bioinformatics。选取来源名称、别名、历史编号、参考资料和提示等字段，转换为本工具的结构化身份记录。参见 [Cellosaurus FAQ 的许可条款](https://www.cellosaurus.org/faq) 和 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。引用 Bairoch A，J Biomolecular Techniques，2018，[10.7171/jbt.18-2902-002](https://doi.org/10.7171/jbt.18-2902-002)。

## 其他来源

定位中文展示与 GO 标识依据 HPA 术语表。术语链接到 [EMBL-EBI QuickGO](https://www.ebi.ac.uk/QuickGO/)。少量克隆号来自相应供应商的公开目录。克隆名、货号和厂商链接保留在蛋白页，可追溯的源列表见[克隆来源清单](data/clones.json)。目录索引不表示这些试剂用于 HPA 视野，也不代表对产品的背书。

图标与界面由本项目绘制。运行时复用 DeepSeek Harness 提供的 React。源码的开发环境使用 esbuild、React 和 React DOM，版本固定在 package-lock.json。归档不含开发依赖目录、DSH 运行时或浏览器程序。

以上 DOI 引用的是来源论文。整理版本没有独立 DOI。对外引用应保留数据库版本、访问日期、具体基因或细胞条目及必要的图像地址。
