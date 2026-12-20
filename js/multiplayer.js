
console.log("MULTIPLAYER.JS BERHASIL DIMUAT!");

// ========================================
// DANZ-LOGIKA MULTIPLAYER
// ========================================

// ========================================
// SISTEM SUARA MULTIPLAYER
// ========================================

let soundEnabled = localStorage.getItem("danzSound") !== "false";
let audioContext = null;

function getAudioContext() {
    if (!audioContext) {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (AudioContextClass) {
            audioContext = new AudioContextClass();
        }
    }

    if (audioContext && audioContext.state === "suspended") {
        audioContext.resume();
    }

    return audioContext;
}

function playTone(frequency, duration, type = "sine", volume = 0.15, delay = 0) {
    if (!soundEnabled) return;

    const context = getAudioContext();
    if (!context) return;

    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(
        frequency,
        context.currentTime + delay
    );

    gain.gain.setValueAtTime(
        volume,
        context.currentTime + delay
    );

    gain.gain.exponentialRampToValueAtTime(
        0.001,
        context.currentTime + delay + duration
    );

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start(context.currentTime + delay);
    oscillator.stop(context.currentTime + delay + duration);
}

function playSound(type) {
    if (!soundEnabled) return;

    switch (type) {
        case "click":
            playTone(600, 0.08);
            break;

        case "join":
            playTone(500, 0.12);
            playTone(700, 0.15, "sine", 0.15, 0.13);
            break;

        case "start":
            playTone(500, 0.15);
            playTone(650, 0.15, "sine", 0.15, 0.15);
            playTone(850, 0.25, "sine", 0.15, 0.30);
            break;

        case "correct":
            playTone(650, 0.12);
            playTone(900, 0.20, "sine", 0.15, 0.12);
            break;

        case "wrong":
            playTone(300, 0.18, "triangle");
            playTone(220, 0.25, "triangle", 0.15, 0.18);
            break;

        case "timeout":
            playTone(250, 0.25, "square", 0.10);
            playTone(180, 0.30, "square", 0.10, 0.25);
            break;

        case "next":
            playTone(550, 0.10);
            playTone(750, 0.15, "sine", 0.12, 0.12);
            break;

        case "finish":
            playTone(500, 0.20);
            playTone(650, 0.20, "sine", 0.15, 0.20);
            playTone(800, 0.30, "sine", 0.15, 0.40);
            playTone(1000, 0.45, "sine", 0.15, 0.70);
            break;

        case "cancel":
            playTone(400, 0.20, "triangle");
            playTone(250, 0.35, "triangle", 0.12, 0.20);
            break;
    }
}

