
const USERS_KEY = "dermis_demo_users";
const SESSION_KEY = "dermis_demo_session";
const ADMIN = "paolaaramirezv08@gmail.com";

const getUsers = () =>
  JSON.parse(localStorage.getItem(USERS_KEY) || "[]");

const message = s => {
  const el = document.getElementById("formMessage");
  if (el) el.textContent = s;
};

// REGISTRO DE CLIENTES Y ADMINISTRADORA

const register = document.getElementById("registerForm");

if (register) {
  register.addEventListener("submit", e => {
    e.preventDefault();

    const d = Object.fromEntries(new FormData(register));
    const email = d.email.toLowerCase().trim();

    if (d.password !== d.confirm) {
      return message("Las contraseñas no coinciden.");
    }

    if (d.password.length < 8) {
      return message("La contraseña debe tener al menos 8 caracteres.");
    }

    const users = getUsers();

    if (users.some(u => u.email.toLowerCase() === email)) {
      return message("Ya existe una cuenta con ese correo.");
    }

    const user = {
      firstName: d.firstName.trim(),
      lastName: d.lastName.trim(),
      age: Number(d.age),
      email,
      password: d.password
    };

    users.push(user);

    localStorage.setItem(USERS_KEY, JSON.stringify(users));

    const isAdmin = email === ADMIN;

    localStorage.setItem(SESSION_KEY, JSON.stringify({
      email,
      firstName: user.firstName,
      lastName: user.lastName,
      admin: isAdmin
    }));

    message("¡Cuenta creada correctamente!");

    setTimeout(() => {
      location.href = isAdmin
        ? "/admin/index.html"
        : "/index.html";
    }, 700);
  });
}

// INICIO DE SESIÓN COMPARTIDO

const login = document.getElementById("loginForm");

if (login) {
  login.addEventListener("submit", e => {
    e.preventDefault();

    const d = Object.fromEntries(new FormData(login));
    const email = d.email.toLowerCase().trim();

    const user = getUsers().find(
      u => u.email.toLowerCase() === email &&
           u.password === d.password
    );

    if (!user) {
      return message("Correo o contraseña incorrectos.");
    }

    const isAdmin = email === ADMIN;

    localStorage.setItem(SESSION_KEY, JSON.stringify({
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      admin: isAdmin
    }));

    location.href = isAdmin
      ? "/admin/index.html"
      : "/index.html";
  });
}
