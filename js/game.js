
// ========================================
// DANZ-LOGIKA - GAME SYSTEM + SOUND
// ========================================

// PILIHAN GAME
let selectedCategory = "logic";
let selectedDifficulty = "easy";

// DATA PERMAINAN
let questions = [];
let currentQuestion = 0;
let score = 0;
let correctCount = 0;
let timer;
let timeLeft = 20;
let answered = false;
let resultSaved = false;

// ========================================
// SOUND SYSTEM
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

function playTone(frequency, duration = 0.15, type = "sine", volume = 0.08) {
    if (!soundEnabled) return;

    const context = getAudioContext();
    if (!context) return;

    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);

    gain.gain.setValueAtTime(volume, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        context.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(context.destination);

    oscillator.start();
    oscillator.stop(context.currentTime + duration);
}

function playSound(sound) {
    if (!soundEnabled) return;

    switch (sound) {
        case "click":
            playTone(500, 0.08);
            break;

        case "correct":
            playTone(660, 0.12);
            setTimeout(() => playTone(880, 0.18), 100);
            break;

        case "wrong":
            playTone(280, 0.2, "triangle");
            break;

        case "timeout":
            playTone(220, 0.35, "sawtooth", 0.05);
            break;

        case "next":
            playTone(520, 0.1);
            break;

        case "start":
            playTone(440, 0.12);
            setTimeout(() => playTone(660, 0.12), 120);
            setTimeout(() => playTone(880, 0.2), 240);
            break;

        case "finish":
            playTone(523, 0.15);
            setTimeout(() => playTone(659, 0.15), 160);
            setTimeout(() => playTone(784, 0.25), 320);
            break;
    }
}

function toggleSound() {
    soundEnabled = !soundEnabled;

    localStorage.setItem("danzSound", soundEnabled);

    updateSoundButton();

    if (soundEnabled) {
        playSound("click");
    }
}

function updateSoundButton() {
    const button = document.getElementById("soundToggle");

    if (!button) return;

    button.textContent = soundEnabled
        ? "🔊 Suara: ON"
        : "🔇 Suara: OFF";
}

document.addEventListener("DOMContentLoaded", () => {
    updateSoundButton();
});

// DURASI BERDASARKAN KESULITAN
const difficultyTime = {
    easy: 20,
    medium: 15,
    hard: 10
};

// ========================================
// BANK SOAL
// ========================================

