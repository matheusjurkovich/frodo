export default {
    meta: {
        title: 'Frodo\u00a0: un îlot en haut de votre écran',
        description:
            'Répondez aux demandes de Claude Code et suivez vos quotas d’IA, vos PR et votre musique dans une pastille en haut de l’écran. Pour GNOME 50 et macOS 14.',
    },
    nav: {
        onGithub: 'Frodo sur GitHub',
        language: 'Langue',
        install: 'Installer',
    },
    foot: {
        about: 'Frodo est un îlot dynamique pour GNOME et macOS. Il ne se manifeste que lorsque vous avez quelque chose à décider.',
        moments: 'Scènes',
    },
    ask: {
        moment: 'Demande',
        before: 'Claude veut exécuter',
        after: 'et&nbsp;n’attend que votre réponse.',
        label: 'git push, avec les boutons {{app.deny}} et {{app.allowOnce}}',
    },
    allowed: {
        before: 'C’est fait.',
        after: 'Sans quitter votre éditeur.',
    },
    denied: {
        before: 'D’accord.',
        after: 'La&nbsp;commande ne sera pas exécutée.',
    },
    conflict: {
        moment: 'Conflit',
        before: 'Un conflit dans la PR&nbsp;?',
        after: 'L’alerte vient à&nbsp;vous.',
        label: '{{app.prConflict}}, avec le bouton {{app.view}}',
    },
    music: {
        moment: 'Musique',
        before: 'Et la bande-son&nbsp;?',
        after: 'Mettez-la en pause ici, sans chercher l’onglet.',
        label: '{{page.track}} en cours de lecture, avec le bouton {{app.pause}}',
    },
    meeting: {
        moment: 'Réunion',
        before: 'Une réunion arrive&nbsp;?',
        after: 'Rejoignez-la directement ici.',
        event: 'Point d’équipe',
        label: 'Point d’équipe dans 5 min, avec le bouton {{app.join}}',
        opening: 'Ouverture du point d’équipe',
    },
    quota: {
        moment: 'Quotas',
        before: 'Combien vous reste-t-il&nbsp;?',
        after: 'Sans surprise.',
        label: 'Claude, 38% de la fenêtre de 5 heures',
    },
    idle: {
        moment: 'Silence',
        before: 'Rien à décider&nbsp;?',
        after: 'Alors, silence.',
        label: '15:02, batterie et 38% du quota de Claude',
    },
    ai: {
        title: 'Ouverte, la pastille devient un îlot entier',
    },
    github: {
        title: 'Conflits, revues et CI dans une seule liste',
        note: 'Onglet disponible sous Linux uniquement. Sous macOS, la pastille vous alerte et ouvre la PR dans le navigateur.',
        pr1: 'feat: onglet GitHub dans l’îlot',
        pr2: 'fix: le kanban perd son ordre au glisser-déposer',
        pr3: 'feat: limite de requêtes par compte',
    },
    spotify: {
        title: 'Votre musique joue depuis l’îlot',
        note: 'Onglet disponible sous Linux uniquement, avec votre compte Spotify Premium.',
        playlist1: 'Concentration sans paroles',
        playlist2: 'Déploiement du vendredi',
        playlist3: 'Nuit au terminal',
        playlist4: 'Revue de code',
    },
    general: {
        title: 'Et il prend la couleur de votre système',
        accent: 'Couleur d’accent',
        network: 'Maison',
    },
    install: {
        title: 'Une ligne et l’îlot est à vous',
        linux: 'Nécessite GNOME Shell 50 sous Wayland. Après la commande, fermez votre session et rouvrez-la.',
        macos: 'Nécessite macOS 14 ou une version ultérieure.',
        download: 'Téléchargez Frodo {{page.macos}}',
        afterDownload:
            'et glissez-le dans Applications. macOS bloque la première ouverture&nbsp;: sous macOS 14, faites un clic droit et choisissez Ouvrir&nbsp;; à partir de macOS 15, essayez de l’ouvrir, puis autorisez-le dans Réglages Système › Confidentialité et sécurité.',
        macosLanguage: 'L’app macOS n’existe qu’en portugais du Brésil.',
    },
    script: {
        tracks: [
            ['Nuits d’octobre', 'Groupe Exemple'],
            ['Café sans hâte', 'Trio Véranda'],
            ['Le long des rails', 'Radio Arrière-cour'],
        ],
        colors: {
            orange: 'Orange',
            blue: 'Bleu',
            teal: 'Turquoise',
            green: 'Vert',
            yellow: 'Jaune',
            red: 'Rouge',
            pink: 'Rose',
            purple: 'Violet',
            slate: 'Ardoise',
        },
        selected: 'Sélectionné',
    },
};
