# Metric2TeX

**[Open the app](https://zlzkk.github.io/metric2tex/?lang=en)** · [简体中文](README.zh-CN.md) · [Download ZIP](https://github.com/zlzkk/metric2tex/archive/refs/heads/main.zip)

Paste a results table from Excel or Sheets and get **LaTeX, Markdown or Typst** with the best values in bold and the next distinct values underlined. Choose a direction separately for every metric.

![ A spreadsheet with higher and lower directions, two tied scores and a LaTeX preview ](docs/preview.png)

To work offline, unzip the download and open `index.html` in a modern browser. The page processes your input locally, with no install, upload or external scripts.

## Try a tie

Paste this CSV. Set the **F1** column to **Higher** and **Latency** to **Lower**.

```csv
Method,F1 ↑,Latency ↓
Base,81.1 ± 0.2,22.8
Small,85.3 ± 0.1,9.4
Large,85.3 ± 0.3,12.1
```

Both 85.3 values win. In the latency column, 9.4 wins and 12.1 takes second place. Ranking reads the central number of a value with `±` or `+/-`. Text and missing cells stay unchanged.

1. Paste cells or drop a UTF-8 CSV, TSV or text file. Use the first row for headings.
2. Check the direction controls. Choose **Skip** for names, IDs and nonmetric columns. The first column starts skipped.
3. Select a format and copy the source or download it. LaTeX output uses `\usepackage{booktabs}`. Markdown uses `<ins>` for second place, which some renderers hide.

## Input rules

- Supports tab, comma and semicolon separators, quoted fields, decimal points, percentages and scientific notation.
- A column mixing values such as `90%` and `0.95` is left unranked. Normalize units first. Direction suggestions use the headings and can be overridden.
- The preview shows up to 50 data rows. Export includes every row. Limits are 5,000 data rows, 100 columns and 100,000 cells. Files can be up to 5 MiB.
- Cells are treated as text. For custom math or additional LaTeX commands, edit the generated source after copying.

## Development

Import `src/engine.mjs` for the standalone functions. After editing `src/`, run these commands in the repository root with Node.js 20 or newer. No packages are required.

```sh
node --test
node build.mjs
```

The build inlines the sources into `index.html`. Edit the files in `src/` to keep your changes across builds.

[MIT](LICENSE) © 2026 [zlzkk](https://github.com/zlzkk)
