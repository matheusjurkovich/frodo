import {existsSync, readFileSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import process, {stderr, stdout, argv} from 'node:process';
import {fileURLToPath} from 'node:url';

const TRANSLATED = '.pt-BR.md';
const ADRS = 'docs/adr';

const root = argv[2] ?? fileURLToPath(import.meta.resolve('../..'));
const english = name => name.replace(TRANSLATED, '.md');
const adrs = readdirSync(join(root, ADRS))
    .filter(name => name.endsWith('.md'))
    .map(name => `${ADRS}/${english(name)}`);
const docs = [
    'README.md',
    'linux/README.md',
    'macos/README.md',
    'linux/CONTRIBUTING.md',
    'GLOSSARY.md',
    'DESIGN.md',
    'PRODUCT.md',
    ...new Set(adrs),
];

const count = name => {
    const text = readFileSync(join(root, name), 'utf8');
    const blocks = /^[ \t>]*(?:(?:[-*+]|\d+\.)[ \t]+)?(`{3,}|~{3,})[^`\n]*\n[\s\S]*?^[ \t>]*\1[`~]*[ \t]*$/gm;
    const prose = text.replace(blocks, '').replace(/`[^`\n]+`/g, '');
    return {
        headings: prose.match(/^#{1,6} /gm)?.length ?? 0,
        'code blocks': text.match(blocks)?.length ?? 0,
        images: prose.match(/!\[|<img\s/g)?.length ?? 0,
    };
};

const problems = docs.flatMap(doc => {
    const pair = doc.replace(/\.md$/, TRANSLATED);
    const missing = [doc, pair].filter(name => !existsSync(join(root, name)));
    if (missing.length > 0) return missing.map(name => `${name} is missing`);
    const translated = count(pair);
    return Object.entries(count(doc))
        .filter(([part, total]) => total !== translated[part])
        .map(([part, total]) => `${doc} has ${total} ${part}, ${pair} has ${translated[part]}`);
});

if (problems.length > 0) {
    stderr.write(`Docs that differ between English and Portuguese:\n${problems.join('\n')}\n`);
    process.exitCode = 1;
} else {
    stdout.write('doc-pairs: ok\n');
}
