# Metric2TeX

**[在线使用](https://zlzkk.github.io/metric2tex/?lang=zh)** · [English](README.md) · [下载离线版](https://github.com/zlzkk/metric2tex/archive/refs/heads/main.zip)

直接从 Excel 或在线表格粘贴数据，按列指定指标方向，生成 **LaTeX、Markdown 或 Typst** 表格。最优值加粗，次优值可加下划线，并列时保留相同名次。

![ 可按列切换排名方向的电子表格及 LaTeX 预览 ](docs/preview.png)

解压后直接用现代浏览器打开 `index.html`。无需安装或联网。输入内容在本页处理，不会上传到服务器。

## 试试并列第一

粘贴下面这段 CSV，将 F1 设为“越大越好”，将延迟设为“越小越好”。

```csv
Method,F1 ↑,Latency ↓
Base,81.1 ± 0.2,22.8
Small,85.3 ± 0.1,9.4
Large,85.3 ± 0.3,12.1
```

两项 85.3 都会加粗。延迟这一列中，9.4 加粗，12.1 加下划线。带 `±` 或 `+/-` 的单元格只按中心值排名，文字和缺失值不参与。

1. 粘贴单元格或拖入 UTF-8 编码的 CSV、TSV 或文本文件，首行填写表头。
2. 检查各列的排名方式，名称和编号列选“忽略”。第一列默认忽略。
3. 选择格式后复制源码或下载。LaTeX 需要 `\usepackage{booktabs}`。Markdown 用 `<ins>` 标注次优值，部分渲染器可能不显示其下划线。

## 输入规则

- 支持制表符、逗号和分号，识别带引号的字段、小数点、百分数及科学计数法。
- 同列混用 `90%` 和 `0.95` 时暂停该列排名。方向由表头推断，可手动调整。
- 只预览前 50 行，导出包含全部行。最多 5000 行数据、100 列和 10 万个单元格。导入文件上限为 5 MiB。
- 单元格按纯文本处理。如需自定义公式，可在复制后编辑生成的源码。

## 本地开发

可直接导入 `src/engine.mjs` 复用处理逻辑。修改 `src/` 后，在项目根目录运行下列命令。只需 Node.js 20 或更新版本，无需安装依赖。

```sh
node --test
node build.mjs
```

构建命令将源文件内联到 `index.html`。请在 `src/` 中编辑，避免下次构建覆盖手动修改。

[MIT](LICENSE) © 2026 [zlzkk](https://github.com/zlzkk)
