
require("dotenv").config();

const http = require("http");
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { Server } = require("socket.io");
const db = require("./db");
const questionBank = require("./questionBank");

const app = express();
const PORT = process.env.PORT || 3000;

// ========================================
// HTTP SERVER DAN SOCKET.IO
// ========================================

const server = http.createServer(app);

const allowedOrigins = [
    "http://127.0.0.1:5500",
    "http://localhost:5500"
];

const io = new Server(server, {
    cors: {
        origin: allowedOrigins,
        methods: ["GET", "POST"]
    }
});

app.use(cors({
    origin: allowedOrigins
}));

app.use(express.json());

// ========================================
// HALAMAN PENGECEKAN SERVER
// ========================================

app.get("/", (req, res) => {
    res.send("Danz-Logika Backend Berhasil Berjalan!");
});

app.get("/api/test", (req, res) => {
    res.json({
        status: "success",
        message: "Backend Danz-Logika terdeteksi!"
    });
});

// ========================================
// TEST DATABASE POSTGRESQL
// ========================================

app.get("/api/db-test", async (req, res) => {
    try {
        const result = await db.query("SELECT 1 AS hasil");

        res.json({
            status: "success",
            message: "Database PostgreSQL Aiven berhasil terhubung!",
            data: result.rows
        });
    } catch (error) {
        console.error("Database error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Koneksi database gagal."
        });
    }
});

// ========================================
// API REGISTER
// ========================================

app.post("/api/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                status: "error",
                message: "Semua kolom wajib diisi!"
            });
        }

        if (name.trim().length < 3) {
            return res.status(400).json({
                status: "error",
                message: "Nama minimal 3 karakter!"
            });
        }

        if (password.length < 6) {
            return res.status(400).json({
                status: "error",
                message: "Password minimal 6 karakter!"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await db.query(
            "SELECT id FROM users WHERE email = $1",
            [normalizedEmail]
        );

        if (existingUser.rows.length > 0) {
            return res.status(409).json({
                status: "error",
                message: "Email sudah terdaftar!"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await db.query(
            `INSERT INTO users (name, email, password)
             VALUES ($1, $2, $3)`,
            [
                name.trim(),
                normalizedEmail,
                hashedPassword
            ]
        );

        res.status(201).json({
            status: "success",
            message: "Registrasi berhasil!"
        });

    } catch (error) {
        console.error("Register error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Terjadi kesalahan pada server."
        });
    }
});

// ========================================
// API LOGIN
// ========================================

app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                status: "error",
                message: "Email dan password wajib diisi!"
            });
        }

        const result = await db.query(
            "SELECT * FROM users WHERE email = $1",
            [email.trim().toLowerCase()]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                status: "error",
                message: "Email atau password salah!"
            });
        }

        const user = result.rows[0];

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                status: "error",
                message: "Email atau password salah!"
            });
        }

        const token = jwt.sign(
            {
                id: user.id,
                email: user.email
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            status: "success",
            message: "Login berhasil!",
            token: token,
            user: {
                id: user.id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Terjadi kesalahan pada server."
        });
    }
});

// ========================================
// API VERIFIKASI PENGGUNA
// ========================================

app.get("/api/me", async (req, res) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                status: "error",
                message: "Silakan login terlebih dahulu!"
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const result = await db.query(
            `SELECT id, name, email, created_at
             FROM users
             WHERE id = $1`,
            [decoded.id]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                status: "error",
                message: "Pengguna tidak ditemukan!"
            });
        }

        res.json({
            status: "success",
            user: result.rows[0]
        });

    } catch (error) {
        res.status(401).json({
            status: "error",
            message: "Sesi login tidak valid atau sudah berakhir."
        });
    }
});

// ========================================
// MIDDLEWARE AUTENTIKASI
// ========================================

function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({
            status: "error",
            message: "Silakan login terlebih dahulu!"
        });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.userId = decoded.id;
        next();

    } catch (error) {
        return res.status(401).json({
            status: "error",
            message: "Token tidak valid atau sudah berakhir."
        });
    }
}

