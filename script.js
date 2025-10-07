// ===================================================
// 1. 初期設定とデータ管理
// ===================================================

// デフォルトのお題リスト
const DEFAULT_TOPICS = [
    "最近テンションが上がったこと",
    "苦手だけど頑張ってること",
    "好きな休日の過ごし方",
    "子どもの頃のあだ名",
    "今ハマってるアプリ",
    "つい言ってしまう口ぐせ",
    "意外な特技",
    "最近びっくりしたこと",
    "子どものころ好きだった遊び",
    "最近ハマっている飲み物・お菓子",
    "朝のルーティンで欠かせないこと",
    "テンションが上がった最近の出来事",
    "もしタイムマシンがあったら行きたい時代",
    "理想の休日の過ごし方",
    "「これだけは譲れない！」こだわりポイント",
    "最近感動した話・作品",
    "幸せを感じる瞬間",
    "最近あったちょっとした失敗談",
    "好きな季節とその理由",
    "今、家に常備しているお気に入りアイテム",
    "もし1億円もらったら最初にすること",
    "行ってみたい海外・国内スポット",
    "何度も観た・読み返した作品",
    "最近「これ便利！」と思ったもの",
    "子どものころの夢（当時なりたかったもの）",
    "おすすめの観光スポット・旅行先",
    "気に入っている持ち物",
    "出身地のご当地自慢",
    "今までの仕事・アルバイトでの思い出",
    "学生時代の部活動の思い出"
];
// デフォルトのタイマー秒数 (2分)
const DEFAULT_TIMER_SECONDS = 120;

// アプリのメインデータを保持するオブジェクト
let appData = {
    topics: [],       // お題リスト
    members: [],      // 参加メンバーリスト
    timerSeconds: DEFAULT_TIMER_SECONDS, // タイマー秒数
    history: [],      // 発表履歴
    memberIndex: 0    // 次の発表者のインデックス
};

// ローカルストレージからデータを読み込む関数
function loadData() {
    const savedData = localStorage.getItem('rouletteAppData');
    if (savedData) {
        appData = JSON.parse(savedData);
    } else {
        appData.topics = DEFAULT_TOPICS;
    }
    if (!appData.members) {
        appData.members = [];
    }
    if (!appData.history) {
        appData.history = [];
    }
    if (appData.memberIndex >= appData.members.length) {
        appData.memberIndex = 0;
    }
    if (!appData.timerSeconds) {
        appData.timerSeconds = DEFAULT_TIMER_SECONDS;
    }
}

// ローカルストレージにデータを保存する関数
function saveData() {
    localStorage.setItem('rouletteAppData', JSON.stringify(appData));
}

// 発表者の表示を更新する関数
function updateMemberDisplay() {
    const memberDisplay = document.getElementById('member-display');
    const memberName = appData.members.length > 0
        ? appData.members[appData.memberIndex]
        : "まだメンバーがいません";
    memberDisplay.textContent = memberName;
}

// 統計情報を更新する関数 (お題数、タイマー秒数、ログ件数)
function updateStatsDisplay() {
    const statsDisplay = document.getElementById('stats-display');
    const topicCount = appData.topics.length;
    
    // 秒数を「分:秒」形式にフォーマット
    const minutes = Math.floor(appData.timerSeconds / 60);
    const secs = appData.timerSeconds % 60;
    const formattedTime = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    
    statsDisplay.textContent = `お題数: ${topicCount}個 | タイマー: ${formattedTime}`;

    // ログの件数を更新
    const logSummary = document.getElementById('log-summary');
    logSummary.textContent = `発表ログ (${appData.history.length}件)`;
    
    // フッター内のログを更新
    document.getElementById('footer-history-log').textContent = appData.history.map(
        h => `${h.time}: ${h.member} - ${h.topic}`
    ).join('\n');
}


// ===================================================
// 2. 画面・イベント操作
// ===================================================

// 全ての画面要素
const screens = document.querySelectorAll('.screen');
// 主要なDOM要素の取得
const startScreen = document.getElementById('start-screen');
const rouletteScreen = document.getElementById('roulette-screen');
const topicScreen = document.getElementById('topic-screen');
const timerScreen = document.getElementById('timer-screen');

