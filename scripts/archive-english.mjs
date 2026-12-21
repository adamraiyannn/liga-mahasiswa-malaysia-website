import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const target = 'data/english-original.json';
if (existsSync(target)) throw new Error('Original English archive already exists; refusing to replace it.');
const dictionary = {};
const normalize = value => value.replace(/\s+/g, ' ').trim();
const add = (my, en) => { if (my && en) dictionary[normalize(my)] = en; };
const preferences = ts.createSourceFile('preferences.ts', readFileSync('src/preferences.ts', 'utf8'), ts.ScriptTarget.Latest, true);
for (const statement of preferences.statements) {
  if (!ts.isVariableStatement(statement)) continue;
  for (const declaration of statement.declarationList.declarations) {
    if (declaration.name.getText(preferences) !== 'translations') continue;
    Object.assign(dictionary, vm.runInNewContext(`(${declaration.initializer.getText(preferences)})`));
  }
}
for (const file of ['src/aksi-data.ts', 'src/history.ts']) {
  const context = vm.createContext({ exports: {}, require: () => ({}) });
  vm.runInContext(ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, context);
  for (const category of context.exports.aksiCategories || []) {
    add(...category.title);
    for (const item of category.items) { add(...item.title); add(...item.text); }
  }
  for (const section of context.exports.historySections || []) { add(...section.title); add(...section.text); }
}
for (const file of ['utama/index.html']) {
  for (const match of readFileSync(file, 'utf8').matchAll(/data-title-my="([^"]*)" data-title-en="([^"]*)"/g)) add(match[1], match[2]);
}
writeFileSync(target, JSON.stringify(dictionary, null, 2) + '\n');
console.log(`Archived ${Object.keys(dictionary).length} original English translations without modifying their source.`);
