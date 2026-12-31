export const LANGUAGES = [
    {code: 'en', name: 'English', folder: '', locale: 'en', region: 'en_US'},
    {code: 'pt', name: 'Português', folder: 'pt/', locale: 'pt-BR', region: 'pt_BR'},
    {code: 'es', name: 'Español', folder: 'es/', locale: 'es', region: 'es_ES'},
    {code: 'ja', name: '日本語', folder: 'ja/', locale: 'ja', region: 'ja_JP'},
    {code: 'de', name: 'Deutsch', folder: 'de/', locale: 'de', region: 'de_DE'},
    {code: 'fr', name: 'Français', folder: 'fr/', locale: 'fr', region: 'fr_FR'},
    {code: 'ko', name: '한국어', folder: 'ko/', locale: 'ko', region: 'ko_KR'},
];

export function chooseLanguage(saved, preferred, known) {
    if (known.includes(saved)) return saved;
    return preferred.map(tag => tag.slice(0, 2).toLowerCase()).find(code => known.includes(code)) ?? known[0];
}
