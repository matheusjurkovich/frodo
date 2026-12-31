export default {
    meta: {
        title: 'Frodo: uma ilha no topo da sua tela',
        description:
            'Aprove o que o Claude Code pede, acompanhe suas cotas de IA, seus PRs e sua música numa pílula no topo da tela. Para GNOME 50 e macOS 14.',
    },
    nav: {
        onGithub: 'Frodo no GitHub',
        language: 'Idioma',
        install: 'Instalar',
    },
    foot: {
        about: 'O Frodo é uma dynamic island para o GNOME e o macOS. Só fala quando há algo para você decidir.',
        moments: 'Momentos',
    },
    ask: {
        moment: 'Pedido',
        before: 'O Claude quer rodar',
        after: 'e&nbsp;espera só a sua resposta.',
        label: 'git push, com os botões {{app.deny}} e {{app.allowOnce}}',
    },
    allowed: {
        before: 'Feito.',
        after: 'e&nbsp;você nem saiu do editor.',
    },
    denied: {
        before: 'Tudo bem.',
        after: 'O&nbsp;comando não roda.',
    },
    conflict: {
        moment: 'Conflito',
        before: 'Conflito no PR?',
        after: 'O&nbsp;aviso vem até você.',
        label: '{{app.prConflict}}, com o botão {{app.view}}',
    },
    music: {
        moment: 'Música',
        before: 'E a trilha sonora?',
        after: 'Pausa aqui, sem caçar a aba.',
        label: '{{page.track}} tocando, com o botão de pausar',
    },
    meeting: {
        moment: 'Reunião',
        before: 'Reunião chegando?',
        after: 'e&nbsp;você entra daqui mesmo.',
        event: 'Daily do time',
        label: 'Daily do time em 5 min, com o botão {{app.join}}',
        opening: 'Abrindo a Daily do time',
    },
    quota: {
        moment: 'Cotas',
        before: 'Quanto ainda dá para pedir?',
        after: 'e&nbsp;sem surpresa.',
        label: 'Claude, 38% da janela de 5 horas',
    },
    idle: {
        moment: 'Silêncio',
        before: 'Nada para decidir?',
        after: 'e&nbsp;silêncio.',
        label: '15:02, bateria e 38% da cota do Claude',
    },
    ai: {
        title: 'Aberta, ela vira uma ilha inteira',
    },
    github: {
        title: 'Conflito, revisão e CI numa lista só',
        note: 'Aba só no Linux. No macOS, a pílula avisa e abre o PR no navegador.',
        pr1: 'feat: aba do GitHub na ilha',
        pr2: 'fix: kanban perde a ordem ao arrastar',
        pr3: 'feat: limite de requisições por conta',
    },
    spotify: {
        title: 'Sua música toca de dentro dela',
        note: 'Aba só no Linux, com a sua conta Spotify Premium.',
        playlist1: 'Foco sem letra',
        playlist2: 'Sexta de deploy',
        playlist3: 'Madrugada no terminal',
        playlist4: 'Code review',
    },
    general: {
        title: 'E ela veste a cor do seu sistema',
        accent: 'Cor de destaque',
        network: 'Casa',
    },
    install: {
        title: 'Uma linha e a ilha é sua',
        linux: 'Precisa do GNOME Shell 50 no Wayland. Depois do comando, saia e entre na sessão.',
        macos: 'Precisa do macOS 14 ou mais novo.',
        download: 'Baixe o Frodo {{page.macos}}',
        afterDownload:
            'e arraste para Aplicativos. O macOS bloqueia a primeira abertura: no 14, clique com o botão direito e escolha Abrir; do 15 em diante, tente abrir e depois libere em Ajustes do Sistema › Privacidade e Segurança.',
        macosLanguage: '',
    },
    script: {
        tracks: [
            ['Noites de Outubro', 'Banda Exemplo'],
            ['Café sem Pressa', 'Trio Varanda'],
            ['Linha do Trem', 'Rádio Quintal'],
        ],
        colors: {
            orange: 'Laranja',
            blue: 'Azul',
            teal: 'Turquesa',
            green: 'Verde',
            yellow: 'Amarelo',
            red: 'Vermelho',
            pink: 'Rosa',
            purple: 'Roxo',
            slate: 'Ardósia',
        },
        selected: 'Selecionado',
    },
};
