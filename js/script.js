
// =================================
// DANZ-LOGIKA AUTHENTICATION UI
// =================================

const authOverlay = document.getElementById("authOverlay");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const authTitle = document.getElementById("authTitle");
const authSubtitle = document.getElementById("authSubtitle");
const authMessage = document.getElementById("authMessage");

// BUTTONS
const loginButton = document.querySelector(".btn-login");
const registerButton = document.querySelector(".btn-register");
const startButton = document.getElementById("startBtn");

const closeButton = document.getElementById("closeAuth");

const showRegister = document.getElementById("showRegister");
const showLogin = document.getElementById("showLogin");

// OPEN LOGIN
function openLogin() {
    authOverlay.classList.add("active");

    loginForm.classList.remove("hidden");
    registerForm.classList.add("hidden");

    authTitle.textContent = "Welcome Back!";
    authSubtitle.textContent = "Login to continue your challenge.";

    clearMessage();
}

// OPEN REGISTER
function openRegister() {
    authOverlay.classList.add("active");

    loginForm.classList.add("hidden");
    registerForm.classList.remove("hidden");

    authTitle.textContent = "Create Account";
    authSubtitle.textContent = "Join Danz-Logika and start playing.";

    clearMessage();
}

// CLOSE MODAL
function closeAuthModal() {
    authOverlay.classList.remove("active");
    loginForm.reset();
    registerForm.reset();
    clearMessage();
}

// CLEAR MESSAGE
function clearMessage() {
    authMessage.textContent = "";
    authMessage.className = "auth-message";
}

// SHOW MESSAGE
function showMessage(message, type) {
    authMessage.textContent = message;
    authMessage.className = "auth-message " + type;
}

// BUTTON EVENTS
loginButton.addEventListener("click", openLogin);

registerButton.addEventListener("click", openRegister);

startButton.addEventListener("click", openLogin);

closeButton.addEventListener("click", closeAuthModal);

showRegister.addEventListener("click", function(event) {
    event.preventDefault();
    openRegister();
});

showLogin.addEventListener("click", function(event) {
    event.preventDefault();
    openLogin();
});

// CLOSE WHEN CLICKING OUTSIDE
authOverlay.addEventListener("click", function(event) {
    if (event.target === authOverlay) {
        closeAuthModal();
    }
});

// REGISTER VALIDATION

registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (name.length < 3) {
        showMessage("Nama minimal 3 karakter!", "error");
        return;
    }

    if (password.length < 6) {
        showMessage("Password minimal 6 karakter!", "error");
        return;
    }

    if (password !== confirmPassword) {
        showMessage("Konfirmasi password tidak cocok!", "error");
        return;
    }

    try {
        const response = await fetch("http://localhost:3000/api/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: name,
                email: email,
                password: password
            })
        });

        const result = await response.json();

        if (!response.ok) {
            showMessage(result.message, "error");
            return;
        }

        showMessage(result.message, "success");
        registerForm.reset();

    } catch (error) {
        console.error("Register error:", error);
        showMessage("Tidak dapat terhubung ke server!", "error");
    }
});

/* ==============================
   LOGIN DANZ-LOGIKA
============================== */

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    if (!email || !password) {
        showMessage("Email dan password wajib diisi!", "error");
        return;
    }

    try {
        const response = await fetch("http://localhost:3000/api/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        const result = await response.json();

        if (!response.ok) {
            showMessage(result.message, "error");
            return;
        }

        // Menyimpan token dan data pengguna
        localStorage.setItem("danzToken", result.token);
        localStorage.setItem("danzUser", JSON.stringify(result.user));

        showMessage("Login berhasil! Mengalihkan ke Dashboard...", "success");

loginForm.reset();

setTimeout(() => {
    window.location.href = "dashboard.html";
}, 1000);

    } catch (error) {
        console.error("Login error:", error);
        showMessage("Tidak dapat terhubung ke server!", "error");
    }
});
