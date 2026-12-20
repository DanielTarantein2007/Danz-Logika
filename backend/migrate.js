
require("dotenv").config();

const mysql = require("mysql2/promise");
const pg = require("./db");

async function migrateDatabase() {
    let localDB;

    try {
        console.log("Menghubungkan ke database Laragon...");

        localDB = await mysql.createConnection({
            host: process.env.LOCAL_DB_HOST,
            user: process.env.LOCAL_DB_USER,
            password: process.env.LOCAL_DB_PASSWORD,
            database: process.env.LOCAL_DB_NAME,
            port: Number(process.env.LOCAL_DB_PORT)
        });

        console.log("Laragon berhasil terhubung!");
        console.log("Mengambil data pengguna...");

        const [users] = await localDB.query(`
            SELECT id, name, email, password, created_at
            FROM users
            ORDER BY id
        `);

        console.log(`Ditemukan ${users.length} akun pengguna.`);

        for (const user of users) {
            await pg.query(
                `INSERT INTO users
                (id, name, email, password, created_at)
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT (id) DO UPDATE SET
                    name = EXCLUDED.name,
                    email = EXCLUDED.email,
                    password = EXCLUDED.password,
                    created_at = EXCLUDED.created_at`,
                [
                    user.id,
                    user.name,
                    user.email,
                    user.password,
                    user.created_at
                ]
            );
        }

        console.log("Data pengguna berhasil dipindahkan!");
        console.log("Mengambil riwayat permainan...");

        const [histories] = await localDB.query(`
            SELECT
                id,
                user_id,
                category,
                difficulty,
                score,
                correct_answers,
                total_questions,
                accuracy,
                created_at
            FROM game_history
            ORDER BY id
        `);

        console.log(`Ditemukan ${histories.length} riwayat permainan.`);

        for (const history of histories) {
            await pg.query(
                `INSERT INTO game_history
                (
                    id,
                    user_id,
                    category,
                    difficulty,
                    score,
                    correct_answers,
                    total_questions,
                    accuracy,
                    created_at
                )
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                ON CONFLICT (id) DO UPDATE SET
                    user_id = EXCLUDED.user_id,
                    category = EXCLUDED.category,
                    difficulty = EXCLUDED.difficulty,
                    score = EXCLUDED.score,
                    correct_answers = EXCLUDED.correct_answers,
                    total_questions = EXCLUDED.total_questions,
                    accuracy = EXCLUDED.accuracy,
                    created_at = EXCLUDED.created_at`,
                [
                    history.id,
                    history.user_id,
                    history.category,
                    history.difficulty,
                    history.score,
                    history.correct_answers,
                    history.total_questions,
                    history.accuracy,
                    history.created_at
                ]
            );
        }

        console.log("Riwayat permainan berhasil dipindahkan!");

        // Menyesuaikan nomor ID otomatis PostgreSQL
        await pg.query(`
            SELECT setval(
                pg_get_serial_sequence('users', 'id'),
                COALESCE((SELECT MAX(id) FROM users), 1),
                EXISTS(SELECT 1 FROM users)
            )
        `);

        await pg.query(`
            SELECT setval(
                pg_get_serial_sequence('game_history', 'id'),
                COALESCE((SELECT MAX(id) FROM game_history), 1),
                EXISTS(SELECT 1 FROM game_history)
            )
        `);

        // Memeriksa jumlah data di Aiven
        const userCount = await pg.query(
            "SELECT COUNT(*) AS total FROM users"
        );

        const historyCount = await pg.query(
            "SELECT COUNT(*) AS total FROM game_history"
        );

        console.log("\n================================");
        console.log("PEMINDAHAN DATABASE SELESAI");
        console.log("================================");
        console.log("Total akun di Aiven:", userCount.rows[0].total);
        console.log("Total riwayat di Aiven:", historyCount.rows[0].total);
        console.log("================================");

    } catch (error) {
        console.error("\nPEMINDAHAN GAGAL!");
        console.error(error.message);

    } finally {
        if (localDB) {
            await localDB.end();
        }

        await pg.end();
    }
}

migrateDatabase();
