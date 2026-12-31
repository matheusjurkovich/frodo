export default {
    meta: {
        title: 'Frodo: 화면 위에 떠 있는 아일랜드',
        description: 'Claude Code의 요청에 답하고 AI 할당량, PR, 음악을 화면 위 알약에서 확인하세요. GNOME 50과 macOS 14를 지원합니다.',
    },
    nav: {
        onGithub: 'GitHub의 Frodo',
        language: '언어',
        install: '설치',
    },
    foot: {
        about: 'Frodo는 GNOME과 macOS를 위한 다이내믹 아일랜드입니다. 결정할 일이 있을 때만 알려 드립니다.',
        moments: '장면',
    },
    ask: {
        moment: '요청',
        before: 'Claude가 실행하려는 명령은',
        after: '이제 답만 하면 됩니다.',
        label: 'git push, {{app.deny}} 버튼과 {{app.allowOnce}} 버튼',
    },
    allowed: {
        before: '완료.',
        after: '편집기를 벗어날 필요도 없습니다.',
    },
    denied: {
        before: '알겠습니다.',
        after: '명령은 실행되지 않습니다.',
    },
    conflict: {
        moment: '충돌',
        before: 'PR에 충돌이?',
        after: '알림이 먼저 찾아옵니다.',
        label: '{{app.prConflict}}, {{app.view}} 버튼',
    },
    music: {
        moment: '음악',
        before: '작업할 때 음악은?',
        after: '탭을 찾을 필요 없이 여기서 일시 정지하세요.',
        label: '{{page.track}} 재생 중, {{app.pause}} 버튼',
    },
    meeting: {
        moment: '회의',
        before: '곧 회의인가요?',
        after: '여기서 바로 참여하세요.',
        event: '팀 데일리',
        label: '5분 후 팀 데일리, {{app.join}} 버튼',
        opening: '팀 데일리 여는 중',
    },
    quota: {
        moment: '할당량',
        before: '얼마나 더 요청할 수 있을까요?',
        after: '갑자기 막힐 일이 없습니다.',
        label: 'Claude, 5시간 할당량의 38%',
    },
    idle: {
        moment: '고요',
        before: '결정할 일이 없다면?',
        after: '그저 고요합니다.',
        label: '15:02, 배터리, Claude 할당량의 38%',
    },
    ai: {
        title: '펼치면 온전한 아일랜드가 됩니다',
    },
    github: {
        title: '충돌, 리뷰, CI를 한 목록에서',
        note: '이 탭은 Linux에서만 제공됩니다. macOS에서는 알약이 알려 주고 브라우저에서 PR을 엽니다.',
        pr1: 'feat: 아일랜드에 GitHub 탭 추가',
        pr2: 'fix: 드래그하면 칸반 순서가 뒤섞임',
        pr3: 'feat: 계정별 요청 제한',
    },
    spotify: {
        title: '음악도 아일랜드 안에서',
        note: '이 탭은 Linux에서만 제공되며 Spotify Premium 계정이 필요합니다.',
        playlist1: '가사 없이 집중',
        playlist2: '금요일 배포',
        playlist3: '심야의 터미널',
        playlist4: '코드 리뷰',
    },
    general: {
        title: '시스템 색상을 그대로 입습니다',
        accent: '강조 색상',
        network: '집',
    },
    install: {
        title: '한 줄이면 아일랜드는 당신의 것',
        linux: 'Wayland에서 실행되는 GNOME Shell 50이 필요합니다. 명령을 실행한 뒤 로그아웃했다가 다시 로그인하세요.',
        macos: 'macOS 14 이상이 필요합니다.',
        download: 'Frodo {{page.macos}} 다운로드',
        afterDownload:
            '후 응용 프로그램 폴더로 드래그하세요. macOS가 첫 실행을 차단합니다. macOS 14에서는 마우스 오른쪽 버튼으로 클릭해 ‘열기’를 선택하고, macOS 15 이상에서는 한 번 열어 본 뒤 시스템 설정 › 개인정보 보호 및 보안에서 허용하세요.',
        macosLanguage: 'macOS 앱은 브라질 포르투갈어로만 제공됩니다.',
    },
    script: {
        tracks: [
            ['시월의 밤', '예시 밴드'],
            ['느긋한 커피', '마루 트리오'],
            ['철길 따라', '뒷마당 라디오'],
        ],
        colors: {
            orange: '주황',
            blue: '파랑',
            teal: '청록',
            green: '초록',
            yellow: '노랑',
            red: '빨강',
            pink: '분홍',
            purple: '보라',
            slate: '회청색',
        },
        selected: '선택됨',
    },
};
