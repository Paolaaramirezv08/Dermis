import { auth, db } from "../../js/firebase.js";

import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  updateDoc,
  runTransaction,
  deleteDoc,
  setDoc
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const content = document.getElementById("adminContent");
const loginForm = document.getElementById("adminLogin");

let bookings = [];
let users = [];
let reviews = [];
let settings = {};
let currentView = "dashboard";

const titles = {
  dashboard: "Resumen general",
  bookings: "Gestión de turnos",
  patients: "Pacientes registrados",
  reviews: "Opiniones",
  settings: "Configuración"
};

const $ = id => document.getElementById(id);

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  }[c]));
}

// LOGIN ADMINISTRADOR
if (loginForm) {
  loginForm.addEventListener("submit", async e => {
    e.preventDefault();

    const message = $("loginMessage");
    const button = loginForm.querySelector("button");
    const data = Object.fromEntries(new FormData(loginForm));

    message.textContent = "Verificando acceso...";
    button.disabled = true;

    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        data.email.trim(),
        data.password
      );

      const adminDoc = await getDoc(
        doc(db, "admins", credential.user.uid)
      );

      if (!adminDoc.exists()) {
        await signOut(auth);
        throw new Error("Este usuario no tiene permisos de administrador.");
      }

      location.href = "/admin/index.html";

    } catch (error) {
      message.textContent =
        error.code === "auth/invalid-credential"
          ? "Correo o contraseña incorrectos."
          : error.message || "No se pudo iniciar sesión.";

      button.disabled = false;
    }
  });
}

// PROTECCIÓN DEL PANEL
if (content) {
  onAuthStateChanged(auth, async user => {
    if (!user) {
      location.replace("/login.html?return=admin");
      return;
    }

    try {
      const adminDoc = await getDoc(
        doc(db, "admins", user.uid)
      );

      if (!adminDoc.exists()) {
        await signOut(auth);
        location.replace("/login.html?return=admin");
        return;
      }

      const userLabel = document.querySelector(".admin-user");
      if (userLabel) userLabel.textContent = user.email;

      document.querySelectorAll("[data-view]").forEach(button => {
        button.addEventListener("click", () => {
          render(button.dataset.view);
        });
      });

      $("logout")?.addEventListener("click", async () => {
        await signOut(auth);
        location.href = "/login.html?return=admin";
      });

      await loadData();
      render("dashboard");

    } catch (error) {
      content.innerHTML = `
        <section class="panel">
          <h2>No se pudo cargar el panel</h2>
          <p>${esc(error.message)}</p>
          <p>Revisá la conexión y las reglas de Firestore.</p>
        </section>`;
    }
  });
}

// CARGAR DATOS REALES
async function loadData() {
  const [b, u, r, s] = await Promise.all([
    getDocs(collection(db, "bookings")),
    getDocs(collection(db, "users")),
    getDocs(collection(db, "reviews")),
    getDoc(doc(db, "settings", "general"))
  ]);

  bookings = b.docs.map(d => ({ id: d.id, ...d.data() }));
  users = u.docs.map(d => ({ id: d.id, ...d.data() }));
  reviews = r.docs.map(d => ({ id: d.id, ...d.data() }));
  settings = s.exists() ? s.data() : {};
}

// CAMBIAR SECCIONES
async function render(view) {
  currentView = view;
  $("pageTitle").textContent = titles[view] || titles.dashboard;

  document.querySelectorAll("[data-view]").forEach(button => {
    button.classList.toggle("active", button.dataset.view === view);
  });

  try {
    await loadData();

    if (view === "dashboard") renderDashboard();
    if (view === "bookings") renderBookings();
    if (view === "patients") renderPatients();
    if (view === "reviews") renderReviews();
    if (view === "settings") renderSettings();

  } catch (error) {
    content.innerHTML = `
      <section class="panel">
        <h2>Error al cargar los datos</h2>
        <p>${esc(error.message)}</p>
      </section>`;
  }
}

