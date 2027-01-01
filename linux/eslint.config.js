import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

const pure = {
    regex: '^(gi|resource)://',
    allowTypeImports: true,
    message: 'Regra pura não fala com o GNOME; isso vai para um *-service.ts.',
};
const above = (...layers) => ({regex: `(^|/)(${layers.join('|')})/`, message: `Esta camada não importa ${layers.join(', ')}.`});
const sibling = (layer, message) => ({regex: `^\\.\\./[^.]|(^|/)${layer}/`, message});
const restrict = (files, patterns, ignores = []) => ({
    files,
    ignores,
    rules: {'@typescript-eslint/no-restricted-imports': ['error', {patterns}]},
});
const noUi = {regex: '(^|/)shared/ui/', message: 'Feature não importa componente St.'};
const otherFeature = sibling('features', 'Feature não importa outra feature; o que é comum vai para shared/.');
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
const looseText = 'Texto de UI mora nos catálogos de src/shared/i18n/.';
const inCatalog = [
    [`Literal[value=/${letters}/]`, looseText],
    [`TemplateElement[value.raw=/${letters}/]`, looseText],
];
const constantHere = [constant, 'Constante do módulo vai para <módulo>.const.ts.'];
const typeHere = [typeDeclaration, 'Tipo do módulo vai para <módulo>.types.ts.'];
const pacedEase = [
    "CallExpression[callee.property.name=/^ease(_property)?$/]:not(:has(> CallExpression.arguments[callee.name='paced']))",
    'Animação passa por paced() (shared/ui/motion-scale.ts), que segue o "Movimento reduzido" do GNOME.',
];
const asyncRead = [
    "MemberExpression[property.name='file_get_contents']",
    'Arquivo se lê com readTextFile (shared/files.ts); o extensions.gnome.org aponta leitura síncrona.',
];
const constFile = [
    [typeDeclaration, 'Tipo vai para <módulo>.types.ts.'],
    [behavior, '<módulo>.const.ts só guarda constantes.'],
];

const noComments = {
    plugins: {
        frodo: {
            rules: {
                'no-comments': {
                    meta: {type: 'suggestion', schema: [], messages: {comment: 'Sem comentário no código; explique no PR ou no chat.'}},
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
    restrict(['src/tabs/**/*.ts'], [above('pill', 'app'), sibling('tabs', 'Aba não importa outra aba.')]),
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
        ['ImportDeclaration[source.value=/i18n\\u002Fi18n/]', 'Constante é avaliada antes do idioma; leia t onde o texto aparece.'],
        ...inCatalog,
    ),
    syntax(['src/shared/i18n/*.const.ts'], [], ...constFile),
    syntax(['src/**/*.types.ts'], [], [variable, '<módulo>.types.ts só guarda tipos.'], [behavior, '<módulo>.types.ts só guarda tipos.']),
    {files: ['**/*.ts'], ...noComments},
    prettier,
);
