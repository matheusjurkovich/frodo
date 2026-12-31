export default {
    meta: {
        title: 'Frodo: 画面の上に浮かぶアイランド',
        description:
            'Claude Code の許可リクエストに答え、AI の使用枠、PR、音楽を画面上部のピルで確認できます。GNOME 50 と macOS 14 に対応。',
    },
    nav: {
        onGithub: 'GitHub の Frodo',
        language: '言語',
        install: 'インストール',
    },
    foot: {
        about: 'Frodo は GNOME と macOS のためのダイナミックアイランドです。あなたの判断が必要なときだけ知らせます。',
        moments: 'シーン',
    },
    ask: {
        moment: 'リクエスト',
        before: 'Claude&nbsp;が<wbr>実行したいのは',
        after: 'あとは<wbr>あなたの<wbr>返事だけ。',
        label: 'git push。{{app.deny}}ボタンと{{app.allowOnce}}ボタン',
    },
    allowed: {
        before: '完了。',
        after: 'エディターから<wbr>離れずに。',
    },
    denied: {
        before: 'わかりました。',
        after: 'コマンドは<wbr>実行されません。',
    },
    conflict: {
        moment: '競合',
        before: 'PR&nbsp;が<wbr>競合？',
        after: '知らせは<wbr>向こうから<wbr>届きます。',
        label: '{{app.prConflict}}。{{app.view}}ボタン',
    },
    music: {
        moment: '音楽',
        before: '作業用の<wbr>音楽は？',
        after: 'タブを<wbr>探さず、<wbr>ここで<wbr>一時停止。',
        label: '{{page.track}}を再生中。{{app.pause}}ボタン',
    },
    meeting: {
        moment: '会議',
        before: 'もうすぐ<wbr>会議？',
        after: 'ここから<wbr>そのまま<wbr>参加。',
        event: 'デイリー',
        label: '5分後にデイリー。{{app.join}}ボタン',
        opening: 'デイリーを開いています',
    },
    quota: {
        moment: '使用枠',
        before: 'あと<wbr>どれだけ<wbr>頼める？',
        after: 'もう<wbr>慌てる<wbr>ことも<wbr>ありません。',
        label: 'Claude、5時間枠の38%',
    },
    idle: {
        moment: '静けさ',
        before: '決めることが<wbr>ないときは？',
        after: 'ただ<wbr>静かに。',
        label: '15:02、バッテリー、Claude の使用枠の38%',
    },
    ai: {
        title: '開けば、<wbr>まるごと<wbr>ひとつの<wbr>アイランドに',
    },
    github: {
        title: '競合も<wbr>レビューも<wbr>CI&nbsp;も、<wbr>ひとつの<wbr>リストに',
        note: 'このタブは Linux 版だけです。macOS ではピルが通知し、PR をブラウザーで開きます。',
        pr1: 'feat: アイランドに GitHub タブを追加',
        pr2: 'fix: ドラッグでカンバンの順序が崩れる',
        pr3: 'feat: アカウントごとのリクエスト制限',
    },
    spotify: {
        title: '音楽は<wbr>アイランドの<wbr>中から',
        note: 'このタブは Linux 版だけです。Spotify Premium アカウントが必要です。',
        playlist1: '歌詞なしで集中',
        playlist2: '金曜のデプロイ',
        playlist3: '深夜のターミナル',
        playlist4: 'コードレビュー',
    },
    general: {
        title: 'システムの<wbr>色を<wbr>まとう<wbr>アイランド',
        accent: 'アクセントカラー',
        network: '自宅',
    },
    install: {
        title: '1行で、<wbr>アイランドは<wbr>あなたのもの',
        linux: 'Wayland 上の GNOME Shell 50 が必要です。コマンドの実行後、一度ログアウトしてログインし直してください。',
        macos: 'macOS 14 以降が必要です。',
        download: 'Frodo {{page.macos}} をダウンロードして、',
        afterDownload:
            '「アプリケーション」にドラッグしてください。初回の起動は macOS にブロックされます。macOS 14 では右クリックして「開く」を選び、macOS 15 以降では一度開こうとしてから、「システム設定」›「プライバシーとセキュリティ」で許可してください。',
        macosLanguage: 'macOS 版の表示はブラジルポルトガル語のみです。',
    },
    script: {
        tracks: [
            ['十月の夜', 'サンプルバンド'],
            ['急がないコーヒー', '縁側トリオ'],
            ['線路沿い', '裏庭ラジオ'],
        ],
        colors: {
            orange: 'オレンジ',
            blue: '青',
            teal: 'ティール',
            green: '緑',
            yellow: '黄',
            red: '赤',
            pink: 'ピンク',
            purple: '紫',
            slate: 'スレート',
        },
        selected: '選択しました',
    },
};