// Membuat tombol suara otomatis
function createSoundButton() {
    if (document.getElementById("soundToggle")) return;

    const button = document.createElement("button");

    button.id = "soundToggle";
    button.type = "button";
    button.textContent = soundEnabled
        ? "🔊 Suara: ON"
        : "🔇 Suara: OFF";

    button.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 999999;
        background: #0096C7;
        color: white;
        border: 2px solid white;
        padding: 12px 18px;
        border-radius: 10px;
        font-size: 14px;
        font-weight: bold;
        cursor: pointer;
        display: block;
        visibility: visible;
        opacity: 1;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    `;

    button.addEventListener("click", toggleSound);

    document.body.appendChild(button);
}

// Mengaktifkan / mematikan suara
function toggleSound() {
    soundEnabled = !soundEnabled;

    localStorage.setItem("danzSound", soundEnabled);

    const button = document.getElementById("soundToggle");

    if (button) {
        button.textContent = soundEnabled
            ? "🔊 Suara: ON"
            : "🔇 Suara: OFF";
    }

    if (soundEnabled) {
        playSound("click");
    }
}

createSoundButton();

// ========================================
// MENGAMBIL TOKEN LOGIN
// ========================================

const token = localStorage.getItem("danzToken");

if (!token) {
    window.location.replace("index.html");
}

// ========================================
// KONEKSI SOCKET.IO
// ========================================

const socket = io("http://localhost:3000", {
    auth: {
        token: token
    }
});

socket.onAny((eventName, ...args) => {
    console.log("EVENT DITERIMA:", eventName, args);
});

socket.on("connect", () => {
    console.log("SOCKET TERHUBUNG:", socket.id);
});

socket.on("disconnect", (reason) => {
    console.log("SOCKET TERPUTUS:", reason);
});

socket.on("connect_error", (error) => {
    console.error("SOCKET ERROR:", error.message);
});

// ========================================
// MENGAMBIL ELEMEN HTML
// ========================================

const roomSelection = document.getElementById("roomSelection");
const waitingRoom = document.getElementById("waitingRoom");
const roomCodeInput = document.getElementById("roomCodeInput");
const roomCodeDisplay = document.getElementById("roomCodeDisplay");
const playersList = document.getElementById("playersList");
const waitingText = document.getElementById("waitingText");
const message = document.getElementById("message");
const categorySelection = document.getElementById("categorySelection");
const multiplayerCategory = document.getElementById("multiplayerCategory");
const multiplayerDifficulty = document.getElementById("multiplayerDifficulty");
const startGameButton = document.getElementById("startGameButton");
const gameArea = document.getElementById("gameArea");
const questionNumber = document.getElementById("questionNumber");
const gameTimer = document.getElementById("gameTimer");
const gameQuestion = document.getElementById("gameQuestion");
const gameOptions = document.getElementById("gameOptions");
const gameFeedback = document.getElementById("gameFeedback");
const opponentStatus = document.getElementById("opponentStatus");

const playerOneName = document.getElementById("playerOneName");
const playerTwoName = document.getElementById("playerTwoName");
const playerOneScore = document.getElementById("playerOneScore");
const playerTwoScore = document.getElementById("playerTwoScore");

// ========================================
// STATUS PEMAIN DAN PERTANDINGAN
// ========================================

let currentRoomCode = null;
let isHost = false;

let multiplayerQuestions = [];
let currentQuestionIndex = 0;
let multiplayerTimer = null;
let timeLeft = 20;
let hasAnswered = false;
let multiplayerTimeLimit = 20;

// ========================================
// KONEKSI SOCKET
// ========================================

socket.on("connect", () => {
    console.log("Terhubung ke server Multiplayer!");
    message.textContent = "";
});

socket.on("connect_error", (error) => {
    console.error("Koneksi Multiplayer gagal:", error.message);
    message.textContent = error.message;
});

// ========================================
// MEMBUAT ROOM
// ========================================

function createRoom() {
    playSound("click");

    message.textContent = "";

    if (!socket.connected) {
        message.textContent = "Server belum terhubung. Silakan coba lagi.";
        return;
    }

    socket.emit("createRoom");
}

socket.on("roomCreated", (data) => {
    currentRoomCode = data.roomCode;
    isHost = true;

    playSound("join");

    showWaitingRoom(data);
});

// ========================================
// BERGABUNG KE ROOM
// ========================================

function joinRoom() {
    playSound("click");

    message.textContent = "";

    const roomCode = roomCodeInput.value.trim().toUpperCase();

    if (roomCode.length !== 6) {
        message.textContent = "Kode room harus terdiri dari 6 karakter.";
        return;
    }

    if (!socket.connected) {
        message.textContent = "Server belum terhubung. Silakan coba lagi.";
        return;
    }

    socket.emit("joinRoom", {
        roomCode: roomCode
    });
}

socket.on("roomJoined", (data) => {
    currentRoomCode = data.roomCode;
    isHost = false;

    playSound("join");

    showWaitingRoom(data);
});

// ========================================
// MENAMPILKAN WAITING ROOM
// ========================================

function showWaitingRoom(data) {
    roomSelection.classList.add("hidden");
    waitingRoom.classList.remove("hidden");

    roomCodeDisplay.textContent = data.roomCode;

    updatePlayers(data.players);
}

// ========================================
// MEMPERBARUI DAFTAR PEMAIN
// ========================================

socket.on("roomUpdated", (data) => {
    updatePlayers(data.players);
});

function updatePlayers(players) {
    playersList.innerHTML = "";

    players.forEach((player, index) => {
        const playerElement = document.createElement("div");

        playerElement.className = "player-item";

        const role = index === 0 ? "Host" : "Player 2";

        playerElement.textContent = `${player.name} (${role})`;

        playersList.appendChild(playerElement);
    });

    if (players.length === 1) {
        waitingText.textContent = "Menunggu pemain kedua bergabung...";
        categorySelection.classList.add("hidden");

    } else if (players.length === 2) {
        waitingText.textContent = "Kedua pemain sudah bergabung!";

        if (isHost) {
            categorySelection.classList.remove("hidden");
        } else {
            categorySelection.classList.add("hidden");
            waitingText.textContent = "Menunggu Host memulai permainan...";
        }
    }
}

// ========================================
// ERROR ROOM
// ========================================

socket.on("roomError", (data) => {
    message.textContent = data.message;
});

// ========================================
// PEMAIN MENINGGALKAN ROOM
// ========================================

socket.on("playerLeft", (data) => {
    updatePlayers(data.players);

    waitingText.textContent = data.message;

    if (isHost) {
        categorySelection.classList.add("hidden");
    }
});

// ========================================
// MENYALIN KODE ROOM
// ========================================

function copyRoomCode() {
    if (!currentRoomCode) return;

    navigator.clipboard.writeText(currentRoomCode)
        .then(() => {
            message.style.color = "#00d9ff";
            message.textContent = "Kode room berhasil disalin!";
        })
        .catch(() => {
            message.style.color = "#ff7373";
            message.textContent = "Gagal menyalin kode room.";
        });
}

// ========================================
// KELUAR DARI ROOM
// ========================================

function leaveRoom() {
    socket.disconnect();

    window.location.reload();
}

// ========================================
// KEMBALI KE DASHBOARD
// ========================================

function goDashboard() {
    socket.disconnect();

    window.location.href = "dashboard.html";
}

// ========================================
// MEMULAI PERMAINAN MULTIPLAYER
// ========================================

function startMultiplayerGame() {
    playSound("click");

    if (!isHost) {
        return;
    }

    if (!currentRoomCode) {
        message.textContent = "Kamu belum masuk ke room.";
        return;
    }

    const category = multiplayerCategory.value;
    const difficulty = multiplayerDifficulty.value;

    startGameButton.disabled = true;
    startGameButton.textContent = "Memulai...";

    socket.emit("startMultiplayerGame", {
        category: category,
        difficulty: difficulty
    });
}

// ========================================
// MENERIMA PERTANDINGAN DARI SERVER
// ========================================

socket.on("multiplayerGameStarted", (data) => {
    console.log("PERTANDINGAN DITERIMA:", data);
    console.log("JUMLAH SOAL:", data.questions?.length);

    playSound("start");

    multiplayerQuestions = data.questions;
    currentQuestionIndex = 0;

    multiplayerTimeLimit = data.timeLimit;
    timeLeft = multiplayerTimeLimit;

    roomSelection.classList.add("hidden");
    waitingRoom.classList.add("hidden");
    gameArea.classList.remove("hidden");

    console.log("ROOM SELECTION:", roomSelection.className);
    console.log("WAITING ROOM:", waitingRoom.className);
    console.log("GAME AREA:", gameArea.className);
    console.log("GAME AREA ELEMENT:", gameArea);

    startGameButton.disabled = false;
    startGameButton.textContent = "Mulai Permainan";

    opponentStatus.textContent = "Pertandingan dimulai!";

    tampilkanSoalMultiplayer();
});

// ========================================
// MENAMPILKAN SOAL MULTIPLAYER
// ========================================

function tampilkanSoalMultiplayer() {
    console.log("=== MENAMPILKAN SOAL ===");
    console.log("Indeks soal:", currentQuestionIndex);
    console.log("Jumlah soal:", multiplayerQuestions.length);

    if (currentQuestionIndex >= multiplayerQuestions.length) {
        console.log("Semua soal sudah selesai.");
        return;
    }

    clearInterval(multiplayerTimer);

    hasAnswered = false;

    const question = multiplayerQuestions[currentQuestionIndex];

    console.log("DATA SOAL:", question);

    if (!question || !question.question || !Array.isArray(question.options)) {
        console.error("FORMAT DATA SOAL TIDAK SESUAI:", question);
        gameQuestion.textContent = "Soal gagal dimuat.";
        return;
    }

    questionNumber.textContent = currentQuestionIndex + 1;
    gameQuestion.textContent = question.question;

    gameFeedback.textContent = "";
    opponentStatus.textContent = "Menunggu jawaban pemain lain...";

    gameOptions.innerHTML = "";

    question.options.forEach((option, index) => {
        const button = document.createElement("button");

        button.textContent = option;

        button.addEventListener("click", () => {
            pilihJawabanMultiplayer(index);
        });

        gameOptions.appendChild(button);
    });

    console.log("TEKS SOAL:", gameQuestion.textContent);
    console.log("JUMLAH TOMBOL JAWABAN:", gameOptions.children.length);

    timeLeft = multiplayerTimeLimit;
    gameTimer.textContent = timeLeft;

    multiplayerTimer = setInterval(() => {
        timeLeft--;

        gameTimer.textContent = timeLeft;

        if (timeLeft <= 0) {
            clearInterval(multiplayerTimer);

            if (!hasAnswered) {
                pilihJawabanMultiplayer(-1);
            }
        }
    }, 1000);
}

// ========================================
// MEMILIH JAWABAN MULTIPLAYER
// ========================================

function pilihJawabanMultiplayer(answerIndex) {
    if (hasAnswered) return;

    hasAnswered = true;

    clearInterval(multiplayerTimer);

    if (answerIndex === -1) {
        playSound("timeout");
    } else {
        playSound("click");
    }

    const buttons = gameOptions.querySelectorAll("button");

    buttons.forEach(button => {
        button.disabled = true;
    });

    socket.emit("submitMultiplayerAnswer", {
        answerIndex: answerIndex
    });

    gameFeedback.textContent = "Jawaban terkirim...";
}

// ========================================
// MENERIMA HASIL JAWABAN
// ========================================

socket.on("multiplayerAnswerReceived", (data) => {
    if (data.isCorrect) {
        playSound("correct");
        gameFeedback.textContent = "Jawaban kamu benar!";
    } else {
        playSound("wrong");
        gameFeedback.textContent = "Jawaban kamu salah!";
    }
});

// ========================================
// MENUNGGU PEMAIN LAIN
// ========================================

socket.on("multiplayerWaiting", (data) => {
    opponentStatus.textContent = data.message;
});

// ========================================
// HASIL SETIAP RONDE
// ========================================

socket.on("multiplayerRoundResult", (data) => {
    clearInterval(multiplayerTimer);

    opponentStatus.textContent =
        `Soal ${data.questionNumber} selesai!`;

    if (data.scores.length >= 2) {
        playerOneName.textContent = data.scores[0].name;
        playerOneScore.textContent = data.scores[0].score;

        playerTwoName.textContent = data.scores[1].name;
        playerTwoScore.textContent = data.scores[1].score;
    }
});

// ========================================
// PINDAH KE SOAL BERIKUTNYA
// ========================================

socket.on("multiplayerNextQuestion", (data) => {
    playSound("next");

    currentQuestionIndex = data.questionIndex;

    tampilkanSoalMultiplayer();
});

// ========================================
// HASIL AKHIR MULTIPLAYER
// ========================================

socket.on("multiplayerGameFinished", (data) => {
    clearInterval(multiplayerTimer);

    playSound("finish");

    gameOptions.innerHTML = "";

    const scores = data.scores;

    const playerOne = scores[0];
    const playerTwo = scores[1];

    let resultText = "";

    if (playerOne.score > playerTwo.score) {
        resultText = `🏆 ${playerOne.name} MENANG!`;

    } else if (playerTwo.score > playerOne.score) {
        resultText = `🏆 ${playerTwo.name} MENANG!`;

    } else {
        resultText = "🤝 HASIL SERI!";
    }

    gameQuestion.textContent = resultText;

    gameFeedback.textContent =
        `${playerOne.name}: ${playerOne.score} poin | ` +
        `${playerTwo.name}: ${playerTwo.score} poin`;

    opponentStatus.textContent = "Pertandingan selesai!";

    playerOneScore.textContent = playerOne.score;
    playerTwoScore.textContent = playerTwo.score;

    const dashboardButton = document.createElement("button");

    dashboardButton.textContent = "Kembali ke Dashboard";

    dashboardButton.addEventListener("click", () => {
        goDashboard();
    });

    gameOptions.appendChild(dashboardButton);
});

// ========================================
// PERTANDINGAN DIBATALKAN
// ========================================

socket.on("multiplayerGameAborted", (data) => {
    clearInterval(multiplayerTimer);

    playSound("cancel");

    gameOptions.innerHTML = "";

    gameQuestion.textContent = "PERTANDINGAN DIBATALKAN";

    gameFeedback.textContent = data.message;

    opponentStatus.textContent = "Koneksi pemain terputus.";

    const dashboardButton = document.createElement("button");

    dashboardButton.textContent = "Kembali ke Dashboard";

    dashboardButton.addEventListener("click", () => {
        goDashboard();
    });

    gameOptions.appendChild(dashboardButton);
});