const questionBank = {

    logic: [
        { question: "Angka berikutnya dari pola 2, 4, 6, 8, ... adalah?", options: ["9", "10", "12", "14"], answer: "10" },
        { question: "Jika semua kucing adalah hewan, maka kucing termasuk?", options: ["Tumbuhan", "Hewan", "Benda", "Makanan"], answer: "Hewan" },
        { question: "Pola berikutnya: 1, 3, 5, 7, ...?", options: ["8", "9", "10", "11"], answer: "9" },
        { question: "Manakah yang berbeda dari kelompok berikut?", options: ["Apel", "Mangga", "Jeruk", "Meja"], answer: "Meja" },
        { question: "Jika hari ini Senin, 3 hari kemudian adalah?", options: ["Selasa", "Rabu", "Kamis", "Jumat"], answer: "Kamis" },
        { question: "Pola huruf A, C, E, G, ... berikutnya?", options: ["H", "I", "J", "K"], answer: "I" },
        { question: "Jika 5 orang membutuhkan 5 menit untuk membuat 5 benda, berapa menit 10 orang membuat 10 benda dengan kecepatan sama?", options: ["5 menit", "10 menit", "15 menit", "20 menit"], answer: "5 menit" },
        { question: "Semua burung memiliki sayap. Elang adalah burung. Jadi elang memiliki?", options: ["Sirip", "Sayap", "Tanduk", "Empat kaki"], answer: "Sayap" },
        { question: "Angka berikutnya: 3, 6, 12, 24, ...?", options: ["30", "36", "42", "48"], answer: "48" },
        { question: "Jika A lebih tinggi dari B dan B lebih tinggi dari C, siapa yang paling pendek?", options: ["A", "B", "C", "Sama tinggi"], answer: "C" }
    ],

    math: [
        { question: "Hasil dari 15 + 25 adalah?", options: ["30", "35", "40", "45"], answer: "40" },
        { question: "Hasil dari 12 × 5 adalah?", options: ["50", "55", "60", "65"], answer: "60" },
        { question: "Hasil dari 100 - 37 adalah?", options: ["53", "63", "73", "83"], answer: "63" },
        { question: "Berapakah hasil 144 ÷ 12?", options: ["10", "11", "12", "14"], answer: "12" },
        { question: "Hasil dari 8 × 8 adalah?", options: ["56", "64", "72", "81"], answer: "64" },
        { question: "Jika x + 7 = 15, nilai x adalah?", options: ["6", "7", "8", "9"], answer: "8" },
        { question: "Berapakah 25% dari 200?", options: ["25", "40", "50", "75"], answer: "50" },
        { question: "Hasil dari 15² adalah?", options: ["125", "200", "225", "250"], answer: "225" },
        { question: "Hasil dari 3/4 + 1/4 adalah?", options: ["1/2", "1", "1 1/2", "2"], answer: "1" },
        { question: "Jika 5x = 45, nilai x adalah?", options: ["5", "7", "9", "11"], answer: "9" }
    ],

    knowledge: [
        { question: "Apa ibu kota Indonesia?", options: ["Bandung", "Jakarta", "Surabaya", "Medan"], answer: "Jakarta" },
        { question: "Planet terbesar dalam tata surya adalah?", options: ["Mars", "Bumi", "Jupiter", "Venus"], answer: "Jupiter" },
        { question: "Siapa presiden pertama Indonesia?", options: ["Soeharto", "Soekarno", "Habibie", "Jokowi"], answer: "Soekarno" },
        { question: "Apa nama samudra terluas di dunia?", options: ["Atlantik", "Hindia", "Arktik", "Pasifik"], answer: "Pasifik" },
        { question: "Hewan yang dikenal sebagai raja hutan adalah?", options: ["Harimau", "Gajah", "Singa", "Serigala"], answer: "Singa" },
        { question: "Berapa jumlah sila dalam Pancasila?", options: ["3", "4", "5", "6"], answer: "5" },
        { question: "Bahasa pemrograman yang sering digunakan untuk pengembangan web adalah?", options: ["HTML", "CSS", "JavaScript", "Semua benar"], answer: "Semua benar" },
        { question: "Organ tubuh manusia yang berfungsi memompa darah adalah?", options: ["Paru-paru", "Jantung", "Hati", "Ginjal"], answer: "Jantung" },
        { question: "Negara yang terkenal dengan Menara Eiffel adalah?", options: ["Italia", "Jerman", "Prancis", "Belanda"], answer: "Prancis" },
        { question: "Apa nama galaksi tempat tata surya berada?", options: ["Andromeda", "Bima Sakti", "Sombrero", "Whirlpool"], answer: "Bima Sakti" }
    ],

    memory: [
        { question: "Perhatikan urutan: Merah, Biru, Hijau. Warna kedua adalah?", options: ["Merah", "Biru", "Hijau", "Kuning"], answer: "Biru" },
        { question: "Urutan angka 5, 8, 2, 9. Angka terakhir adalah?", options: ["5", "8", "2", "9"], answer: "9" },
        { question: "Kata: BUKU, MEJA, KURSI. Kata pertama adalah?", options: ["Buku", "Meja", "Kursi", "Lemari"], answer: "Buku" },
        { question: "Urutan: Apel, Mangga, Pisang, Jeruk. Buah ketiga adalah?", options: ["Apel", "Mangga", "Pisang", "Jeruk"], answer: "Pisang" },
        { question: "Angka: 7, 3, 9, 1, 4. Angka kedua adalah?", options: ["7", "3", "9", "1"], answer: "3" },
        { question: "Urutan warna: Hitam, Putih, Merah, Biru. Warna keempat adalah?", options: ["Hitam", "Putih", "Merah", "Biru"], answer: "Biru" },
        { question: "Kata: KOMPUTER, MOUSE, KEYBOARD. Kata kedua adalah?", options: ["Komputer", "Mouse", "Keyboard", "Monitor"], answer: "Mouse" },
        { question: "Urutan: 10, 20, 30, 40, 50. Angka keempat adalah?", options: ["20", "30", "40", "50"], answer: "40" },
        { question: "Urutan: Senin, Selasa, Rabu, Kamis. Hari ketiga adalah?", options: ["Senin", "Selasa", "Rabu", "Kamis"], answer: "Rabu" },
        { question: "Urutan: 2, 4, 6, 8, 10. Angka pertama adalah?", options: ["2", "4", "6", "8"], answer: "2" }
    ],

    speed: [
        { question: "Berapa hasil 10 + 5?", options: ["10", "15", "20", "25"], answer: "15" },
        { question: "Berapa jumlah hari dalam satu minggu?", options: ["5", "6", "7", "8"], answer: "7" },
        { question: "Apa warna langit cerah pada siang hari?", options: ["Merah", "Biru", "Hitam", "Hijau"], answer: "Biru" },
        { question: "Berapa hasil 9 × 3?", options: ["18", "21", "27", "30"], answer: "27" },
        { question: "Berapa jumlah bulan dalam satu tahun?", options: ["10", "11", "12", "13"], answer: "12" },
        { question: "Hewan yang menghasilkan susu adalah?", options: ["Sapi", "Ayam", "Ikan", "Ular"], answer: "Sapi" },
        { question: "Berapa hasil 50 ÷ 5?", options: ["5", "10", "15", "20"], answer: "10" },
        { question: "Huruf pertama dalam alfabet adalah?", options: ["A", "B", "C", "D"], answer: "A" },
        { question: "Berapakah hasil 7 + 8?", options: ["13", "14", "15", "16"], answer: "15" },
        { question: "Benda yang digunakan untuk melihat waktu adalah?", options: ["Buku", "Jam", "Meja", "Tas"], answer: "Jam" }
    ]
};

