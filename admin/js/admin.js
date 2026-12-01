
const SESSION = "dermis_demo_session";
const USERS = "dermis_demo_users";
const BOOKINGS = "dermis_demo_bookings";
const REVIEWS = "dermis_demo_reviews";
const SETTINGS = "dermis_demo_settings";
const ADMIN = "paolaaramirezv08@gmail.com";

const read = k => JSON.parse(localStorage.getItem(k) || "[]");
const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));

// ======================================
// INICIO DE SESIÓN ADMINISTRADOR
// ======================================

const loginForm = document.getElementById("adminLogin");

if (loginForm) {
  loginForm.addEventListener("submit", e => {
    e.preventDefault();

    const d = Object.fromEntries(new FormData(loginForm));
    const email = d.email.toLowerCase().trim();

    if (email !== ADMIN) {
      document.getElementById("loginMessage").textContent =
        "Este correo no está autorizado para administrar el sitio.";
      return;
    }

    const user = read(USERS).find(
      u => u.email.toLowerCase() === email &&
           u.password === d.password
    );

    if (!user) {
      document.getElementById("loginMessage").textContent =
        "Correo o contraseña incorrectos.";
      return;
    }

    localStorage.setItem(SESSION, JSON.stringify({
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      admin: true
    }));

    location.href = "/admin/index.html";
  });
}

// ======================================
// VERIFICACIÓN DE ACCESO AL PANEL
// ======================================

const content = document.getElementById("adminContent");

if (content) {
  const s = JSON.parse(localStorage.getItem(SESSION) || "null");

  if (!s || s.email !== ADMIN || !s.admin) {
    location.href = "/admin/login.html";
  } else {
    document.querySelectorAll("[data-view]").forEach(b => {
      b.addEventListener("click", () => render(b.dataset.view));
    });

    document.getElementById("logout").onclick = () => {
      localStorage.removeItem(SESSION);
      location.href = "/admin/login.html";
    };

    render("dashboard");
  }
}

// ======================================
// MOSTRAR SECCIONES DEL PANEL
// ======================================

function render(view) {
  const titles = {
    dashboard: "Resumen general",
    bookings: "Gestión de turnos",
    patients: "Pacientes registrados",
    reviews: "Opiniones",
    settings: "Configuración"
  };

  document.getElementById("pageTitle").textContent =
    titles[view] || titles.dashboard;

  document.querySelectorAll("[data-view]").forEach(b => {
    b.classList.toggle("active", b.dataset.view === view);
  });

  const bs = read(BOOKINGS);
  const us = read(USERS);
  const rs = read(REVIEWS);

  if (view === "dashboard") {
    const active = bs.filter(b => b.status !== "Cancelado");

    content.innerHTML = `
      <div class="stats">
        <div class="stat">
          <small>Pacientes registrados</small>
          <strong>${us.length}</strong>
        </div>
        <div class="stat">
          <small>Turnos activos</small>
          <strong>${active.length}</strong>
        </div>
        <div class="stat">
          <small>Opiniones pendientes</small>
          <strong>${rs.filter(r => !r.approved).length}</strong>
        </div>
        <div class="stat">
          <small>Turnos cancelados</small>
          <strong>${bs.length - active.length}</strong>
        </div>
      </div>

      <section class="panel">
        <h2>Próximos turnos</h2>
        ${tableBookings(
          active.slice()
            .sort((a, b) =>
              (a.date + a.time).localeCompare(b.date + b.time)
            )
            .slice(0, 8)
        )}
      </section>

      <p class="empty">
        Los cambios de esta demo se guardan en este navegador.
      </p>
    `;
  }

  if (view === "bookings") {
    content.innerHTML = `
      <section class="panel">
        <h2>Todos los turnos</h2>

        <div class="toolbar">
          <input id="searchBooking"
            placeholder="Buscar por paciente o correo">

          <input id="filterDate" type="date">
        </div>

        <div id="bookingTable">
          ${tableBookings(bs)}
        </div>
      </section>
    `;

    document.getElementById("searchBooking").oninput = filterBookings;
    document.getElementById("filterDate").onchange = filterBookings;
  }

  if (view === "patients") {
    content.innerHTML = `
      <section class="panel">
        <h2>Pacientes registrados</h2>

        <table class="data-table">
          <thead>
            <tr>
              <th>Nombre</th>
              <th>Apellido</th>
              <th>Edad</th>
              <th>Correo</th>
            </tr>
          </thead>

          <tbody>
            ${us.map(u => `
              <tr>
                <td>${esc(u.firstName)}</td>
                <td>${esc(u.lastName)}</td>
                <td>${esc(u.age)}</td>
                <td>${esc(u.email)}</td>
              </tr>
            `).join("") || `
              <tr>
                <td colspan="4">Todavía no hay pacientes.</td>
              </tr>
            `}
          </tbody>
        </table>
      </section>
    `;
  }

  if (view === "reviews") {
    content.innerHTML = `
      <section class="panel">
        <h2>Moderación de opiniones</h2>

        <table class="data-table">
          <thead>
            <tr>
              <th>Paciente</th>
              <th>Calificación</th>
              <th>Comentario</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>

          <tbody>
            ${rs.map((r, i) => `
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
                  <button class="action"
                    onclick="approveReview(${i})">
                    Aprobar
                  </button>

                  <button class="action"
                    onclick="deleteReview(${i})">
                    Eliminar
                  </button>
                </td>
              </tr>
            `).join("") || `
              <tr>
                <td colspan="5">No hay opiniones todavía.</td>
              </tr>
            `}
          </tbody>
        </table>
      </section>
    `;
  }

  if (view === "settings") {
    const v = JSON.parse(
      localStorage.getItem(SETTINGS) || "{}"
    );

    content.innerHTML = `
      <section class="panel">
        <h2>Información de la consultora</h2>

        <p class="empty">
          Editá estos datos de prueba. Se guardan en este navegador.
        </p>

        <form class="settings-form" id="settingsForm">

          <label>
            Nombre de la consultora
            <input name="name"
              value="${esc(v.name || "Dermis Studio")}">
          </label>

          <label>
            Correo de contacto
            <input name="email" type="email"
              value="${esc(v.email || "")}">
          </label>

          <label>
            Dirección
            <input name="address"
              value="${esc(v.address || "")}">
          </label>

          <label>
            WhatsApp
            <input name="whatsapp"
              value="${esc(v.whatsapp || "")}">
          </label>

          <label>
            Instagram
            <input name="instagram"
              value="${esc(v.instagram || "")}">
          </label>

          <label>
            Horario de atención
            <input name="hours"
              value="${esc(v.hours || "Lunes a viernes, 08:00 a 17:00")}">
          </label>

          <button class="action">Guardar cambios</button>

          <p id="settingsMessage" class="empty"></p>
        </form>
      </section>
    `;

    document.getElementById("settingsForm").onsubmit = e => {
      e.preventDefault();

      write(
        SETTINGS,
        Object.fromEntries(new FormData(e.currentTarget))
      );

      document.getElementById("settingsMessage").textContent =
        "¡Cambios guardados en esta demo!";
    };
  }
}