// RESUMEN
function renderDashboard() {
  const active = bookings.filter(b => b.status !== "Cancelado");
  const pending = reviews.filter(r => !r.approved);

  content.innerHTML = `
    <div class="stats">
      <div class="stat">
        <small>Pacientes registrados</small>
        <strong>${users.length}</strong>
      </div>
      <div class="stat">
        <small>Turnos activos</small>
        <strong>${active.length}</strong>
      </div>
      <div class="stat">
        <small>Opiniones pendientes</small>
        <strong>${pending.length}</strong>
      </div>
      <div class="stat">
        <small>Turnos cancelados</small>
        <strong>${bookings.length - active.length}</strong>
      </div>
    </div>

    <section class="panel">
      <h2>Próximos turnos</h2>
      ${tableBookings(
        active.sort((a,b) =>
          (a.date + a.time).localeCompare(b.date + b.time)
        ).slice(0, 8)
      )}
    </section>
  `;
}

// TURNOS
function renderBookings() {
  content.innerHTML = `
    <section class="panel">
      <h2>Todos los turnos</h2>
      <div class="toolbar">
        <input id="searchBooking" placeholder="Buscar por paciente o correo">
        <input id="filterDate" type="date">
      </div>
      <div id="bookingTable">${tableBookings(bookings)}</div>
    </section>
  `;

  $("searchBooking").addEventListener("input", filterBookings);
  $("filterDate").addEventListener("change", filterBookings);
}

function tableBookings(arr) {
  return `
    <table class="data-table">
      <thead>
        <tr>
          <th>Paciente</th><th>Correo</th><th>Fecha</th>
          <th>Hora</th><th>Estado</th><th>Acción</th>
        </tr>
      </thead>
      <tbody>
        ${arr.map(b => `
          <tr>
            <td>${esc(b.name)}</td>
            <td>${esc(b.email)}</td>
            <td>${esc(b.date)}</td>
            <td>${esc(b.time)}</td>
            <td><span class="pill">${esc(b.status || "Reservado")}</span></td>
            <td>
              ${b.status === "Cancelado" ? "—" : `
                <button class="action" data-action="cancel"
                  data-id="${esc(b.id)}">Cancelar</button>
              `}
            </td>
          </tr>
        `).join("") || `
          <tr><td colspan="6">No hay turnos reservados.</td></tr>
        `}
      </tbody>
    </table>`;
}

function filterBookings() {
  const q = $("searchBooking").value.toLowerCase();
  const date = $("filterDate").value;

  const filtered = bookings.filter(b =>
    (`${b.name || ""} ${b.email || ""}`).toLowerCase().includes(q) &&
    (!date || b.date === date)
  );

  $("bookingTable").innerHTML = tableBookings(filtered);
}

// PACIENTES
function renderPatients() {
  content.innerHTML = `
    <section class="panel">
      <h2>Pacientes registrados</h2>
      <table class="data-table">
        <thead>
          <tr><th>Nombre</th><th>Apellido</th><th>Edad</th><th>Correo</th></tr>
        </thead>
        <tbody>
          ${users.map(u => `
            <tr>
              <td>${esc(u.firstName)}</td>
              <td>${esc(u.lastName)}</td>
              <td>${esc(u.age)}</td>
              <td>${esc(u.email)}</td>
            </tr>
          `).join("") || `
            <tr><td colspan="4">Todavía no hay pacientes.</td></tr>
          `}
        </tbody>
      </table>
    </section>`;
}

