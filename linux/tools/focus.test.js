import {readFileSync} from 'node:fs';
import process, {stderr, stdout, argv} from 'node:process';
import {fileURLToPath} from 'node:url';

const css = readFileSync(argv[2] ?? fileURLToPath(import.meta.resolve('../stylesheet.css')), 'utf8');
const rules = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].flatMap(([, selectors, body]) =>
    selectors.split(',').map(selector => ({selector: selector.trim().replace(/\s+/g, ' '), body})),
);
const painted = new Set(rules.filter(({body}) => /background-color:(?!\s*transparent)/.test(body)).map(({selector}) => selector));
const variants = [...new Set(rules.map(({selector}) => selector))].filter(selector =>
    /^\.frodo-button-(?!icon$|content$)[a-z-]+$/.test(selector),
);

const invisible = rules
    .filter(({selector, body}) => selector.endsWith(':focus') && /box-shadow:\s*inset/.test(body))
    .map(({selector}) => selector.slice(0, -':focus'.length))
    .flatMap(base => (base === '.frodo-button' ? variants : [base]))
    .filter(base => !painted.has(base) && !painted.has(`${base}:focus`));

if (invisible.length > 0) {
    stderr.write(
        `Focus ring without a background (St does not draw an inner shadow on a transparent background):\n${[...new Set(invisible)].join('\n')}\n`,
    );
    process.exitCode = 1;
} else {
    stdout.write('focus: ok\n');
}
