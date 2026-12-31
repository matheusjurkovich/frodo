export default {
    meta: {
        title: 'Frodo: una isla en lo alto de tu pantalla',
        description:
            'Responde a lo que pide Claude Code y sigue tus cuotas de IA, tus PR y tu música en una píldora en lo alto de la pantalla. Para GNOME 50 y macOS 14.',
    },
    nav: {
        onGithub: 'Frodo en GitHub',
        language: 'Idioma',
        install: 'Instalar',
    },
    foot: {
        about: 'Frodo es una dynamic island para GNOME y macOS. Solo habla cuando hay algo que debes decidir.',
        moments: 'Momentos',
    },
    ask: {
        moment: 'Solicitud',
        before: 'Claude quiere ejecutar',
        after: 'y&nbsp;solo espera tu respuesta.',
        label: 'git push, con los botones {{app.deny}} y {{app.allowOnce}}',
    },
    allowed: {
        before: 'Hecho.',
        after: 'y&nbsp;ni saliste del editor.',
    },
    denied: {
        before: 'Está bien.',
        after: 'El&nbsp;comando no se ejecuta.',
    },
    conflict: {
        moment: 'Conflicto',
        before: '¿Conflicto en el PR?',
        after: 'El&nbsp;aviso viene a&nbsp;ti.',
        label: '{{app.prConflict}}, con el botón {{app.view}}',
    },
    music: {
        moment: 'Música',
        before: '¿Y la banda sonora?',
        after: 'Pausa aquí, sin buscar la pestaña.',
        label: '{{page.track}} sonando, con el botón {{app.pause}}',
    },
    meeting: {
        moment: 'Reunión',
        before: '¿Reunión a la vista?',
        after: 'Entra desde aquí mismo.',
        event: 'Daily del equipo',
        label: 'Daily del equipo en 5 min, con el botón {{app.join}}',
        opening: 'Abriendo la daily del equipo',
    },
    quota: {
        moment: 'Cuotas',
        before: '¿Cuánto más puedes pedir?',
        after: 'Sin sorpresas.',
        label: 'Claude, 38% de la ventana de 5 horas',
    },
    idle: {
        moment: 'Silencio',
        before: '¿Nada que decidir?',
        after: 'Entonces, silencio.',
        label: '15:02, batería y 38% de la cuota de Claude',
    },
    ai: {
        title: 'Abierta, se convierte en una isla entera',
    },
    github: {
        title: 'Conflictos, revisiones y CI en una sola lista',
        note: 'Pestaña solo en Linux. En macOS, la píldora avisa y abre el PR en el navegador.',
        pr1: 'feat: pestaña de GitHub en la isla',
        pr2: 'fix: el kanban pierde el orden al arrastrar',
        pr3: 'feat: límite de solicitudes por cuenta',
    },
    spotify: {
        title: 'Tu música suena desde dentro',
        note: 'Pestaña solo en Linux, con tu cuenta de Spotify Premium.',
        playlist1: 'Foco sin letra',
        playlist2: 'Viernes de deploy',
        playlist3: 'Madrugada en la terminal',
        playlist4: 'Code review',
    },
    general: {
        title: 'Y se viste del color de tu sistema',
        accent: 'Color de énfasis',
        network: 'Casa',
    },
    install: {
        title: 'Una línea y la isla es tuya',
        linux: 'Necesita GNOME Shell 50 en Wayland. Después del comando, cierra la sesión y vuelve a entrar.',
        macos: 'Necesita macOS 14 o posterior.',
        download: 'Descarga Frodo {{page.macos}}',
        afterDownload:
            'y arrástralo a Aplicaciones. macOS bloquea la primera apertura: en macOS 14, haz clic derecho y elige Abrir; desde macOS 15, intenta abrirlo y luego permítelo en Configuración del Sistema › Privacidad y seguridad.',
        macosLanguage: 'La app de macOS está solo en portugués de Brasil.',
    },
    script: {
        tracks: [
            ['Noches de Octubre', 'Banda Ejemplo'],
            ['Café sin Prisa', 'Trío Veranda'],
            ['Línea del Tren', 'Radio Traspatio'],
        ],
        colors: {
            orange: 'Naranja',
            blue: 'Azul',
            teal: 'Turquesa',
            green: 'Verde',
            yellow: 'Amarillo',
            red: 'Rojo',
            pink: 'Rosa',
            purple: 'Morado',
            slate: 'Pizarra',
        },
        selected: 'Seleccionado',
    },
};