// OPINIONES
function renderReviews() {
  content.innerHTML = `
    <section class="panel">
      <h2>Moderación de opiniones</h2>
      <table class="data-table">
        <thead>
          <tr>
            <th>Paciente</th><th>Calificación</th>
            <th>Comentario</th><th>Estado</th><th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          ${reviews.map(r => `
            <tr>
              <td>${esc(r.name)}</td>
              <td>${"★".repeat(Number(r.rating) || 0)}</td>
              <td>${esc(r.comment)}</td>
              <td>
                <span class="pill ${r.approved ? "approved" : ""}">
                  ${r.approved ? "Aprobada" : "Pendiente"}
                </span>
              </td>
              <td>
                ${r.approved ? "" : `
                  <button class="action" data-action="approve"
                    data-id="${esc(r.id)}">Aprobar</button>
                `}
                <button class="action" data-action="delete-review"
                  data-id="${esc(r.id)}">Eliminar</button>
              </td>
            </tr>
          `).join("") || `
            <tr><td colspan="5">No hay opiniones todavía.</td></tr>
          `}
        </tbody>
      </table>
    </section>`;
}

// CONFIGURACIÓN
function renderSettings() {
  const v = settings;

  content.innerHTML = `
    <section class="panel">
      <h2>Información de la consultora</h2>
      <form class="settings-form" id="settingsForm">
        <label>Nombre de la consultora
          <input name="name" value="${esc(v.name || "Dermis Studio")}">
        </label>
        <label>Correo de contacto
          <input name="email" type="email" value="${esc(v.email || "")}">
        </label>
        <label>Dirección
          <input name="address" value="${esc(v.address || "")}">
        </label>
        <label>WhatsApp
          <input name="whatsapp" value="${esc(v.whatsapp || "")}">
        </label>
        <label>Instagram
          <input name="instagram" value="${esc(v.instagram || "")}">
        </label>
        <label>Horario de atención
          <input name="hours" value="${esc(v.hours || "Lunes a viernes, 08:00 a 17:00")}">
        </label>
        <button class="action">Guardar cambios</button>
        <p id="settingsMessage" class="empty"></p>
      </form>
    </section>`;

  $("settingsForm").addEventListener("submit", async e => {
    e.preventDefault();

    const button = e.currentTarget.querySelector("button");
    button.disabled = true;

    try {
      const values = Object.fromEntries(new FormData(e.currentTarget));

      await setDoc(doc(db, "settings", "general"), values, { merge: true });

      settings = values;
      $("settingsMessage").textContent = "¡Cambios guardados correctamente!";
    } catch (error) {
      $("settingsMessage").textContent = "Error: " + error.message;
    } finally {
      button.disabled = false;
    }
  });
}

// ACCIONES DEL PANEL
content?.addEventListener("click", async e => {
  const button = e.target.closest("[data-action]");
  if (!button) return;

  const id = button.dataset.id;
  const action = button.dataset.action;

  if (action === "cancel" && !confirm("¿Cancelar este turno?")) return;
  if (action === "delete-review" && !confirm("¿Eliminar esta opinión?")) return;

  button.disabled = true;

  try {
    if (action === "cancel") {
      const bookingRef = doc(db, "bookings", id);

      await runTransaction(db, async transaction => {
        const bookingSnapshot = await transaction.get(bookingRef);

        if (!bookingSnapshot.exists()) {
          throw new Error("El turno ya no existe.");
        }

        const booking = bookingSnapshot.data();
        let slotRef = null;
        let slotSnapshot = null;

        if (booking.slotId) {
          slotRef = doc(db, "availabilitySlots", booking.slotId);
          slotSnapshot = await transaction.get(slotRef);
        }

        transaction.update(bookingRef, {
          status: "Cancelado"
        });

        if (slotSnapshot?.exists()) {
          transaction.delete(slotRef);
        }
      });
    }

    if (action === "approve") {
      await updateDoc(doc(db, "reviews", id), {
        approved: true
      });
    }

    if (action === "delete-review") {
      await deleteDoc(doc(db, "reviews", id));
    }

    await render(currentView);

  } catch (error) {
    alert("No se pudo realizar la acción: " + error.message);
    button.disabled = false;
  }
});
