import fs from "fs";
import path from "path";
import { Project, Node } from "ts-morph";

const ROOT = process.cwd();
const MARKUP = path.join(ROOT, "/src/markdown");
const OUTPUT = path.join(ROOT, "README.md");

const TAG_MAP = {
  h1: (t) => `# ${t}\n\n`,
  h2: (t) => `## ${t}\n\n`,
  h3: (t) => `### ${t}\n\n`,
  p: (t) => `${t}\n\n`,
  li: (t) => `- ${t}\n`,
};

function extractText(node) {
  if (Node.isJsxText(node)) {
    return node.getText().trim();
  }

  if (Node.isJsxExpression(node)) {
    return node.getExpression()?.getText() ?? "";
  }

  return node.getChildren().map(extractText).join(" ").replace(/\s+/g, " ").trim();
}

function tsxToMarkdown(filePath) {
  const project = new Project();
  const source = project.addSourceFileAtPath(filePath);

  let output = "";
  let listBuffer = "";

  source.forEachDescendant((node) => {
    if (Node.isJsxElement(node)) {
      const tag = node.getOpeningElement().getTagNameNode().getText();

      const text = extractText(node);

      if (tag === "li") {
        listBuffer += TAG_MAP.li(text);
        return;
      }

      if (listBuffer) {
        output += listBuffer + "\n";
        listBuffer = "";
      }

      const formatter = TAG_MAP[tag];
      if (formatter && text) {
        output += formatter(text);
      }
    }
  });

  if (listBuffer) {
    output += listBuffer + "\n";
  }

  return output.trim();
}

function build() {
  const banner = `<!--
⚠️ THIS FILE IS AUTO-GENERATED.
DO NOT EDIT DIRECTLY.
Source: content/*.tsx
-->

`;

  console.log("building .md");

  const readme = tsxToMarkdown(path.join(MARKUP, "Readme.tsx"));

  const contributing = tsxToMarkdown(path.join(MARKUP, "Contributing.tsx"));

  const finalOutput = banner + readme + "\n\n---\n\n" + contributing + "\n";

  fs.writeFileSync(OUTPUT, finalOutput);
  console.log("✅ README.md generated");
}

build();
