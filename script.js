class PomodoroTimer {
    constructor() {
        this.isRunning = false;
        this.isPaused = false;
        this.currentSession = 'work';
        this.sessionCount = 1;
        this.completedSessions = 0;
        this.totalWorkTime = 0;
        this.timeLeft = 25 * 60; // 25分をデフォルト
        this.timer = null;
        
        // 設定値
        this.settings = {
            workTime: 25,
            shortBreak: 5,
            longBreak: 15,
            soundEnabled: true
        };
        
        this.initializeElements();
        this.initializeEventListeners();
        this.loadSettings();
        this.updateDisplay();
        this.setupProgressRing();
    }
    
    initializeElements() {
        this.timeDisplay = document.getElementById('timeDisplay');
        this.sessionType = document.getElementById('sessionType');
        this.sessionCountDisplay = document.getElementById('sessionCount');
        this.startBtn = document.getElementById('startBtn');
        this.pauseBtn = document.getElementById('pauseBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.settingsBtn = document.getElementById('settingsBtn');
        this.settingsPanel = document.getElementById('settingsPanel');
        this.completedSessionsDisplay = document.getElementById('completedSessions');
        this.totalTimeDisplay = document.getElementById('totalTime');
        this.progressRing = document.querySelector('.progress-ring-circle');
        
        // 設定要素
        this.workTimeInput = document.getElementById('workTime');
        this.shortBreakInput = document.getElementById('shortBreak');
        this.longBreakInput = document.getElementById('longBreak');
        this.soundEnabledInput = document.getElementById('soundEnabled');
    }
    
    initializeEventListeners() {
        this.startBtn.addEventListener('click', () => this.start());
        this.pauseBtn.addEventListener('click', () => this.pause());
        this.resetBtn.addEventListener('click', () => this.reset());
        this.settingsBtn.addEventListener('click', () => this.toggleSettings());
        
        // 設定の変更イベント
        this.workTimeInput.addEventListener('change', () => this.updateSettings());
        this.shortBreakInput.addEventListener('change', () => this.updateSettings());
        this.longBreakInput.addEventListener('change', () => this.updateSettings());
        this.soundEnabledInput.addEventListener('change', () => this.updateSettings());
    }
    
    setupProgressRing() {
        const radius = 120;
        const circumference = 2 * Math.PI * radius;
        this.progressRing.style.strokeDasharray = circumference;
        this.progressRing.style.strokeDashoffset = circumference;
    }
    
    updateProgressRing() {
        const radius = 120;
        const circumference = 2 * Math.PI * radius;
        const totalTime = this.getTotalTimeForCurrentSession();
        const progress = (totalTime - this.timeLeft) / totalTime;
        const offset = circumference - (progress * circumference);
        
        this.progressRing.style.strokeDashoffset = offset;
        this.progressRing.classList.add('active');
    }
    
    getTotalTimeForCurrentSession() {
        switch (this.currentSession) {
            case 'work':
                return this.settings.workTime * 60;
            case 'shortBreak':
                return this.settings.shortBreak * 60;
            case 'longBreak':
                return this.settings.longBreak * 60;
            default:
                return this.settings.workTime * 60;
        }
    }
    
    start() {
        if (!this.isRunning) {
            this.isRunning = true;
            this.isPaused = false;
            this.startBtn.disabled = true;
            this.pauseBtn.disabled = false;
            
            this.timer = setInterval(() => {
                this.timeLeft--;
                this.updateDisplay();
                this.updateProgressRing();
                
                if (this.timeLeft <= 0) {
                    this.completeSession();
                }
            }, 1000);
            
            this.startBtn.innerHTML = '<i class="fas fa-play"></i> 開始';
        }
    }
    
    pause() {
        if (this.isRunning) {
            this.isRunning = false;
            this.isPaused = true;
            clearInterval(this.timer);
            this.startBtn.disabled = false;
            this.pauseBtn.disabled = true;
            this.startBtn.innerHTML = '<i class="fas fa-play"></i> 再開';
        }
    }
    
    reset() {
        this.isRunning = false;
        this.isPaused = false;
        clearInterval(this.timer);
        
        this.currentSession = 'work';
        this.timeLeft = this.settings.workTime * 60;
        
        this.startBtn.disabled = false;
        this.pauseBtn.disabled = true;
        this.startBtn.innerHTML = '<i class="fas fa-play"></i> 開始';
        
        this.updateDisplay();
        this.setupProgressRing();
        this.progressRing.classList.remove('active');
    }
    
    completeSession() {
        this.isRunning = false;
        clearInterval(this.timer);
        
        if (this.currentSession === 'work') {
            this.completedSessions++;
            this.totalWorkTime += this.settings.workTime;
            this.updateStats();
            
            // 4セッション後は長い休憩、それ以外は短い休憩
            if (this.completedSessions % 4 === 0) {
                this.currentSession = 'longBreak';
                this.timeLeft = this.settings.longBreak * 60;
            } else {
                this.currentSession = 'shortBreak';
                this.timeLeft = this.settings.shortBreak * 60;
            }
        } else {
            // 休憩終了後は作業セッションに戻る
            this.currentSession = 'work';
            this.timeLeft = this.settings.workTime * 60;
            this.sessionCount++;
        }
        
        this.playNotificationSound();
        this.showNotification();
        this.updateDisplay();
        this.setupProgressRing();
        this.progressRing.classList.remove('active');
        
        this.startBtn.disabled = false;
        this.pauseBtn.disabled = true;
        this.startBtn.innerHTML = '<i class="fas fa-play"></i> 開始';
    }
    
    playNotificationSound() {
        if (this.settings.soundEnabled) {
            // Web Audio APIを使用してビープ音を生成
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = 800;
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 1);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 1);
        }
    }
    
    showNotification() {
        if (Notification.permission === 'granted') {
            const message = this.currentSession === 'work' 
                ? '作業時間が始まりました！' 
                : '休憩時間です。リラックスしましょう！';
            
            new Notification('ポモドーロタイマー', {
                body: message,
                icon: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTEyIDJDNi40OCAyIDIgNi40OCAyIDEyUzYuNDggMjIgMTIgMjJTMjIgMTcuNTIgMjIgMTJTMTcuNTIgMiAxMiAyWk0xMyAxN0gxMVY3SDEzVjE3WiIgZmlsbD0iIzY2N2VlYSIvPgo8L3N2Zz4K'
            });
        }
    }
    
    updateDisplay() {
        const minutes = Math.floor(this.timeLeft / 60);
        const seconds = this.timeLeft % 60;
        this.timeDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
        
        const sessionTypes = {
            'work': '作業時間',
            'shortBreak': '短い休憩',
            'longBreak': '長い休憩'
        };
        
        this.sessionType.textContent = sessionTypes[this.currentSession];
        this.sessionCountDisplay.textContent = this.sessionCount;
        
        // タイトルバーにも時間を表示
        document.title = `${this.timeDisplay.textContent} - ${sessionTypes[this.currentSession]} - ポモドーロタイマー`;
        
        // セッションタイプに応じて色を変更
        if (this.currentSession === 'work') {
            this.progressRing.style.stroke = '#667eea';
        } else {
            this.progressRing.style.stroke = '#48bb78';
        }
    }
    
    updateStats() {
        this.completedSessionsDisplay.textContent = this.completedSessions;
        this.totalTimeDisplay.textContent = this.totalWorkTime;
        
        // ローカルストレージに統計を保存
        localStorage.setItem('pomodoroStats', JSON.stringify({
            completedSessions: this.completedSessions,
            totalWorkTime: this.totalWorkTime
        }));
    }
    
    toggleSettings() {
        this.settingsPanel.classList.toggle('active');
    }
    
    updateSettings() {
        this.settings.workTime = parseInt(this.workTimeInput.value);
        this.settings.shortBreak = parseInt(this.shortBreakInput.value);
        this.settings.longBreak = parseInt(this.longBreakInput.value);
        this.settings.soundEnabled = this.soundEnabledInput.checked;
        
        // 現在のセッションがworkで停止中の場合、時間を更新
        if (!this.isRunning && this.currentSession === 'work') {
            this.timeLeft = this.settings.workTime * 60;
            this.updateDisplay();
            this.setupProgressRing();
        }
        
        this.saveSettings();
    }
    
    saveSettings() {
        localStorage.setItem('pomodoroSettings', JSON.stringify(this.settings));
    }
    
    loadSettings() {
        const savedSettings = localStorage.getItem('pomodoroSettings');
        if (savedSettings) {
            this.settings = { ...this.settings, ...JSON.parse(savedSettings) };
        }
        
        // 設定値をUIに反映
        this.workTimeInput.value = this.settings.workTime;
        this.shortBreakInput.value = this.settings.shortBreak;
        this.longBreakInput.value = this.settings.longBreak;
        this.soundEnabledInput.checked = this.settings.soundEnabled;
        
        // 統計を読み込み
        const savedStats = localStorage.getItem('pomodoroStats');
        if (savedStats) {
            const stats = JSON.parse(savedStats);
            this.completedSessions = stats.completedSessions || 0;
            this.totalWorkTime = stats.totalWorkTime || 0;
            this.updateStats();
        }
        
        // 初期時間を設定
        this.timeLeft = this.settings.workTime * 60;
    }
}

// 通知の許可を要求
if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
}

// ページ読み込み時にタイマーを初期化
document.addEventListener('DOMContentLoaded', () => {
    new PomodoroTimer();
});