const startRouletteBtn = document.getElementById('start-roulette-btn');
const stopRouletteBtn = document.getElementById('stop-roulette-btn');
const startLtBtn = document.getElementById('start-lt-btn');
const pauseResumeBtn = document.getElementById('pause-resume-btn');
const forceStopBtn = document.getElementById('force-stop-btn');

const settingsBtn = document.getElementById('settings-btn');
const settingsModal = document.getElementById('settings-modal');
const closeBtn = document.querySelector('.close-btn');
const saveSettingsBtn = document.getElementById('save-settings-btn');
const resetDataBtn = document.getElementById('reset-data-btn');

// 画面を切り替える関数
function switchScreen(activeScreen) {
    screens.forEach(screen => {
        screen.classList.remove('active');
    });
    activeScreen.classList.add('active');
}

// 誤動作防止のためのフラグ
let isActionRunning = false;
let currentTopic = "";

// ---------------------------------------------------
// メイン画面のイベント
// ---------------------------------------------------

// スタートボタン
startRouletteBtn.addEventListener('click', startRoulette);

// ストップボタン
stopRouletteBtn.addEventListener('click', stopRoulette);

// LTスタートボタン
startLtBtn.addEventListener('click', startLT);

// ---------------------------------------------------
// Enterキー操作と誤動作防止 (ルーレットストップ修正含む)
// ---------------------------------------------------

document.addEventListener('keydown', (event) => {
    // Enterキー以外のキーは無視
    if (event.key !== 'Enter') return;

    // 🌟 設定モーダルが開いている場合 🌟
    if (settingsModal.style.display === 'block') {
        const activeElement = document.activeElement;
        
        // メンバー/お題入力の <textarea> にフォーカスがある場合、処理を中断し、通常の改行を許可
        if (activeElement.id === 'members-input' || activeElement.id === 'topics-input') {
            return;
        }
        
        return;
    }
    
    // 誤動作防止: アクション実行中は無視
    // 💡 修正点：ルーレット画面では isActionRunning を無視してストップ操作を許可する
    if (isActionRunning && !rouletteScreen.classList.contains('active')) {
        // タイマー画面以外でアクション実行中ならEnterを弾く
        if (!timerScreen.classList.contains('active')) {
             event.preventDefault();
             return;
        }
    }
    
    // 現在アクティブな画面によって動作を分岐
    if (startScreen.classList.contains('active')) {
        event.preventDefault();
        startRoulette();
    } else if (rouletteScreen.classList.contains('active')) {
        event.preventDefault();
        
        // 💡 修正点：ストップボタンのクリックを発火させる
        if (stopRouletteBtn) {
            stopRouletteBtn.click();
        }
        
    } else if (topicScreen.classList.contains('active')) {
        event.preventDefault();
        startLT();
    } else if (timerScreen.classList.contains('active')) {
        event.preventDefault();
        // タイマー終了後の「LT終了！」メッセージ時
        if (document.getElementById('timer-status').textContent === 'LT終了！') {
            resetToStartScreen();
        }
    }
});

// ---------------------------------------------------
// 設定モーダルのイベント
// ---------------------------------------------------

// 設定ボタンでモーダルを開く
settingsBtn.addEventListener('click', () => {
    // 現在のデータをモーダル内のフォームに反映
    document.getElementById('topics-input').value = appData.topics.join(',');
    document.getElementById('members-input').value = appData.members.join('\n');
    document.getElementById('timer-seconds-input').value = appData.timerSeconds;
    
    // 履歴ログを更新
    document.getElementById('history-log').textContent = appData.history.map(
        h => `${h.time}: ${h.member} - ${h.topic}`
    ).join('\n');
    
    settingsModal.style.display = 'block';
});

// 閉じるボタンでモーダルを閉じる
closeBtn.addEventListener('click', () => {
    settingsModal.style.display = 'none';
});

// モーダル外クリックで閉じる
window.addEventListener('click', (event) => {
    if (event.target === settingsModal) {
        settingsModal.style.display = 'none';
    }
});

