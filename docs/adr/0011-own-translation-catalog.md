# Translations live in our own typed catalog, not in gettext

[Português](0011-own-translation-catalog.pt-BR.md)

The text Frodo writes in the Linux UI lives in `linux/src/shared/i18n/`, one TypeScript file per language; only names and terms written the same in every language (Spotify, Client ID, CPU) stay in the code. The type of the catalog comes from `en.ts`, so a text missing in any language does not compile. Plain text is a string; a sentence with a number or a name is a function, and each language builds the whole sentence in its own order, with its own plural and gender. The exception is the `native` group, whose phrases are strings that keep GNOME's `%d` and `%s`. The code reads `t`, the current catalog, at the moment the text is shown, which lets the language change on the spot, without leaving the session.

## Considered Options

- **The English sentence as the key:** more direct to read in the code, but the same English word asks for different translations ("None" is "Nenhum" or "Nenhuma" in Portuguese) and plurals become a special case.
- **`.po` files with gettext:** a format translators know, but GNOME's gettext follows the language of the whole session. Changing only Frodo would need a reader of our own, and a missing text would show up only with the extension running.

## Consequences

- Each text needs a name, and whoever translates edits a `.ts`; translation platforms that work with `.po` do not read it.
- The compiler does not see a translation left in English, or text written outside the catalog. `catalogs.spec.ts` covers the first; ESLint covers the second when the text has an accented, Japanese or Korean letter. Loose English text is left to review.
- A module constant cannot hold text, because it is evaluated before the language is known, and a service stores the reason or a function instead of the finished sentence.
- The site reads the pill and island texts from the same catalog (`site/app-texts.js`).
- gettext is still used for one thing: asking GNOME for its translation of a known phrase, to find the label to swap in a borrowed control (ADR-0004).
