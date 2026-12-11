#!/usr/bin/env node
/* global process, console */

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(import.meta.dirname, "..");
const projectName = "backoffice";
const projects = {
  frontend: {
    directory: "mundo-sonoro-frontend",
    provider: "components/i18n/language-provider.tsx",
    sourceDirectories: ["app", "components"],
  },
  backoffice: {
    directory: "mundo-sonoro-backoffice",
    provider: "src/providers/language-provider.tsx",
    sourceDirectories: ["src"],
  },
};

if (!projects[projectName]) {
  console.error("Uso: node scripts/check-i18n.mjs frontend|backoffice");
  process.exit(1);
}

const config = projects[projectName];
const projectDirectory = root;
const providerPath = path.join(projectDirectory, config.provider);
const requireFromProject = createRequire(path.join(projectDirectory, "package.json"));
const ts = requireFromProject("typescript");
const languages = ["es", "en", "pt", "it", "de", "fr"];

function sourceFiles(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (["node_modules", ".next", "dist", "coverage"].includes(entry.name)) return [];
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(fullPath);
    return /\.(ts|tsx)$/.test(entry.name) && !/\.(test|spec)\./.test(entry.name) ? [fullPath] : [];
  });
}

function propertyName(node) {
  if (!node) return null;
  return ts.isIdentifier(node) || ts.isStringLiteral(node) ? node.text : null;
}

