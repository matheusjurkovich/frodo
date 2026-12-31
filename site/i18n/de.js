export default {
    meta: {
        title: 'Frodo: eine Insel oben auf Ihrem Bildschirm',
        description:
            'Beantworten Sie Anfragen von Claude Code und behalten Sie KI-Kontingente, PRs und Musik im Blick: in einer Pille oben auf dem Bildschirm. Für GNOME 50 und macOS 14.',
    },
    nav: {
        onGithub: 'Frodo auf GitHub',
        language: 'Sprache',
        install: 'Installieren',
    },
    foot: {
        about: 'Frodo ist eine Dynamic Island für GNOME und macOS. Sie meldet sich nur, wenn Sie etwas entscheiden müssen.',
        moments: 'Szenen',
    },
    ask: {
        moment: 'Anfrage',
        before: 'Claude möchte',
        after: 'ausführen und wartet nur auf&nbsp;Sie.',
        label: 'git push, mit den Schaltflächen {{app.deny}} und {{app.allowOnce}}',
    },
    allowed: {
        before: 'Erledigt.',
        after: 'Ganz ohne den Editor zu verlassen.',
    },
    denied: {
        before: 'In Ordnung.',
        after: 'Der&nbsp;Befehl wird nicht ausgeführt.',
    },
    conflict: {
        moment: 'Konflikt',
        before: 'Konflikt im PR?',
        after: 'Die&nbsp;Meldung kommt zu&nbsp;Ihnen.',
        label: '{{app.prConflict}}, mit der Schaltfläche {{app.view}}',
    },
    music: {
        moment: 'Musik',
        before: 'Und der Soundtrack?',
        after: 'Hier pausieren, ohne den Tab zu suchen.',
        label: '{{page.track}} läuft, mit der Schaltfläche {{app.pause}}',
    },
    meeting: {
        moment: 'Termin',
        before: 'Gleich ein Termin?',
        after: 'Direkt von hier beitreten.',
        event: 'Team-Daily',
        label: 'Team-Daily in 5 Minuten, mit der Schaltfläche {{app.join}}',
        opening: 'Team-Daily wird geöffnet',
    },
    quota: {
        moment: 'Kontingent',
        before: 'Wie viel geht noch?',
        after: 'Ganz ohne Überraschung.',
        label: 'Claude, 38% des 5-Stunden-Fensters',
    },
    idle: {
        moment: 'Ruhe',
        before: 'Nichts zu entscheiden?',
        after: 'Dann ist Ruhe.',
        label: '15:02, Akku und 38% des Claude-Kontingents',
    },
    ai: {
        title: 'Aus der Pille wird eine ganze Insel',
    },
    github: {
        title: 'Konflikte, Reviews und CI in einer Liste',
        note: 'Diesen Tab gibt es nur unter Linux. Unter macOS meldet sich die Pille und öffnet den PR im Browser.',
        pr1: 'feat: GitHub-Tab auf der Insel',
        pr2: 'fix: Kanban verliert beim Ziehen die Reihenfolge',
        pr3: 'feat: Anfragelimit pro Konto',
    },
    spotify: {
        title: 'Ihre Musik spielt direkt in der Insel',
        note: 'Diesen Tab gibt es nur unter Linux, mit Ihrem Spotify-Premium-Konto.',
        playlist1: 'Fokus ohne Text',
        playlist2: 'Freitags-Deploy',
        playlist3: 'Nachts im Terminal',
        playlist4: 'Code-Review',
    },
    general: {
        title: 'Und sie trägt die Farbe Ihres Systems',
        accent: 'Akzentfarbe',
        network: 'Zuhause',
    },
    install: {
        title: 'Eine Zeile, und die Insel gehört Ihnen',
        linux: 'Benötigt GNOME Shell 50 unter Wayland. Melden Sie sich nach dem Befehl ab und wieder an.',
        macos: 'Benötigt macOS 14 oder neuer.',
        download: 'Laden Sie Frodo {{page.macos}} herunter',
        afterDownload:
            'und ziehen Sie es in den Ordner Programme. macOS blockiert den ersten Start: Unter macOS 14 klicken Sie mit der rechten Maustaste darauf und wählen Öffnen; ab macOS 15 versuchen Sie, es zu öffnen, und erlauben es dann unter Systemeinstellungen › Datenschutz &amp; Sicherheit.',
        macosLanguage: 'Die macOS-App gibt es nur in brasilianischem Portugiesisch.',
    },
    script: {
        tracks: [
            ['Oktobernächte', 'Beispielband'],
            ['Kaffee ohne Eile', 'Trio Veranda'],
            ['Am Bahndamm', 'Radio Hinterhof'],
        ],
        colors: {
            orange: 'Orange',
            blue: 'Blau',
            teal: 'Türkis',
            green: 'Grün',
            yellow: 'Gelb',
            red: 'Rot',
            pink: 'Rosa',
            purple: 'Lila',
            slate: 'Schiefer',
        },
        selected: 'Ausgewählt',
    },
};
