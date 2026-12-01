import { auth, db } from "./firebase.js";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const DRAFT = "dermis_pending_booking";

function getReturnUrl() {
  const params = new URLSearchParams(window.location.search);
  const requested = params.get("return");

  if (requested === "reservas.html" ||
      requested === "/reservas.html") {
    return "/reservas.html";
  }

  return localStorage.getItem(DRAFT)
    ? "/reservas.html"
    : "/index.html";
}

function message(text, form) {
  const el = form?.querySelector("#formMessage");
  if (el) el.textContent = text;
}

const register = document.getElementById("registerForm");

if (register) {
  register.addEventListener("submit", async (e) => {
    e.preventDefault();

    const d = Object.fromEntries(new FormData(register));
    const email = d.email.trim().toLowerCase();
    const firstName = d.firstName.trim();
    const lastName = d.lastName.trim();

    if (d.password !== d.confirm) {
      return message("Las contraseñas no coinciden.", register);
    }

    if (d.password.length < 8) {
      return message(
        "La contraseña debe tener al menos 8 caracteres.",
        register
      );
    }

    const button = register.querySelector("button");
    button.disabled = true;
    message("Creando tu cuenta...", register);

    try {
      const credential = await createUserWithEmailAndPassword(
        auth,
        email,
        d.password
      );

      await updateProfile(credential.user, {
        displayName: `${firstName} ${lastName}`
      });

      await setDoc(doc(db, "users", credential.user.uid), {
        firstName,
        lastName,
        age: Number(d.age),
        email,
        createdAt: serverTimestamp()
      });

      message("¡Cuenta creada! Volviendo a tu reserva...", register);

      window.location.replace(getReturnUrl());

    } catch (error) {
      console.error(error);

      const errors = {
        "auth/email-already-in-use":
          "Ya existe una cuenta con ese correo.",
        "auth/invalid-email":
          "El correo electrónico no es válido.",
        "auth/weak-password":
          "La contraseña es demasiado débil.",
        "auth/network-request-failed":
          "No hay conexión. Intentá nuevamente."
      };

      message(
        errors[error.code] ||
        "No se pudo crear la cuenta. Revisá los datos e intentá nuevamente.",
        register
      );

      button.disabled = false;
    }
  });
}

const login = document.getElementById("loginForm");

if (login) {
  login.addEventListener("submit", async (e) => {
    e.preventDefault();

    const d = Object.fromEntries(new FormData(login));
    const email = d.email.trim().toLowerCase();
    const button = login.querySelector("button");

    button.disabled = true;
    message("Iniciando sesión...", login);

    try {
      const credential = await signInWithEmailAndPassword(
        auth, email, d.password
      );

      const adminDoc = await getDoc(
        doc(db, "admins", credential.user.uid)
      );

      if (adminDoc.exists()) {
        window.location.replace("/admin/index.html");
        return;
      }

      message("¡Sesión iniciada! Volviendo...", login);
      window.location.replace(getReturnUrl());

    } catch (error) {
      console.error(error);

      const errors = {
        "auth/invalid-credential":
          "Correo o contraseña incorrectos.",
        "auth/user-not-found":
          "No existe una cuenta con ese correo.",
        "auth/wrong-password":
          "La contraseña es incorrecta.",
        "auth/invalid-email":
          "El correo electrónico no es válido.",
        "auth/network-request-failed":
          "No hay conexión. Intentá nuevamente."
      };

      message(
        errors[error.code] ||
        "No se pudo iniciar sesión. Intentá nuevamente.",
        login
      );

      button.disabled = false;
    }
  });
}
