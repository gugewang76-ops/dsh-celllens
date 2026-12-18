---
name: celllens
description: 蛋白在哪里。查询人类细胞系的 RNA、ICC/IF 表达与定位证据，查细胞系身份、抗体和有图像的细胞系。Use for human cell-line protein evidence and localization, including control evidence review.
---

在需要确定身份时先用 celllens_search。按匹配字段解释克隆号、抗体编号、RRID 和靶标。若同名或同克隆对应多个靶点，列出候选和唯一 ID，请用户确认。只在用户已经提供唯一标识或检索无歧义时继续。

用 celllens_profile 汇总单蛋白。需要逐图核对时带上 cell，优先引用该细胞系的实际抗体记录。celllens_cell 返回身份、参考档案和有图蛋白的部分列表。celllens_compare 接受至多 5 个基因、12 株细胞，保留来源中的缺失。celllens_locations 用于中文、英文或 GO 词条。覆盖范围以各工具返回的版本为准。

解释检测时给出分母和 1 nTPM 阈值。区分低于阈值、缺测、未收录、无定位注释和预测。随包精简库没有质谱测量。不要把 ICC 当成跨抗体或跨曝光的定量值。不同来源未必是同一批次。总体定位与细胞系观察分开写。参考 STR 不代表手中样本已合格。

对照只称为候选，附支持证据、缺失和冲突。低 RNA 不能证实蛋白阴性。克隆索引只用于检索，抗体验证取决于具体编号、应用和证据。不要从图像数推断重复数。仅用于常规研究资料查阅，不提供高风险生物操作或优化方案。

结论附数据版本、具体 Human Protein Atlas 条目或图像链接及论文 DOI，引用质谱或 Cellosaurus 时附对应出处。检索失败不要编造数值、抗体或 DOI。