// ========================================
// PILIH KATEGORI
// ========================================

function selectCategory(category, element) {
    playSound("click");

    selectedCategory = category;

    document.querySelectorAll(".category-card").forEach(card => {
        card.classList.remove("active");
    });

    element.classList.add("active");
}

// ========================================
// PILIH KESULITAN
// ========================================

function selectDifficulty(difficulty, element) {
    playSound("click");

    selectedDifficulty = difficulty;

    document.querySelectorAll(".difficulty-card").forEach(card => {
        card.classList.remove("active");
    });

    element.classList.add("active");
}

// ========================================
// MULAI PERMAINAN
// ========================================

function startGame() {
    playSound("start");

    questions = questionBank[selectedCategory].map(question => ({
        ...question,
        options: [...question.options]
    }));

    currentQuestion = 0;
    score = 0;
    correctCount = 0;
    resultSaved = false;

    document.getElementById("setupScreen").classList.add("hidden");
    document.getElementById("resultScreen").classList.add("hidden");
    document.getElementById("quizScreen").classList.remove("hidden");

    showQuestion();
}

// ========================================
// TAMPILKAN PERTANYAAN
// ========================================

function showQuestion() {
    clearInterval(timer);

    answered = false;

    const question = questions[currentQuestion];

    document.getElementById("questionNumber").textContent =
        `Pertanyaan ${currentQuestion + 1}/10`;

    document.getElementById("scoreDisplay").textContent =
        `Skor: ${score}`;

    document.getElementById("progressFill").style.width =
        `${((currentQuestion + 1) / 10) * 100}%`;

    document.getElementById("questionText").textContent =
        question.question;

    document.getElementById("feedbackText").textContent = "";

    document.getElementById("nextBtn").classList.add("hidden");

    const answerContainer = document.getElementById("answerContainer");

    answerContainer.innerHTML = "";

    question.options.forEach(option => {
        const button = document.createElement("button");

        button.className = "answer-btn";
        button.textContent = option;

        button.onclick = () => checkAnswer(option, button);

        answerContainer.appendChild(button);
    });

    startTimer();
}

// ========================================
// TIMER
// ========================================

function startTimer() {
    timeLeft = difficultyTime[selectedDifficulty];

    const timerDisplay = document.getElementById("timerDisplay");

    timerDisplay.textContent = timeLeft;

    timer = setInterval(() => {
        timeLeft--;

        timerDisplay.textContent = timeLeft;

        if (timeLeft <= 0) {
            clearInterval(timer);

            if (!answered) {
                timeOut();
            }
        }
    }, 1000);
}

// ========================================
// CEK JAWABAN
// ========================================

