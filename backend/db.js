require("dotenv").config();

const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");

const ca = fs.readFileSync(
    path.join(__dirname, "ca.pem"),
    "utf8"
);

const db = new Pool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT),

    ssl: {
        rejectUnauthorized: true,
        ca: ca
    },

    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
});

db.on("error", (err) => {
    console.error("PostgreSQL error:", err.message);
});

module.exports = db;