// ========================================
// API MENYIMPAN HASIL SINGLE PLAYER
// ========================================

app.post("/api/game/save", authenticateToken, async (req, res) => {
    try {
        const { category, difficulty, correctAnswers } = req.body;

        const allowedCategories = [
            "logic", "math", "knowledge", "memory", "speed"
        ];

        const allowedDifficulties = [
            "easy", "medium", "hard"
        ];

        if (!allowedCategories.includes(category)) {
            return res.status(400).json({
                status: "error",
                message: "Kategori permainan tidak valid."
            });
        }

        if (!allowedDifficulties.includes(difficulty)) {
            return res.status(400).json({
                status: "error",
                message: "Tingkat kesulitan tidak valid."
            });
        }

        if (
            !Number.isInteger(correctAnswers) ||
            correctAnswers < 0 ||
            correctAnswers > 10
        ) {
            return res.status(400).json({
                status: "error",
                message: "Jumlah jawaban benar tidak valid."
            });
        }

        const pointsPerQuestion = {
            easy: 10,
            medium: 15,
            hard: 20
        };

        const score = correctAnswers * pointsPerQuestion[difficulty];
        const accuracy = (correctAnswers / 10) * 100;

        const result = await db.query(
            `INSERT INTO game_history
            (user_id, category, difficulty, score,
             correct_answers, total_questions, accuracy)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id`,
            [
                req.userId,
                category,
                difficulty,
                score,
                correctAnswers,
                10,
                accuracy
            ]
        );

        res.status(201).json({
            status: "success",
            message: "Hasil permainan berhasil disimpan!",
            data: {
                id: result.rows[0].id,
                score,
                correctAnswers,
                accuracy
            }
        });

    } catch (error) {
        console.error("Save game error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal menyimpan hasil permainan."
        });
    }
});

// ========================================
// API STATISTIK PEMAIN
// ========================================

app.get("/api/game/stats", authenticateToken, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT
                COUNT(*) AS "totalGames",
                COALESCE(
                    SUM(CASE WHEN accuracy >= 80 THEN 1 ELSE 0 END),
                    0
                ) AS "totalWins",
                COALESCE(SUM(score), 0) AS "totalPoints"
             FROM game_history
             WHERE user_id = $1`,
            [req.userId]
        );

        res.json({
            status: "success",
            data: result.rows[0]
        });

    } catch (error) {
        console.error("Stats error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal mengambil statistik pemain."
        });
    }
});

// ========================================
// API RIWAYAT PERMAINAN
// ========================================

app.get("/api/game/history", authenticateToken, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT
                id,
                category,
                difficulty,
                score,
                correct_answers,
                total_questions,
                accuracy,
                created_at
             FROM game_history
             WHERE user_id = $1
             ORDER BY created_at DESC
             LIMIT 20`,
            [req.userId]
        );

        res.json({
            status: "success",
            data: result.rows
        });

    } catch (error) {
        console.error("History error:", error.message);

        res.status(500).json({
            status: "error",
            message: "Gagal mengambil riwayat permainan."
        });
    }
});

// ========================================
// MULTIPLAYER - ROOM
// ========================================

const rooms = new Map();

// ========================================
// FUNGSI MEMULAI RONDE MULTIPLAYER
// ========================================

function startMultiplayerRound(roomCode) {
    const room = rooms.get(roomCode);

    if (!room || !room.gameStarted) return;

    clearTimeout(room.roundTimer);

    room.answers = {};
    room.roundId++;
    room.roundFinished = false;

    const currentRoundId = room.roundId;

    const timeLimit = {
        easy: 20000,
        medium: 15000,
        hard: 10000
    }[room.difficulty];

    room.roundTimer = setTimeout(() => {
        const currentRoom = rooms.get(roomCode);

        if (
            !currentRoom ||
            !currentRoom.gameStarted ||
            currentRoom.roundId !== currentRoundId
        ) {
            return;
        }

        currentRoom.players.forEach(player => {
            if (currentRoom.answers[player.id] === undefined) {
                currentRoom.answers[player.id] = {
                    isCorrect: false
                };

                io.to(roomCode).emit("multiplayerPlayerTimeout", {
                    playerId: player.id
                });
            }
        });

        finishMultiplayerRound(roomCode);

    }, timeLimit);
}