function checkAnswer(selectedAnswer, selectedButton) {
    if (answered) return;

    answered = true;

    clearInterval(timer);

    const question = questions[currentQuestion];

    const buttons = document.querySelectorAll(".answer-btn");

    buttons.forEach(button => {
        button.disabled = true;

        if (button.textContent === question.answer) {
            button.classList.add("correct");
        }
    });

    const feedback = document.getElementById("feedbackText");

    if (selectedAnswer === question.answer) {
        playSound("correct");

        correctCount++;

        const points = selectedDifficulty === "easy" ? 10 :
                       selectedDifficulty === "medium" ? 15 : 20;

        score += points;

        feedback.textContent = `✓ Benar! Kamu mendapatkan ${points} poin.`;
        feedback.style.color = "#22c55e";

    } else {
        playSound("wrong");

        selectedButton.classList.add("wrong");

        feedback.textContent =
            `✗ Kurang tepat. Jawaban yang benar: ${question.answer}`;

        feedback.style.color = "#ef4444";
    }

    document.getElementById("scoreDisplay").textContent =
        `Skor: ${score}`;

    document.getElementById("nextBtn").classList.remove("hidden");
}

// ========================================
// WAKTU HABIS
// ========================================

function timeOut() {
    answered = true;

    playSound("timeout");

    const question = questions[currentQuestion];

    document.querySelectorAll(".answer-btn").forEach(button => {
        button.disabled = true;

        if (button.textContent === question.answer) {
            button.classList.add("correct");
        }
    });

    const feedback = document.getElementById("feedbackText");

    feedback.textContent =
        `⌛ Waktu habis! Jawaban benar: ${question.answer}`;

    feedback.style.color = "#ef4444";

    document.getElementById("nextBtn").classList.remove("hidden");
}

// ========================================
// PERTANYAAN BERIKUTNYA
// ========================================

function nextQuestion() {
    if (!answered) return;

    playSound("next");

    currentQuestion++;

    if (currentQuestion < questions.length) {
        showQuestion();
    } else {
        showResult();
    }
}

// ========================================
// SIMPAN HASIL PERMAINAN KE DATABASE
// ========================================

async function saveGameResult() {
    if (resultSaved) return;

    resultSaved = true;

    const token = localStorage.getItem("danzToken");

    if (!token) {
        console.error("Token login tidak ditemukan.");
        return;
    }

    try {
        const response = await fetch("http://localhost:3000/api/game/save", {
            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },

            body: JSON.stringify({
                category: selectedCategory,
                difficulty: selectedDifficulty,
                correctAnswers: correctCount
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Gagal menyimpan hasil.");
        }

        console.log("Hasil permainan berhasil disimpan:", result);

    } catch (error) {
        console.error("Kesalahan menyimpan hasil:", error.message);
    }
}

// ========================================
// HASIL PERMAINAN
// ========================================

function showResult() {
    clearInterval(timer);

    playSound("finish");

    document.getElementById("quizScreen").classList.add("hidden");
    document.getElementById("resultScreen").classList.remove("hidden");

    const accuracy = Math.round((correctCount / questions.length) * 100);

    document.getElementById("finalScore").textContent = score;
    document.getElementById("correctAnswers").textContent =
        `${correctCount}/10`;

    document.getElementById("accuracy").textContent =
        `${accuracy}%`;

    let message = "";

    if (accuracy >= 80) {
        message = "Luar biasa! Kemampuan logikamu sangat hebat!";
    } else if (accuracy >= 60) {
        message = "Bagus! Terus tingkatkan kemampuanmu!";
    } else {
        message = "Jangan menyerah! Terus berlatih dan coba lagi!";
    }

    document.getElementById("resultMessage").textContent = message;

    saveGameResult();
}

// ========================================
// MAIN LAGI
// ========================================

function playAgain() {
    playSound("click");

    document.getElementById("resultScreen").classList.add("hidden");
    document.getElementById("setupScreen").classList.remove("hidden");
}

// ========================================
// KEMBALI KE DASHBOARD
// ========================================

function goDashboard() {
    clearInterval(timer);

    window.location.href = "dashboard.html";
}

// ========================================
// KEMBALI KE PENGATURAN
// ========================================

function backToSetup() {
    playSound("click");

    clearInterval(timer);

    document.getElementById("quizScreen").classList.add("hidden");
    document.getElementById("setupScreen").classList.remove("hidden");
}