// 設定保存ボタン
saveSettingsBtn.addEventListener('click', () => {
    // お題をカンマ区切りから配列に変換 (空行をフィルタリング)
    const newTopics = document.getElementById('topics-input').value
        .split(',')
        .map(t => t.trim())
        .filter(t => t.length > 0);
        
    // メンバーを改行区切りから配列に変換 (空行をフィルタリング)
    const newMembers = document.getElementById('members-input').value
        .split('\n')
        .map(m => m.trim())
        .filter(m => m.length > 0);
        
    const newTimerSeconds = parseInt(document.getElementById('timer-seconds-input').value, 10);

    // データの更新
    appData.topics = newTopics.length > 0 ? newTopics : DEFAULT_TOPICS;
    appData.members = newMembers;
    appData.timerSeconds = isNaN(newTimerSeconds) || newTimerSeconds < 30 ? DEFAULT_TIMER_SECONDS : newTimerSeconds;
    
    // メンバーリストが変わったら、インデックスをリセット
    if (appData.memberIndex >= appData.members.length) {
        appData.memberIndex = 0;
    }

    saveData(); // データ保存
    updateMemberDisplay(); // 発表者表示を更新
    updateStatsDisplay(); // 統計情報も更新
    settingsModal.style.display = 'none';
    alert('設定が保存されました！');
});

// データと履歴リセットボタン
resetDataBtn.addEventListener('click', () => {
    if (confirm('すべてのお題、メンバー、履歴をリセットしてもよろしいですか？')) {
        localStorage.removeItem('rouletteAppData');
        // 初期状態にリロード
        window.location.reload(); 
    }
});


// ===================================================
// 3. ルーレットとタイマーのロジック
// ===================================================

let rouletteInterval = null; // ルーレットのタイマーID
let timerInterval = null;    // LTタイマーのタイマーID
let timeRemaining = 0;       // 残り秒数
let isPaused = false;        // 一時停止フラグ

const rouletteDisplay = document.getElementById('roulette-display');
const selectedTopicDisplay = document.getElementById('selected-topic');
const timerDisplay = document.getElementById('timer-display');
const timerTopicDisplay = document.getElementById('timer-topic-display');
const timerStatus = document.getElementById('timer-status');

// ---------------------------------------------------
// ルーレット機能
// ---------------------------------------------------

// ルーレットを開始する
function startRoulette() {
    // お題が0個の場合はスタートできない
    if (appData.topics.length === 0) {
        alert("お題が設定されていません。「設定」からお題を入力してください。");
        return;
    }
    
    // 発表中の場合は誤動作防止
    if (isActionRunning) return;
    
    // 1. 現在の発表者が過去に使ったお題を特定
    const currentMember = appData.members.length > 0 ? appData.members[appData.memberIndex] : null;

    let usedTopics = new Set();
    if (currentMember) {
        appData.history
            .filter(h => h.member === currentMember)
            .forEach(h => usedTopics.add(h.topic));
    }

    // 2. 使用済みでないお題で新しいルーレットリストを作成
    const availableTopics = appData.topics.filter(topic => !usedTopics.has(topic));

    // 3. 有効なお題が残っているかチェック
    if (availableTopics.length === 0) {
        alert(`${currentMember || '現在のメンバー'}さんは、すべてのお題を出し終えました！\n「設定」からお題を追加するか、「データと履歴をリセット」してください。`);
        return;
    }

    isActionRunning = true;
    switchScreen(rouletteScreen);
    
    let index = 0;
    
    // 100msごとに表示を切り替えて、回転しているように見せる
    rouletteInterval = setInterval(() => {
        index = (index + 1) % availableTopics.length;
        rouletteDisplay.textContent = availableTopics[index];
    }, 100);
    
    // availableTopics を stopRoulette 関数で使えるように保存しておく
    rouletteDisplay.dataset.availableTopics = JSON.stringify(availableTopics); 
}

// ルーレットを停止する
function stopRoulette() {
    if (!rouletteInterval) return;
    
    clearInterval(rouletteInterval);
    rouletteInterval = null;
    
    // startRouletteで保存した有効なリストを取得
    const availableTopics = JSON.parse(rouletteDisplay.dataset.availableTopics || '[]');
    if (availableTopics.length === 0) {
        currentTopic = "エラー";
    } else {
        // 最終的なお題をランダムに決定
        const randomIndex = Math.floor(Math.random() * availableTopics.length);
        currentTopic = availableTopics[randomIndex];
    }
    
    rouletteDisplay.textContent = currentTopic;
    selectedTopicDisplay.textContent = currentTopic;
    
    // 💡 修正点：誤動作防止フラグをここで解除！
    isActionRunning = false; 
    
    // 紙吹雪を起動
    launchConfetti();

    // 1.6秒後に画面切り替え (エフェクトの表示時間を考慮)
    setTimeout(() => {
        switchScreen(topicScreen);
    }, 1600);
}

