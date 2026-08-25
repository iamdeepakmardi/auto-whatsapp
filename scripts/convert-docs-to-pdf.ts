import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { marked } from "marked";

const CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const BASE_DIR = path.resolve(__dirname, "../docs/training");
const OUTPUT_PDF_DIR = path.resolve(BASE_DIR, "pdf");

if (!fs.existsSync(OUTPUT_PDF_DIR)) {
  fs.mkdirSync(OUTPUT_PDF_DIR, { recursive: true });
}

// Professional Print & PDF CSS
const STYLES = `
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>{{TITLE}}</title>
<style>
  @page {
    size: A4;
    margin: 20mm 18mm 20mm 18mm;
    @bottom-center {
      content: counter(page);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      font-size: 9pt;
      color: #64748b;
    }
  }

  *, *::before, *::after {
    box-sizing: border-box;
  }

  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    color: #1e293b;
    line-height: 1.6;
    font-size: 10.5pt;
    background: #ffffff;
    margin: 0;
    padding: 0;
  }

  /* Header banner */
  .doc-header {
    border-bottom: 2px solid #2563eb;
    padding-bottom: 12px;
    margin-bottom: 24px;
  }

  .brand-badge {
    display: inline-block;
    background: #0f172a;
    color: #38bdf8;
    font-weight: 700;
    font-size: 8.5pt;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 3px 8px;
    border-radius: 4px;
    margin-bottom: 8px;
  }

  h1 {
    color: #0f172a;
    font-size: 20pt;
    font-weight: 800;
    margin: 0 0 10px 0;
    line-height: 1.25;
    letter-spacing: -0.02em;
  }

  h2 {
    color: #1e3a8a;
    font-size: 14pt;
    font-weight: 700;
    margin: 26px 0 10px 0;
    padding-bottom: 6px;
    border-bottom: 1px solid #e2e8f0;
    page-break-after: avoid;
  }

  h3 {
    color: #0f172a;
    font-size: 11.5pt;
    font-weight: 600;
    margin: 18px 0 8px 0;
    page-break-after: avoid;
  }

  p {
    margin: 0 0 12px 0;
  }

  strong {
    color: #0f172a;
  }

  /* Tables */
  table {
    width: 100%;
    border-collapse: collapse;
    margin: 16px 0;
    font-size: 9.5pt;
    page-break-inside: avoid;
  }

  th, td {
    border: 1px solid #cbd5e1;
    padding: 8px 10px;
    text-align: left;
    vertical-align: top;
  }

  th {
    background-color: #f1f5f9;
    color: #0f172a;
    font-weight: 700;
  }

  tr:nth-child(even) td {
    background-color: #f8fafc;
  }

  /* Code & ASCII blocks */
  pre {
    background-color: #0f172a;
    color: #f8fafc;
    padding: 12px 14px;
    border-radius: 6px;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 8.5pt;
    line-height: 1.45;
    overflow-x: auto;
    white-space: pre-wrap;
    word-break: break-word;
    margin: 14px 0;
    page-break-inside: avoid;
    border: 1px solid #334155;
  }

  code {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 9pt;
    background-color: #f1f5f9;
    color: #0f172a;
    padding: 2px 5px;
    border-radius: 4px;
    border: 1px solid #e2e8f0;
  }

  pre code {
    background: transparent;
    color: inherit;
    padding: 0;
    border: none;
    font-size: inherit;
  }

  /* Lists */
  ul, ol {
    margin: 0 0 14px 0;
    padding-left: 20px;
  }

  li {
    margin-bottom: 5px;
  }

  /* Blockquotes / Callouts */
  blockquote {
    margin: 14px 0;
    padding: 10px 14px;
    background: #eff6ff;
    border-left: 4px solid #2563eb;
    color: #1e3a8a;
    font-size: 9.5pt;
    border-radius: 0 6px 6px 0;
    page-break-inside: avoid;
  }

  blockquote p:last-child {
    margin-bottom: 0;
  }

  hr {
    border: none;
    border-top: 1px solid #e2e8f0;
    margin: 20px 0;
  }

  .footer-note {
    margin-top: 30px;
    padding-top: 10px;
    border-top: 1px dashed #cbd5e1;
    font-size: 8pt;
    color: #64748b;
    text-align: right;
  }
</style>
</head>
<body>
  <div class="doc-header">
    <div class="brand-badge">HeirView HQ • Enterprise AI Real Estate Platform</div>
  </div>
  {{CONTENT}}
  <div class="footer-note">
    Confidential & Proprietary • HeirView HQ (https://heirviewhq.com)
  </div>
</body>
</html>
`;