// ======================================
// TABLA DE TURNOS
// ======================================

function tableBookings(arr) {
  return `
    <table class="data-table">
      <thead>
        <tr>
          <th>Paciente</th>
          <th>Correo</th>
          <th>Fecha</th>
          <th>Hora</th>
          <th>Estado</th>
          <th>Acción</th>
        </tr>
      </thead>

      <tbody>
        ${arr.map(b => `
          <tr>
            <td>${esc(b.name)}</td>
            <td>${esc(b.email)}</td>
            <td>${esc(b.date)}</td>
            <td>${esc(b.time)}</td>
            <td>
              <span class="pill">${esc(b.status)}</span>
            </td>
            <td>
              ${b.status === "Cancelado" ? "—" : `
                <button class="action"
                  onclick="cancelBooking(${JSON.stringify(b.id)})">
                  Cancelar
                </button>
              `}
            </td>
          </tr>
        `).join("") || `
          <tr>
            <td colspan="6">No hay turnos reservados.</td>
          </tr>
        `}
      </tbody>
    </table>
  `;
}

// ======================================
// BUSCAR TURNOS
// ======================================

function filterBookings() {
  const q = document.getElementById("searchBooking")
    .value.toLowerCase();

  const d = document.getElementById("filterDate").value;

  document.getElementById("bookingTable").innerHTML =
    tableBookings(
      read(BOOKINGS).filter(b =>
        (b.name + " " + b.email).toLowerCase().includes(q) &&
        (!d || b.date === d)
      )
    );
}

// ======================================
// CANCELAR TURNOS
// ======================================

function cancelBooking(id) {
  if (!confirm("¿Cancelar este turno?")) return;

  const all = read(BOOKINGS);
  const b = all.find(x => String(x.id) === String(id));

  if (b) b.status = "Cancelado";

  write(BOOKINGS, all);
  render("bookings");
}

// ======================================
// APROBAR OPINIONES
// ======================================

function approveReview(i) {
  const r = read(REVIEWS);

  if (r[i]) r[i].approved = true;

  write(REVIEWS, r);
  render("reviews");
}

// ======================================
// ELIMINAR OPINIONES
// ======================================

function deleteReview(i) {
  if (!confirm("¿Eliminar esta opinión?")) return;

  const r = read(REVIEWS);
  r.splice(i, 1);

  write(REVIEWS, r);
  render("reviews");
}

// ======================================
// PROTEGER TEXTO MOSTRADO
// ======================================

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}