// ========================================
// FUNGSI MENYELESAIKAN RONDE MULTIPLAYER
// ========================================

function finishMultiplayerRound(roomCode) {
    const room = rooms.get(roomCode);

    if (
        !room ||
        !room.gameStarted ||
        room.roundFinished
    ) {
        return;
    }

    room.roundFinished = true;

    clearTimeout(room.roundTimer);

    const scores = room.players.map(player => ({
        id: player.id,
        name: player.name,
        score: room.scores[player.id].score,
        correctAnswers: room.scores[player.id].correctAnswers
    }));

    io.to(roomCode).emit("multiplayerRoundResult", {
        scores: scores,
        questionNumber: room.currentQuestion + 1,
        totalQuestions: room.questions.length
    });

    setTimeout(async () => {
        const currentRoom = rooms.get(roomCode);

        if (!currentRoom || !currentRoom.gameStarted) return;

        currentRoom.currentQuestion++;

        // ========================================
        // JIKA SEMUA SOAL SUDAH SELESAI
        // ========================================

        if (
            currentRoom.currentQuestion >=
            currentRoom.questions.length
        ) {
            currentRoom.gameStarted = false;

            const finalScores = currentRoom.players.map(player => ({
                id: player.id,
                name: player.name,
                score: currentRoom.scores[player.id].score,
                correctAnswers: currentRoom.scores[player.id].correctAnswers
            }));

            console.log("PERTANDINGAN SELESAI:", roomCode);

            try {
                for (const player of finalScores) {
                    const accuracy =
                        (player.correctAnswers /
                        currentRoom.questions.length) * 100;

                    await db.query(
                        `INSERT INTO game_history
                        (user_id, category, difficulty, score,
                         correct_answers, total_questions, accuracy)
                        VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                        [
                            player.id,
                            currentRoom.category,
                            currentRoom.difficulty,
                            player.score,
                            player.correctAnswers,
                            currentRoom.questions.length,
                            accuracy
                        ]
                    );

                    console.log(
                        `Hasil multiplayer ${player.name} berhasil disimpan.`
                    );
                }

                console.log("SEMUA HASIL MULTIPLAYER BERHASIL DISIMPAN.");

            } catch (error) {
                console.error(
                    "GAGAL MENYIMPAN HASIL MULTIPLAYER:",
                    error
                );
            }

            io.to(roomCode).emit("multiplayerGameFinished", {
                scores: finalScores
            });

            return;
        }

        // ========================================
        // LANJUT KE SOAL BERIKUTNYA
        // ========================================

        startMultiplayerRound(roomCode);

        io.to(roomCode).emit("multiplayerNextQuestion", {
            questionIndex: currentRoom.currentQuestion
        });

    }, 2000);
}

// ========================================
// AUTENTIKASI SOCKET.IO
// ========================================

io.use(async (socket, next) => {
    try {
        const token = socket.handshake.auth.token;

        if (!token) {
            return next(
                new Error("Token login tidak ditemukan.")
            );
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const result = await db.query(
            "SELECT id, name FROM users WHERE id = $1",
            [decoded.id]
        );

        if (result.rows.length === 0) {
            return next(
                new Error("Pengguna tidak ditemukan.")
            );
        }

        socket.user = result.rows[0];

        next();

    } catch (error) {
        console.error("Socket authentication error:", error.message);
        next(new Error("Sesi login tidak valid."));
    }
});

// ========================================
// KONEKSI PEMAIN SOCKET.IO
// ========================================

io.on("connection", (socket) => {
    console.log("Pemain terhubung:", socket.user.name);

    // ========================================
    // MEMBUAT ROOM
    // ========================================

    socket.on("createRoom", () => {
        let roomCode;

        do {
            roomCode = Math.random()
                .toString(36)
                .substring(2, 8)
                .toUpperCase();
        } while (rooms.has(roomCode));

        const room = {
            code: roomCode,
            hostId: socket.user.id,

            players: [
                {
                    id: socket.user.id,
                    name: socket.user.name
                }
            ],

            gameStarted: false,
            category: null,
            difficulty: null,
            questions: [],
            currentQuestion: 0,
            scores: {},
            answers: {},
            roundTimer: null,
            roundId: 0,
            roundFinished: false
        };

        rooms.set(roomCode, room);

        socket.join(roomCode);
        socket.roomCode = roomCode;

        socket.emit("roomCreated", {
            roomCode,
            players: room.players,
            isHost: true
        });

        console.log("Room dibuat:", roomCode);
    });

    // ========================================
    // BERGABUNG KE ROOM
    // ========================================

    socket.on("joinRoom", (data) => {
        const roomCode = String(data?.roomCode || "")
            .trim()
            .toUpperCase();

        const room = rooms.get(roomCode);

        if (!room) {
            return socket.emit("roomError", {
                message: "Room tidak ditemukan. Periksa kembali kode room."
            });
        }

        if (room.gameStarted) {
            return socket.emit("roomError", {
                message: "Pertandingan sudah dimulai."
            });
        }

        if (room.players.length >= 2) {
            return socket.emit("roomError", {
                message: "Room sudah penuh."
            });
        }

        if (
            room.players.some(
                player => player.id === socket.user.id
            )
        ) {
            return socket.emit("roomError", {
                message: "Kamu sudah berada di room ini."
            });
        }

        room.players.push({
            id: socket.user.id,
            name: socket.user.name
        });

        socket.join(roomCode);
        socket.roomCode = roomCode;

        socket.emit("roomJoined", {
            roomCode,
            players: room.players,
            isHost: false
        });

        io.to(roomCode).emit("roomUpdated", {
            players: room.players
        });

        console.log(
            socket.user.name,
            "bergabung ke room:",
            roomCode
        );
    });

    // ========================================
    // MEMULAI PERTANDINGAN
    // ========================================

    socket.on("startMultiplayerGame", (data) => {
        const roomCode = socket.roomCode;
        const room = rooms.get(roomCode);

        if (!room) {
            return socket.emit("roomError", {
                message: "Room tidak ditemukan."
            });
        }

        if (room.hostId !== socket.user.id) {
            return socket.emit("roomError", {
                message: "Hanya Host yang dapat memulai permainan."
            });
        }

        if (room.players.length !== 2) {
            return socket.emit("roomError", {
                message: "Permainan membutuhkan 2 pemain."
            });
        }

        if (room.gameStarted) {
            return socket.emit("roomError", {
                message: "Pertandingan sudah dimulai."
            });
        }

        const category = data?.category;
        const difficulty = data?.difficulty;

        const allowedCategories = [
            "logic", "math", "knowledge", "memory", "speed"
        ];

        const allowedDifficulties = [
            "easy", "medium", "hard"
        ];

        if (!allowedCategories.includes(category)) {
            return socket.emit("roomError", {
                message: "Kategori tidak valid."
            });
        }

        if (!allowedDifficulties.includes(difficulty)) {
            return socket.emit("roomError", {
                message: "Tingkat kesulitan tidak valid."
            });
        }

        const questions = questionBank[category];

        if (!questions || questions.length < 10) {
            return socket.emit("roomError", {
                message: "Bank soal tidak tersedia."
            });
        }

        const shuffledQuestions = [...questions]
            .sort(() => Math.random() - 0.5)
            .slice(0, 10);

        room.gameStarted = true;
        room.category = category;
        room.difficulty = difficulty;
        room.questions = shuffledQuestions;
        room.currentQuestion = 0;
        room.scores = {};
        room.answers = {};
        room.roundTimer = null;
        room.roundId = 0;
        room.roundFinished = false;

        room.players.forEach(player => {
            room.scores[player.id] = {
                name: player.name,
                score: 0,
                correctAnswers: 0
            };
        });

        console.log(
            "JUMLAH PEMAIN DALAM ROOM:",
            io.sockets.adapter.rooms.get(roomCode)?.size
        );

        console.log(
            "JUMLAH SOAL DIKIRIM:",
            shuffledQuestions.length
        );

        io.to(roomCode).emit("multiplayerGameStarted", {
            category,
            difficulty,
            totalQuestions: 10,

            timeLimit: {
                easy: 20,
                medium: 15,
                hard: 10
            }[difficulty],

            questions: shuffledQuestions.map(question => ({
                question: question.question,
                options: question.options
            }))
        });

        console.log(
            "Pertandingan dimulai:",
            roomCode,
            category,
            difficulty
        );

        startMultiplayerRound(roomCode);
    });

    // ========================================
    // MENERIMA DAN MEMERIKSA JAWABAN
    // ========================================

    socket.on("submitMultiplayerAnswer", (data) => {
        const roomCode = socket.roomCode;
        const room = rooms.get(roomCode);

        if (!room || !room.gameStarted) return;

        if (room.roundFinished) return;

        const playerId = socket.user.id;

        const playerExists = room.players.some(
            player => player.id === playerId
        );

        if (!playerExists) return;

        const question = room.questions[room.currentQuestion];

        if (!question) return;

        if (room.answers[playerId] !== undefined) return;

        const selectedAnswer = data?.answerIndex;

        if (
            !Number.isInteger(selectedAnswer) ||
            selectedAnswer < -1 ||
            selectedAnswer >= question.options.length
        ) {
            return;
        }

        const correctAnswer = question.answer;

        const isCorrect =
            selectedAnswer !== -1 &&
            (
                correctAnswer === selectedAnswer ||
                correctAnswer === question.options[selectedAnswer] ||
                correctAnswer === String.fromCharCode(65 + selectedAnswer)
            );

        room.answers[playerId] = {
            isCorrect: isCorrect
        };

        if (isCorrect) {
            const points = {
                easy: 10,
                medium: 15,
                hard: 20
            }[room.difficulty];

            room.scores[playerId].score += points;
            room.scores[playerId].correctAnswers++;
        }

        socket.emit("multiplayerAnswerReceived", {
            isCorrect: isCorrect,
            score: room.scores[playerId].score
        });

        const answeredPlayers = Object.keys(room.answers).length;

        if (answeredPlayers === room.players.length) {
            finishMultiplayerRound(roomCode);
        } else {
            socket.emit("multiplayerWaiting", {
                message: "Jawaban terkirim. Menunggu pemain lain..."
            });
        }
    });

    // ========================================
    // PEMAIN TERPUTUS
    // ========================================

    socket.on("disconnect", () => {
        const roomCode = socket.roomCode;

        if (!roomCode) return;

        const room = rooms.get(roomCode);

        if (!room) return;

        room.players = room.players.filter(
            player => player.id !== socket.user.id
        );

        if (room.gameStarted) {
            clearTimeout(room.roundTimer);

            room.gameStarted = false;

            io.to(roomCode).emit("multiplayerGameAborted", {
                message:
                    socket.user.name +
                    " terputus. Pertandingan dibatalkan."
            });

            rooms.delete(roomCode);

        } else if (room.players.length === 0) {
            rooms.delete(roomCode);

        } else {
            io.to(roomCode).emit("playerLeft", {
                players: room.players,
                message:
                    socket.user.name +
                    " meninggalkan room."
            });
        }

        console.log(
            socket.user.name,
            "terputus dari room:",
            roomCode
        );
    });
});

// ========================================
// MENJALANKAN SERVER
// ========================================

server.listen(PORT, "0.0.0.0", () => {
    console.log(`Server berjalan di port ${PORT}`);
});
