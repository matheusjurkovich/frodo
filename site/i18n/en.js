export default {
    meta: {
        title: 'Frodo: an island at the top of your screen',
        description:
            'Answer Claude Code’s requests and keep an eye on your AI quotas, PRs and music in a pill at the top of the screen. For GNOME 50 and macOS 14.',
    },
    nav: {
        onGithub: 'Frodo on GitHub',
        language: 'Language',
        install: 'Install',
    },
    foot: {
        about: 'Frodo is a dynamic island for GNOME and macOS. It only speaks up when there is something for you to decide.',
        moments: 'Moments',
    },
    ask: {
        moment: 'Request',
        before: 'Claude wants to run',
        after: 'and&nbsp;is just waiting for your answer.',
        label: 'git push, with the {{app.deny}} and {{app.allowOnce}} buttons',
    },
    allowed: {
        before: 'Done.',
        after: 'and&nbsp;you never left the editor.',
    },
    denied: {
        before: 'All right.',
        after: 'The&nbsp;command won’t run.',
    },
    conflict: {
        moment: 'Conflict',
        before: 'Conflict in the PR?',
        after: 'The&nbsp;alert comes to you.',
        label: '{{app.prConflict}}, with the {{app.view}} button',
    },
    music: {
        moment: 'Music',
        before: 'And the soundtrack?',
        after: 'Pause it here, no tab hunting.',
        label: '{{page.track}} playing, with the {{app.pause}} button',
    },
    meeting: {
        moment: 'Meeting',
        before: 'Meeting coming up?',
        after: 'Join right from here.',
        event: 'Team standup',
        label: 'Team standup in 5 min, with the {{app.join}} button',
        opening: 'Opening Team standup',
    },
    quota: {
        moment: 'Quotas',
        before: 'How much more can you ask?',
        after: 'No surprises.',
        label: 'Claude, 38% of the 5-hour window',
    },
    idle: {
        moment: 'Quiet',
        before: 'Nothing to decide?',
        after: 'Just&nbsp;silence.',
        label: '15:02, battery and 38% of the Claude quota',
    },
    ai: {
        title: 'Open it, and it becomes a whole island',
    },
    github: {
        title: 'Conflicts, reviews and CI in one list',
        note: 'Tab on Linux only. On macOS, the pill alerts you and opens the PR in the browser.',
        pr1: 'feat: GitHub tab on the island',
        pr2: 'fix: kanban loses its order on drag',
        pr3: 'feat: request limit per account',
    },
    spotify: {
        title: 'Your music plays inside the island',
        note: 'Tab on Linux only, with your Spotify Premium account.',
        playlist1: 'Focus, no lyrics',
        playlist2: 'Friday deploy',
        playlist3: 'Late-night terminal',
        playlist4: 'Code review',
    },
    general: {
        title: 'And it wears the color of your system',
        accent: 'Accent color',
        network: 'Home',
    },
    install: {
        title: 'One line and the island is yours',
        linux: 'Needs GNOME Shell 50 on Wayland. After the command, log out and back in.',
        macos: 'Needs macOS 14 or newer.',
        download: 'Download Frodo {{page.macos}}',
        afterDownload:
            'and drag it to Applications. macOS blocks the first launch: on 14, right-click it and choose Open; on 15 and later, try to open it, then allow it in System Settings › Privacy &amp; Security.',
        macosLanguage: 'The macOS app is in Brazilian Portuguese only.',
    },
    script: {
        tracks: [
            ['October Nights', 'Example Band'],
            ['Unhurried Coffee', 'Porch Trio'],
            ['Railway Line', 'Backyard Radio'],
        ],
        colors: {
            orange: 'Orange',
            blue: 'Blue',
            teal: 'Teal',
            green: 'Green',
            yellow: 'Yellow',
            red: 'Red',
            pink: 'Pink',
            purple: 'Purple',
            slate: 'Slate',
        },
        selected: 'Selected',
    },
};
