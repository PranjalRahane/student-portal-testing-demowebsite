async function login() {
    let username = document.getElementById("username").value.trim();
    let password = document.getElementById("password").value;
    let message = document.getElementById("message");

    if (username == "" || password == "") {
        message.innerHTML = "Please enter username and password";
        return;
    }

    try {
        const res = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        message.innerHTML = data.message;
        if (res.ok) {
            localStorage.setItem("token", data.token);
            setTimeout(() => window.location.href = "dashboard.html", 800);
        }
    } catch (e) {
        message.innerHTML = "Server error. Try again";
    }
}
