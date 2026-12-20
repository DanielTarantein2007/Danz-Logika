
// =================================
// DANZ-LOGIKA DASHBOARD
// =================================

// Mengambil data login dari browser
const token = localStorage.getItem("danzToken");

const playerName = document.getElementById("playerName");
const welcomeName = document.getElementById("welcomeName");
const logoutBtn = document.getElementById("logoutBtn");

// Elemen statistik
const totalGames = document.getElementById("totalGames");
const totalWins = document.getElementById("totalWins");
const totalPoints = document.getElementById("totalPoints");

// Elemen Game History
const historyBody = document.getElementById("historyBody");
const historyLoading = document.getElementById("historyLoading");
const historyEmpty = document.getElementById("historyEmpty");

// =================================
// MEMERIKSA LOGIN
// =================================

if (!token) {

    window.location.replace("index.html");

} else {

    fetch("http://localhost:3000/api/me", {
        headers: {
            "Authorization": "Bearer " + token
        }
    })
    .then(async response => {

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        return result;
    })
    .then(result => {

        // Menampilkan nama pemain
        playerName.textContent = result.user.name;
        welcomeName.textContent = result.user.name;

        // Memperbarui data pengguna
        localStorage.setItem(
            "danzUser",
            JSON.stringify(result.user)
        );

        // Mengambil statistik
        loadStatistics();

        // Mengambil riwayat permainan
        loadGameHistory();

    })
    .catch(error => {

        console.error("Dashboard error:", error);

        alert("Penyebab error: " + error.message);

        localStorage.removeItem("danzToken");
        localStorage.removeItem("danzUser");

        window.location.replace("index.html");
    });
}

// =================================
// MENGAMBIL STATISTIK PEMAIN
// =================================

async function loadStatistics() {

    try {

        const response = await fetch(
            "http://localhost:3000/api/game/stats",
            {
                headers: {
                    "Authorization": "Bearer " + token
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        totalGames.textContent = result.data.totalGames;
        totalWins.textContent = result.data.totalWins;
        totalPoints.textContent = result.data.totalPoints;

    } catch (error) {

        console.error("Gagal mengambil statistik:", error.message);

    }
}

// =================================
// MENGAMBIL RIWAYAT PERMAINAN
// =================================

async function loadGameHistory() {

    try {

        const response = await fetch(
            "http://localhost:3000/api/game/history",
            {
                headers: {
                    "Authorization": "Bearer " + token
                }
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        historyLoading.classList.add("hidden");

        historyBody.innerHTML = "";

        // Jika belum ada riwayat
        if (result.data.length === 0) {

            historyEmpty.classList.remove("hidden");

            return;
        }

        historyEmpty.classList.add("hidden");

        // Menampilkan data riwayat
        result.data.forEach((game, index) => {

            const row = document.createElement("tr");

            const categoryNames = {
                logic: "Logic",
                math: "Math",
                knowledge: "Knowledge",
                memory: "Memory",
                speed: "Speed"
            };

            const difficultyNames = {
                easy: "Easy",
                medium: "Medium",
                hard: "Hard"
            };

            const date = new Date(game.created_at);

            const formattedDate = date.toLocaleString("id-ID", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit"
            });

            const accuracy = Number(game.accuracy);

            const values = [
                index + 1,
                categoryNames[game.category] || game.category,
                difficultyNames[game.difficulty] || game.difficulty,
                game.score,
                `${game.correct_answers}/${game.total_questions}`,
                `${accuracy}%`,
                formattedDate
            ];

            values.forEach((value, cellIndex) => {

                const cell = document.createElement("td");

                if (cellIndex === 1) {

                    const badge = document.createElement("span");
                    badge.className = "history-category";
                    badge.textContent = value;
                    cell.appendChild(badge);

                } else if (cellIndex === 2) {

                    const badge = document.createElement("span");
                    badge.className = "history-difficulty";
                    badge.textContent = value;
                    cell.appendChild(badge);

                } else {

                    cell.textContent = value;

                    if (cellIndex === 3) {
                        cell.classList.add("history-score");
                    }

                    if (cellIndex === 5) {
                        cell.classList.add("history-accuracy");
                    }
                }

                row.appendChild(cell);

            });

            historyBody.appendChild(row);

        });

    } catch (error) {

        historyLoading.textContent =
            "Gagal memuat riwayat permainan. Silakan refresh halaman.";

        console.error("History error:", error.message);

    }
}

// =================================
// LOGOUT
// =================================

logoutBtn.addEventListener("click", () => {

    const confirmation = confirm("Apakah kamu yakin ingin logout?");

    if (confirmation) {

        localStorage.removeItem("danzToken");
        localStorage.removeItem("danzUser");

        window.location.replace("index.html");
    }

});

// =================================
// GAME MODE
// =================================

function selectMode(mode) {

    if (mode === "single") {
        window.location.href = "game.html";
    }

    if (mode === "multi") {
        window.location.href = "multiplayer.html";
    }

}
