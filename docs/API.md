# 蛋白在哪里 HTTP API v1

这是单独启动的本地只读进程。安装 DSH 插件不会启动 API。服务默认绑定 `127.0.0.1:38479`。从工程根目录或已解开的插件包根目录运行。不要通过公网代理转发。

```bash
node scripts/api.mjs
```

若未设置 `CELLLENS_API_TOKEN`，进程会输出本次随机令牌。结束进程后该临时令牌失效。命令最后可带端口，`0` 表示请求系统分配。公开版默认读取随包的精简目录。

请求需使用 GET 和 `Authorization: Bearer <令牌>`。要求 Host 为本机 IP 和实际端口，拒绝带 Origin 的请求。可在同机另一终端使用以下示例。Python 只使用标准库，令牌不出现在命令行参数中。

```python
from getpass import getpass
from json import loads
from urllib.request import Request, urlopen
from urllib.parse import urlencode

base = "http://127.0.0.1:38479"
token = getpass("API token ")
def get(path, **params):
    url = base + path + ("?" + urlencode(params) if params else "")
    req = Request(url, headers={"Authorization": "Bearer " + token})
    with urlopen(req, timeout=30) as response:
        return loads(response.read())

m = get("/v1/manifest")
print(m["version"], m["stats"])
print(get("/v1/search", q="D38B1")["results"][0])
print(get("/v1/genes/ENSG00000146648/summary")["summary"]["rna"])
print(get("/v1/compare", genes="EGFR,TOMM20", cells="A431,U2OS")["rows"])
```

## 资源

| 路径 | 用法 |
|---|---|
| `/v1/manifest` | 版本、覆盖、阈值、来源、原文件 SHA-256、批量文件路径与长度 |
| `/v1/search?q=MCF7` | kind 可取 all、gene、cell。limit 默认 24，上限 96。exact 是命中的精确候选总数。非唯一时先消歧 |
| `/v1/terms` | HPA 术语、中文、GO 及蛋白数 |
| `/v1/browse?term=Mitochondria&role=main` | term 用英文标准词。role 可取 main、extra、all。可选 reliability、q、cell、hasImage=1、start、limit。cell 仅返回在所选细胞系有图像的基因，总体定位与实测定位须区分 |
| `/v1/cells` | 所有身份与数据覆盖的表格 |
| `/v1/cells/CVCL_0037` | 身份与本株有图蛋白的分页列表，start 从 0 起 |
| `/v1/genes/EGFR/summary` | 检出分母、极值、蛋白证据、候选条件和来源 |
| `/v1/genes/EGFR/expression` | 含缺测的表达长表，可选下列筛选参数 |
| `/v1/genes/EGFR/locations` | 总体定位、细胞系观察和预测分行，scope 与 role 给出范围 |
| `/v1/genes/EGFR/assays` | 该蛋白各抗体、实验类别、定位和源图像链接 |
| `/v1/compare?genes=EGFR,TOMM20&cells=A431,U2OS` | 1–10 个基因，最多 64 个指定身份，省略 cells 时用整个库。逗号分隔，去掉重复项。按第一列或 focus 指定的蛋白筛选。match=all 要求所有选中蛋白均满足 |
| `/v1/releases/{version}/catalog.cla` | 整个就绪目录。使用 manifest 返回的 bulk 路径，可带单个 HTTP Range 如 bytes=0-7。只提供当前加载的版本 |

支持 `format=json`、`format=csv` 或 `format=tsv` 的表格为 cells、expression、locations 和 compare。JSON 表格返回 version、sources 和 rows。平面文件为 UTF-8 BOM 与 CRLF，缺测用空字段。其余资源返回 JSON，catalog.cla 除外。每个响应带 X-CellLens-Version。输入有歧义或无效返回 400，鉴权不通过返回 401，路径或版本不存在返回 404，非 GET 返回 405，无效字节区间返回 416。

## 筛选和字段

可选 `level=high|middle|low|nd|missing`，`modality=rna|ms|icc|image|conflict`，以及 `tissue`、`lineage`、`disease`、`site`、`sex`、`cellText`、`condition`、`ab`、`location` 和 `validation`。文本字段除 cellText 为规范化子串匹配外，均用源字段的完整值，按 URL 编码传递。validation 可用 HPA 标签或 qualified。location 是英文标准词。定位、验证、实验类别和抗体必须同时出现在一条记录中。未验证字段值可产生空结果，请先读取词表、身份表或 assays。

```python
print(get("/v1/compare", genes="EGFR,VIM", level="high",
          location="Plasma membrane", validation="qualified",
          focus="EGFR")["rows"])
```

RNA 状态为 detected、undetected 或 missing。质谱为 quantified 或 missing。ICC 为 annotated、assayed_no_location 或 missing。未知强度和阳性比例一律为空。位置记录中 prediction 不参与实测筛选。相同基因的总体注释可出现在不同筛选结果中，汇总时注意去重。

## 大批量读取与版本固定

CLA 文件以 4 字节 ASCII `CL01`、4 字节小端无符号索引长度、gzip JSON 索引开头。随后为独立 gzip JSON 基因记录，位置相对记录区起点。可直接通过源码中的 `openCatalog(path)` 读取。部署新版本前建议保留旧版本目录并分别记录哈希。HTTP 服务一次只加载一个版本。使用临时令牌的会话结束后重新启动会更换令牌。

发布包未携带扩展库或质谱矩阵。不得把 API 或批量下载用作未经核查的数据再分发服务。
