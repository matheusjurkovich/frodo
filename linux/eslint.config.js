import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

const pure = {
    regex: '^(gi|resource)://',
    allowTypeImports: true,
    message: 'A pure rule does not talk to GNOME; that goes in a *-service.ts.',
};
const above = (...layers) => ({regex: `(^|/)(${layers.join('|')})/`, message: `This layer does not import ${layers.join(', ')}.`});
const sibling = (layer, message) => ({regex: `^\\.\\./[^.]|(^|/)${layer}/`, message});
const restrict = (files, patterns, ignores = []) => ({
    files,
    ignores,
    rules: {'@typescript-eslint/no-restricted-imports': ['error', {patterns}]},
});
const noUi = {regex: '(^|/)shared/ui/', message: 'A feature does not import an St component.'};
const otherFeature = sibling('features', 'A feature does not import another feature; what they share goes in shared/.');
const topLevel = selector => `:matches(Program, Program > ExportNamedDeclaration) > ${selector}`;
const constant = topLevel("VariableDeclaration[kind='const'] > VariableDeclarator > Identifier.id[name=/^[A-Z][A-Z0-9_]*$/]");
const typeDeclaration = topLevel(':matches(TSInterfaceDeclaration, TSTypeAliasDeclaration, TSEnumDeclaration)');
const behavior = topLevel(':matches(FunctionDeclaration, ClassDeclaration)');
const variable = topLevel('VariableDeclaration');
const syntax = (files, ignores, ...rules) => ({
    files,
    ignores,
    rules: {'no-restricted-syntax': ['error', ...rules.map(([selector, message]) => ({selector, message}))]},
});

const letters = '[À-ÖØ-öø-ÿ\\u3040-\\u30ff\\u4e00-\\u9fff\\uac00-\\ud7af]';
const looseText = 'UI text lives in the catalogs of src/shared/i18n/.';
const inCatalog = [
    [`Literal[value=/${letters}/]`, looseText],
    [`TemplateElement[value.raw=/${letters}/]`, looseText],
];
const constantHere = [constant, 'A module constant goes in <module>.const.ts.'];
const typeHere = [typeDeclaration, 'A module type goes in <module>.types.ts.'];
const pacedEase = [
    "CallExpression[callee.property.name=/^ease(_property)?$/]:not(:has(> CallExpression.arguments[callee.name='paced']))",
    'Animation goes through paced() (shared/ui/motion-scale.ts), which follows GNOME\'s "Reduced Motion".',
];
const asyncRead = [
    "MemberExpression[property.name='file_get_contents']",
    'Files are read with readTextFile (shared/files.ts); extensions.gnome.org flags synchronous reads.',
];
const constFile = [
    [typeDeclaration, 'A type goes in <module>.types.ts.'],
    [behavior, '<module>.const.ts holds only constants.'],
];

const noComments = {
    plugins: {
        frodo: {
            rules: {
                'no-comments': {
                    meta: {
                        type: 'suggestion',
                        schema: [],
                        messages: {comment: 'No comments in the code; explain it in the PR or in the chat.'},
                    },
                    create: context => ({
                        Program() {
                            for (const comment of context.sourceCode.getAllComments()) {
                                if (/^\s*(eslint-|@ts-|unlock-dialog )/.test(comment.value) || comment.value.startsWith('/')) continue;
                                context.report({loc: comment.loc, messageId: 'comment'});
                            }
                        },
                    }),
                },
            },
        },
    },
    rules: {'frodo/no-comments': 'error'},
};

export default tseslint.config(
    {ignores: ['dist/', '.build/', 'node_modules/', '.superpowers/']},
    js.configs.recommended,
    tseslint.configs.strictTypeChecked,
    tseslint.configs.stylisticTypeChecked,
    {
        languageOptions: {
            parserOptions: {
                projectService: true,
                tsconfigRootDir: import.meta.dirname,
            },
        },
        rules: {
            '@typescript-eslint/explicit-function-return-type': ['error', {allowExpressions: true}],
            '@typescript-eslint/explicit-member-accessibility': ['error', {accessibility: 'no-public'}],
            '@typescript-eslint/consistent-type-imports': 'error',
            '@typescript-eslint/restrict-template-expressions': ['error', {allowNumber: true}],
            eqeqeq: 'error',
            'no-console': 'error',
        },
    },
    {
        files: ['**/*.js'],
        extends: [tseslint.configs.disableTypeChecked],
        rules: {'@typescript-eslint/explicit-function-return-type': 'off'},
    },
    {
        files: ['tools/**/*.js'],
        languageOptions: {globals: {global: 'readonly', ARGV: 'readonly'}},
    },
    restrict(['src/shared/**/*.ts'], [above('settings', 'features', 'pill', 'tabs', 'app')]),
    restrict(['src/settings/**/*.ts'], [above('features', 'pill', 'tabs', 'app'), pure], ['src/settings/**/*.spec.ts']),
    restrict(
        ['src/features/**/*.ts'],
        [above('pill', 'tabs', 'app'), noUi, otherFeature, pure],
        ['src/features/**/*-service.ts', 'src/features/**/*-client.ts', 'src/features/**/*.spec.ts'],
    ),
    restrict(['src/features/**/*-service.ts', 'src/features/**/*-client.ts'], [above('pill', 'tabs', 'app'), noUi, otherFeature]),
    restrict(['src/pill/**/*.ts'], [above('tabs', 'app')]),
    restrict(['src/tabs/**/*.ts'], [above('pill', 'app'), sibling('tabs', 'A tab does not import another tab.')]),
    syntax(
        ['src/**/*.ts'],
        ['src/shared/i18n/**', 'src/**/*.const.ts', 'src/**/*.types.ts', 'src/**/*.spec.ts', 'src/**/*.d.ts'],
        constantHere,
        typeHere,
        pacedEase,
        asyncRead,
        ...inCatalog,
    ),
    syntax(['src/shared/i18n/*.ts'], ['src/**/*.const.ts', 'src/**/*.types.ts', 'src/**/*.spec.ts'], constantHere, typeHere),
    syntax(
        ['src/**/*.const.ts'],
        ['src/shared/i18n/**'],
        ...constFile,
        [
            'ImportDeclaration[source.value=/i18n\\u002Fi18n/]',
            'A constant is evaluated before the language is known; read t where the text is shown.',
        ],
        ...inCatalog,
    ),
    syntax(['src/shared/i18n/*.const.ts'], [], ...constFile),
    syntax(['src/**/*.types.ts'], [], [variable, '<module>.types.ts holds only types.'], [behavior, '<module>.types.ts holds only types.']),
    {files: ['**/*.ts'], ...noComments},
    prettier,
);