function getAllMarkdownFiles(dir: string, fileList: string[] = []): string[] {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      if (file !== "pdf" && file !== "html") {
        getAllMarkdownFiles(filePath, fileList);
      }
    } else if (file.endsWith(".md")) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

async function convertMarkdownToPdf(mdPath: string) {
  const relPath = path.relative(BASE_DIR, mdPath);
  const baseName = path.basename(mdPath, ".md");
  
  const mdContent = fs.readFileSync(mdPath, "utf-8");
  const htmlContent = marked.parse(mdContent) as string;

  // Extract first title for HTML title tag
  const titleMatch = mdContent.match(/^#\s+(.+)$/m);
  const docTitle = titleMatch ? titleMatch[1] : baseName;

  const fullHtml = STYLES
    .replace("{{TITLE}}", docTitle)
    .replace("{{CONTENT}}", htmlContent);

  const tempHtmlPath = path.join(OUTPUT_PDF_DIR, `${baseName}.html`);
  const outputPdfPath = path.join(OUTPUT_PDF_DIR, `${baseName}.pdf`);

  fs.writeFileSync(tempHtmlPath, fullHtml, "utf-8");

  // Call Google Chrome in headless mode
  const cmd = `"${CHROME_PATH}" --headless --disable-gpu --no-pdf-header-footer --print-to-pdf="${outputPdfPath}" "${tempHtmlPath}"`;
  
  try {
    execSync(cmd, { stdio: "ignore" });
    console.log(`✅ Converted: ${relPath} ➔ pdf/${baseName}.pdf`);
  } catch (error) {
    console.error(`❌ Failed to convert ${relPath}:`, error);
  } finally {
    if (fs.existsSync(tempHtmlPath)) {
      fs.unlinkSync(tempHtmlPath);
    }
  }
}

async function generateCombinedManual(mdFiles: string[]) {
  console.log("\n📦 Generating Master Combined PDF Manual...");
  
  // Sort files logically by track
  const sortedFiles = [...mdFiles].sort((a, b) => {
    if (a.includes("README.md")) return -1;
    if (b.includes("README.md")) return 1;
    return a.localeCompare(b);
  });

  let combinedMarkdown = "";
  for (const file of sortedFiles) {
    const content = fs.readFileSync(file, "utf-8");
    combinedMarkdown += content + "\n\n<div style=\"page-break-after: always;\"></div>\n\n";
  }

  const htmlContent = marked.parse(combinedMarkdown) as string;
  const fullHtml = STYLES
    .replace("{{TITLE}}", "HeirView HQ — Master Training & Operational Manual")
    .replace("{{CONTENT}}", htmlContent);

  const tempHtmlPath = path.join(OUTPUT_PDF_DIR, "Master_Manual.html");
  const outputPdfPath = path.join(OUTPUT_PDF_DIR, "HeirView_HQ_Complete_Training_Manual.pdf");

  fs.writeFileSync(tempHtmlPath, fullHtml, "utf-8");

  const cmd = `"${CHROME_PATH}" --headless --disable-gpu --no-pdf-header-footer --print-to-pdf="${outputPdfPath}" "${tempHtmlPath}"`;
  try {
    execSync(cmd, { stdio: "ignore" });
    console.log(`🌟 Generated Master Manual: pdf/HeirView_HQ_Complete_Training_Manual.pdf`);
  } catch (error) {
    console.error("❌ Failed to generate master manual:", error);
  } finally {
    if (fs.existsSync(tempHtmlPath)) {
      fs.unlinkSync(tempHtmlPath);
    }
  }
}

async function main() {
  console.log("🚀 Starting Markdown to PDF Conversion...");
  console.log(`📂 Source Directory: ${BASE_DIR}`);
  console.log(`📁 PDF Output Directory: ${OUTPUT_PDF_DIR}\n`);

  const mdFiles = getAllMarkdownFiles(BASE_DIR);
  console.log(`Found ${mdFiles.length} markdown training documents to convert.\n`);

  for (const file of mdFiles) {
    await convertMarkdownToPdf(file);
  }

  await generateCombinedManual(mdFiles);

  console.log("\n🎉 All PDF documents successfully generated!");
}

main().catch(console.error);