// ---------------------------------------------------
// LTタイマー機能
// ---------------------------------------------------

// 時間を MM:SS 形式にフォーマットする
function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// LTタイマーを開始する
function startLT() {
    if (isActionRunning) return;
    
    isActionRunning = true;
    switchScreen(timerScreen);

    // タイマー設定を初期化
    timeRemaining = appData.timerSeconds;
    isPaused = false;
    timerDisplay.textContent = formatTime(timeRemaining);
    timerTopicDisplay.textContent = `お題: ${currentTopic}`;
    timerStatus.textContent = "";
    pauseResumeBtn.textContent = "一時停止";
    pauseResumeBtn.disabled = false;
    forceStopBtn.disabled = false;


    // 履歴に追加
    const now = new Date();
    const formattedTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    const currentMember = appData.members.length > 0 ? appData.members[appData.memberIndex] : 'メンバーなし';

    appData.history.push({
        time: formattedTime,
        member: currentMember,
        topic: currentTopic
    });
    
    // 次の発表者へインデックスを進める
    if (appData.members.length > 0) {
        appData.memberIndex = (appData.memberIndex + 1) % appData.members.length;
    }
    
    saveData();
    updateStatsDisplay();

    // 1秒ごとにカウントダウン
    timerInterval = setInterval(() => {
        if (!isPaused) {
            timeRemaining--;
            timerDisplay.textContent = formatTime(timeRemaining);

            if (timeRemaining <= 0) {
                clearInterval(timerInterval);
                timerInterval = null;
                timerDisplay.textContent = "00:00";
                timerStatus.textContent = "LT終了！";
                pauseResumeBtn.disabled = true;
                forceStopBtn.disabled = true;
                
                isActionRunning = false;
            }
        }
    }, 1000);
}

// 一時停止/再開ボタン
pauseResumeBtn.addEventListener('click', () => {
    isPaused = !isPaused;
    pauseResumeBtn.textContent = isPaused ? "再開" : "一時停止";
});

// 強制終了ボタン
forceStopBtn.addEventListener('click', () => {
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    resetToStartScreen();
});

// タイマー終了または強制終了後のリセット
function resetToStartScreen() {
    isActionRunning = false;
    pauseResumeBtn.disabled = false;
    forceStopBtn.disabled = false;
    updateMemberDisplay();
    switchScreen(startScreen);
}


// ---------------------------------------------------
// 紙吹雪エフェクト (🎉🎊✨🎈🥳)
// ---------------------------------------------------

function launchConfetti() {
    const confettiContainer = document.getElementById('confetti-container');
    const emojis = ['🎉', '🎊', '✨', '🎈', '🥳', '🌟', '⭐', '💫'];

    // 紙吹雪を生成してアニメーションを適用
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.textContent = emojis[Math.floor(Math.random() * emojis.length)];
        confetti.className = 'confetti';

        // ランダムな初期位置 (画面中央付近)
        const startX = 50 + (Math.random() * 20 - 10);
        const startY = 50 + (Math.random() * 20 - 10);
        
        // CSSでアニメーションを定義
        confetti.style.cssText = `
            position: absolute;
            left: ${startX}%;
            top: ${startY}%;
            font-size: ${10 + Math.random() * 20}px;
            opacity: 1;
            transition: all 1.6s ease-out;
            transform: translate(0, 0) rotate(0deg);
        `;
        
        confettiContainer.appendChild(confetti);

        // 少し遅延させて、ランダムな方向へ飛ばす
        setTimeout(() => {
            const endX = (Math.random() - 0.5) * 600;
            const endY = (Math.random() - 0.5) * 600 - 300;
            const endRotate = (Math.random() - 0.5) * 720;

            confetti.style.transform = `translate(${endX}px, ${endY}px) rotate(${endRotate}deg)`;
            confetti.style.opacity = '0';
        }, 50);

        // 1.7秒後に要素を削除
        setTimeout(() => {
            confetti.remove();
        }, 1700);
    }
}

// ---------------------------------------------------
// アプリ起動時の初期化
// ---------------------------------------------------

loadData();
updateMemberDisplay();
updateStatsDisplay();