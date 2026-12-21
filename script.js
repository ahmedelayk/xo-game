const cells = [...document.querySelectorAll('.cell')];
const turnSymbol = document.getElementById('turnSymbol');
const turnCaption = document.getElementById('turnCaption');
const turnMessage = document.getElementById('turnMessage');
const turnPulse = document.querySelector('.turn-pulse');
const overlay = document.getElementById('resultOverlay');
const resultTitle = document.getElementById('resultTitle');
const resultText = document.getElementById('resultText');
const soundToggle = document.getElementById('soundToggle');
const themeToggle = document.getElementById('themeToggle');
const toast = document.getElementById('toast');
const wins = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

let board = Array(9).fill('');
let current = 'X';
let active = true;
let soundOn = true;
let scores = { X: 0, O: 0, draws: 0, games: 0 };
let audioContext;
let toastTimer;

function playTone(type) {
    if (!soundOn) return;
    try {
        audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
        if (audioContext.state === 'suspended') audioContext.resume();
        const now = audioContext.currentTime;
        const notes = type === 'win' ? [523.25, 659.25, 783.99] : type === 'draw' ? [330, 277] : [type === 'X' ? 510 : 390];
        notes.forEach((freq, i) => {
            const osc = audioContext.createOscillator();
            const gain = audioContext.createGain();
            osc.type = 'sine'; osc.frequency.setValueAtTime(freq, now + i * .11);
            gain.gain.setValueAtTime(.0001, now + i * .11);
            gain.gain.exponentialRampToValueAtTime(type === 'win' ? .11 : .065, now + i * .11 + .015);
            gain.gain.exponentialRampToValueAtTime(.0001, now + i * .11 + .22);
            osc.connect(gain); gain.connect(audioContext.destination);
            osc.start(now + i * .11); osc.stop(now + i * .11 + .24);
        });
    } catch (_) { /* Audio is an optional enhancement. */ }
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2100);
}

function updateTurn() {
    turnSymbol.textContent = current;
    turnSymbol.className = `turn-symbol ${current === 'X' ? 'x-symbol' : 'o-symbol'}`;
    turnCaption.textContent = `PLAYER ${current}'S TURN`;
    turnMessage.textContent = 'Your move.';
    turnPulse.style.background = current === 'X' ? 'var(--cyan)' : 'var(--pink)';
    turnPulse.style.boxShadow = `0 0 0 5px ${current === 'X' ? 'rgba(93,224,223,.08)' : 'rgba(255,131,182,.08)'}`;
}

function updateScores() {
    document.getElementById('scoreX').textContent = scores.X;
    document.getElementById('scoreO').textContent = scores.O;
    document.getElementById('draws').textContent = scores.draws;
    document.getElementById('games').textContent = scores.games;
}

function winningLine() {
    return wins.find(line => line.every(index => board[index] === current));
}

function finish(winner, line) {
    active = false;
    scores.games++;
    if (winner) {
        scores[winner]++;
        line.forEach(index => cells[index].classList.add('winner'));
        turnCaption.textContent = 'ROUND COMPLETE';
        turnMessage.textContent = `PLAYER ${winner} TAKES IT!`;
        resultTitle.textContent = `Player ${winner} wins!`;
        resultText.textContent = 'A brilliant move. Ready for another?';
        playTone('win');
    } else {
        scores.draws++;
        turnCaption.textContent = 'ROUND COMPLETE';
        turnMessage.textContent = "IT'S A DRAW!";
        resultTitle.textContent = "It's a draw!";
        resultText.textContent = 'A perfectly matched game. Run it back?';
        playTone('draw');
    }
    updateScores();
    setTimeout(() => {
        overlay.classList.add('show');
        overlay.setAttribute('aria-hidden', 'false');
    }, 650);
}

function makeMove(index) {
    if (!active || board[index]) return;
    board[index] = current;
    const cell = cells[index];
    cell.textContent = current;
    cell.classList.add('filled', current.toLowerCase(), 'pop');
    cell.setAttribute('aria-label', `Player ${current}`);
    cell.disabled = true;
    playTone(current);
    const line = winningLine();
    if (line) { finish(current, line); return; }
    if (board.every(Boolean)) { finish(null, null); return; }
    current = current === 'X' ? 'O' : 'X';
    updateTurn();
}

function resetRound() {
    board = Array(9).fill('');
    current = 'X';
    active = true;
    cells.forEach((cell, index) => {
        cell.textContent = '';
        cell.className = 'cell';
        cell.disabled = false;
        cell.setAttribute('aria-label', `Empty cell ${index + 1}`);
    });
    overlay.classList.remove('show');
    overlay.setAttribute('aria-hidden', 'true');
    updateTurn();
}

cells.forEach(cell => cell.addEventListener('click', () => makeMove(Number(cell.dataset.index))));
document.getElementById('resetRound').addEventListener('click', resetRound);
document.getElementById('playAgain').addEventListener('click', resetRound);
document.getElementById('resetScores').addEventListener('click', () => {
    if (window.confirm('Reset all scores? This will clear wins, draws, and games played.')) {
        scores = { X: 0, O: 0, draws: 0, games: 0 };
        updateScores();
        resetRound();
        showToast('All scores have been reset.');
    }
});
soundToggle.addEventListener('click', () => {
    soundOn = !soundOn;
    document.getElementById('soundIcon').textContent = soundOn ? '♫' : '♪';
    soundToggle.setAttribute('aria-label', soundOn ? 'Turn sound off' : 'Turn sound on');
    showToast(soundOn ? 'Sound effects on.' : 'Sound effects off.');
    if (soundOn) playTone('X');
});
themeToggle.addEventListener('click', () => {
    document.body.classList.toggle('light');
    const light = document.body.classList.contains('light');
    document.getElementById('themeIcon').textContent = light ? '☾' : '☼';
    themeToggle.setAttribute('aria-label', light ? 'Switch to dark theme' : 'Switch to light theme');
    showToast(`${light ? 'Light' : 'Dark'} theme enabled.`);
});
document.addEventListener('keydown', event => {
    if (event.key.toLowerCase() === 'r' && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (document.activeElement.tagName !== 'BUTTON') resetRound();
    }
    if (event.key === 'Escape' && overlay.classList.contains('show')) resetRound();
});
updateTurn();
updateScores();