function collectDictionaries() {
  const source = fs.readFileSync(providerPath, "utf8");
  const sourceFile = ts.createSourceFile(providerPath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const dictionaries = Object.fromEntries(languages.map((language) => [language, new Set()]));

  function collectObject(language, objectLiteral) {
    if (!dictionaries[language] || !objectLiteral || !ts.isObjectLiteralExpression(objectLiteral)) return;
    for (const property of objectLiteral.properties) {
      const key = propertyName(property.name);
      if (key) dictionaries[language].add(key);
    }
  }

  function visit(node) {
    if (ts.isVariableDeclaration(node)) {
      const variableName = propertyName(node.name);
      if (variableName && dictionaries[variableName]) collectObject(variableName, node.initializer);

      if (node.initializer && ts.isObjectLiteralExpression(node.initializer)) {
        for (const property of node.initializer.properties) {
          const language = propertyName(property.name);
          if (language && dictionaries[language] && ts.isPropertyAssignment(property)) {
            collectObject(language, property.initializer);
          }
        }
      }

      if (variableName === "sharedUiTranslations" && node.initializer && ts.isObjectLiteralExpression(node.initializer)) {
        for (const property of node.initializer.properties) {
          const language = propertyName(property.name);
          if (language && dictionaries[language] && ts.isPropertyAssignment(property)) {
            collectObject(language, property.initializer);
          }
        }
      }
    }

    if (ts.isPropertyAssignment(node)) {
      const language = propertyName(node.name);
      if (language && dictionaries[language]) collectObject(language, node.initializer);
    }

    if (ts.isCallExpression(node) && node.expression.getText(sourceFile) === "Object.assign") {
      const target = node.arguments[0];
      const language = ts.isPropertyAccessExpression(target) ? target.name.text : null;
      if (language && dictionaries[language]) collectObject(language, node.arguments[1]);
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  for (const language of languages) {
    const jsonFile = path.join(projectDirectory, 'src', 'i18n', `${language}.json`);
    if (fs.existsSync(jsonFile)) {
      for (const [key, value] of Object.entries(JSON.parse(fs.readFileSync(jsonFile, 'utf8')))) {
        if (typeof value !== 'string' || !value.trim()) throw new Error(`Traducción vacía: ${language}:${key}`);
        dictionaries[language].add(key);
      }
    }
  }
  return dictionaries;
}

function collectUsage() {
  const usedKeys = new Map();
  const inlineFallbacks = [];
  const hardcodedMessages = [];
  const files = config.sourceDirectories.flatMap((directory) => sourceFiles(path.join(projectDirectory, directory)));

  for (const filePath of files) {
    if (path.resolve(filePath) === path.resolve(providerPath)) continue;
    const source = fs.readFileSync(filePath, "utf8");
    const scriptKind = filePath.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, scriptKind);

    function visit(node) {
      const visibleText = ts.isJsxText(node) ? node.text.trim()
        : ts.isJsxAttribute(node) && ['placeholder', 'title', 'aria-label', 'alt'].includes(node.name.getText(sourceFile))
          && node.initializer && ts.isStringLiteral(node.initializer) ? node.initializer.text : '';
      const properNames = new Set(['Mundo Sonoro', 'Mundo Sonoro Beats', 'YouTube', 'Instagram', 'Twitter / X', 'PayPal']);
      if (/[A-Za-zÀ-ÿ]{3}/.test(visibleText) && !properNames.has(visibleText)
        && !/^([A-Z0-9 /+().:-]+|#[a-z-]+|https?:.*|[\w.+-]+@[\w.-]+|123456)$/.test(visibleText)) {
        const line = sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1;
        hardcodedMessages.push(`${path.relative(root, filePath)}:${line}: ${visibleText}`);
      }
      if (ts.isCallExpression(node) && /^toast\.(error|success|info|warning|message)$/.test(node.expression.getText(sourceFile))) {
        const message = node.arguments[0];
        if (message && (ts.isStringLiteral(message) || ts.isNoSubstitutionTemplateLiteral(message))) {
          const line = sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1;
          hardcodedMessages.push(`${path.relative(root, filePath)}:${line}: ${message.text}`);
        }
      }
      if (ts.isCallExpression(node) && node.expression.getText(sourceFile) === "t") {
        const key = node.arguments[0];
        if (key && ts.isStringLiteral(key)) {
          if (!usedKeys.has(key.text)) usedKeys.set(key.text, []);
          usedKeys.get(key.text).push(filePath);
          if (node.arguments[1] && ts.isStringLiteral(node.arguments[1])) {
            inlineFallbacks.push({ filePath, key: key.text });
          }
        }
      }
      ts.forEachChild(node, visit);
    }

    visit(sourceFile);
  }

  return { usedKeys, inlineFallbacks, hardcodedMessages };
}

const dictionaries = collectDictionaries();
const { usedKeys, inlineFallbacks, hardcodedMessages } = collectUsage();
const errors = hardcodedMessages.map((message) => `Mensaje visible sin t(): ${message}`);

for (const [key, files] of usedKeys) {
  if (!dictionaries.es.has(key)) {
    errors.push(`La clave "${key}" no existe en es (${path.relative(root, files[0])}).`);
  }
}

if (errors.length) {
  console.error("\nErrores de i18n:");
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

const missingByLanguage = Object.fromEntries(
  languages.slice(1).map((language) => [
    language,
    [...usedKeys.keys()].filter((key) => !dictionaries[language].has(key)),
  ]),
);
const missingTotal = Object.values(missingByLanguage).reduce((total, keys) => total + keys.length, 0);

console.log(`i18n OK: ${usedKeys.size} claves usadas y presentes en es.`);
if (missingTotal) {
  console.warn("\nAdvertencias de traducción:");
  for (const [language, keys] of Object.entries(missingByLanguage)) {
    if (keys.length) {
      console.warn(`- ${language}: ${keys.length} clave(s) sin traducción explícita.`);
      if (process.env.I18N_VERBOSE === "1") {
        for (const key of keys) console.warn(`  ${key}`);
      }
    }
  }
}
if (inlineFallbacks.length) {
  console.warn(`- ${inlineFallbacks.length} uso(s) de t() todavía tienen fallback inline; no agregues nuevos.`);
  if (process.env.I18N_VERBOSE === "1") {
    for (const item of inlineFallbacks) {
      console.warn(`  ${path.relative(root, item.filePath)}: ${item.key}`);
    }
  }
}

if ((missingTotal || inlineFallbacks.length)) {
  console.error("\nHay traducciones o fallbacks pendientes que deben resolverse.");
  process.exit(1);
}
