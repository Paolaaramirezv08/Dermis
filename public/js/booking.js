import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  runTransaction,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const calendar = document.getElementById("calendar");
const monthLabel = document.getElementById("monthLabel");
const selectedDateEl = document.getElementById("selectedDate");
const slotsEl = document.getElementById("slots");
const notice = document.getElementById("bookingNotice");

const names = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"
];

const hours = Array.from({ length: 9 }, (_, i) =>
  `${String(i + 8).padStart(2, "0")}:00`
);

const DRAFT = "dermis_pending_booking";

let view = new Date();
view.setDate(1);

let selected = null;
let selectedSlot = null;
let currentUser = null;
let occupiedSlots = new Set();

const key = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function saveDraft() {
  if (selected && selectedSlot) {
    localStorage.setItem(DRAFT, JSON.stringify({
      date: selected,
      time: selectedSlot
    }));
  }
}

function slotId(date, time) {
  return `${date}_${time.replace(":", "-")}`;
}

async function loadOccupiedSlots() {
  const snapshot = await getDocs(collection(db, "availabilitySlots"));
  occupiedSlots = new Set(snapshot.docs.map(item => item.id));
}

function draw() {
  if (!calendar) return;

  calendar.querySelectorAll(".day,.empty").forEach(el => el.remove());

  monthLabel.textContent =
    names[view.getMonth()] + " " + view.getFullYear();

  const offset = (view.getDay() + 6) % 7;
  const days = new Date(
    view.getFullYear(),
    view.getMonth() + 1,
    0
  ).getDate();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < offset; i++) {
    const empty = document.createElement("span");
    empty.className = "day empty";
    calendar.append(empty);
  }

  for (let n = 1; n <= days; n++) {
    const date = new Date(view.getFullYear(), view.getMonth(), n);
    const dateKey = key(date);
    const past = date < today;

    const daySlots = hours.filter(hour =>
      occupiedSlots.has(slotId(dateKey, hour))
    );

    const full = daySlots.length === hours.length;
    const button = document.createElement("button");

    button.className =
      "day" +
      (past ? " past" : "") +
      (full ? " full" : "") +
      (selected === dateKey ? " selected" : "");

    button.textContent = n;
    button.disabled = past || full;
    button.title = full
      ? "Sin turnos disponibles"
      : past
        ? "Fecha no disponible"
        : "Turnos disponibles";

    if (!past && !full) button.style.background = "#f4e8c5";

    button.addEventListener("click", () => {
      selected = dateKey;
      selectedSlot = null;
      notice.textContent = "";
      draw();
      drawSlots();
    });

    calendar.append(button);
  }
}

function drawSlots() {
  if (!selected) {
    selectedDateEl.textContent = "Seleccioná un día";
    return;
  }

  const [year, month, day] = selected.split("-").map(Number);

  selectedDateEl.textContent =
    `${day} de ${names[month - 1]} de ${year}`;

  slotsEl.innerHTML = "";

  hours.forEach(hour => {
    const button = document.createElement("button");
    const id = slotId(selected, hour);
    const taken = occupiedSlots.has(id);

    button.className = "slot";
    button.textContent = hour;
    button.disabled = taken;

    if (selectedSlot === hour) button.classList.add("selected");

    button.addEventListener("click", () => {
      selectedSlot = hour;
      saveDraft();
      drawSlots();
      confirmBooking();
    });

    slotsEl.append(button);
  });
}

function showLoginOptions() {
  notice.innerHTML = `
    <div class="booking-confirm">
      <strong>¡Ya casi tenés tu turno!</strong>
      <p>Para confirmar tu reserva, necesitás registrarte o iniciar sesión.</p>
      <div class="booking-actions">
        <a class="button button-primary" href="registro.html?return=reservas.html">
          Registrarme para confirmar
        </a>
        <a class="button button-outline" href="login.html?return=reservas.html">
          Ya tengo cuenta
        </a>
      </div>
    </div>
  `;
}

async function confirmBooking() {
  if (!selected || !selectedSlot) return;

  if (!currentUser) {
    saveDraft();
    showLoginOptions();
    return;
  }

  try {
    const customerProfile = await getDoc(
      doc(db, "users", currentUser.uid)
    );

    if (!customerProfile.exists()) {
      notice.textContent =
        "Esta cuenta no está registrada como cliente. Registrate para poder reservar.";
      return;
    }
  } catch (error) {
    console.error("No se pudo verificar el perfil del cliente:", error);
    notice.textContent =
      "No pudimos verificar tu cuenta. Intentá nuevamente.";
    return;
  }

  notice.innerHTML = `
    <div class="booking-confirm">
      <strong>¿Confirmás tu turno?</strong>
      <p>${selected} · ${selectedSlot}</p>
      <button class="button button-primary" id="confirmFinal">
        Confirmar turno
      </button>
    </div>
  `;

  document.getElementById("confirmFinal").addEventListener("click", async () => {
    const button = document.getElementById("confirmFinal");
    button.disabled = true;
    button.textContent = "Confirmando...";

    const date = selected;
    const time = selectedSlot;
    const id = slotId(date, time);
    const bookingRef = doc(collection(db, "bookings"));
    const slotRef = doc(db, "availabilitySlots", id);

    try {
      await runTransaction(db, async transaction => {
        const slotSnapshot = await transaction.get(slotRef);

        if (slotSnapshot.exists()) {
          throw new Error("SLOT_ALREADY_TAKEN");
        }

        const displayName =
          currentUser.displayName ||
          currentUser.email ||
          "Paciente";

        transaction.set(bookingRef, {
          uid: currentUser.uid,
          name: displayName,
          email: currentUser.email,
          date,
          time,
          slotId: id,
          status: "Reservado",
          createdAt: serverTimestamp()
        });

        transaction.set(slotRef, {
          date,
          time,
          bookingId: bookingRef.id
        });
      });

      occupiedSlots.add(id);
      localStorage.removeItem(DRAFT);

      notice.innerHTML = `
        <div class="booking-confirm">
          <strong>¡Tu turno quedó reservado!</strong>
          <p>Fecha: ${date} · Horario: ${time}</p>
          <p>Guardamos tu reserva correctamente.</p>
          <a class="button button-primary" href="index.html">Listo</a>
        </div>
      `;

      selectedSlot = null;
      draw();
      drawSlots();

    } catch (error) {
      console.error("Error al confirmar el turno:", error);

      if (error.message === "SLOT_ALREADY_TAKEN") {
        occupiedSlots.add(id);
        notice.textContent =
          "Ese horario acaba de ocuparse. Elegí otro.";
        selectedSlot = null;
        draw();
        drawSlots();
      } else {
        notice.textContent =
          "No pudimos confirmar el turno. Revisá tu conexión e intentá nuevamente.";
        button.disabled = false;
        button.textContent = "Confirmar turno";
      }
    }
  });
}

document.getElementById("prevMonth")?.addEventListener("click", () => {
  view.setMonth(view.getMonth() - 1);
  draw();
});

document.getElementById("nextMonth")?.addEventListener("click", () => {
  view.setMonth(view.getMonth() + 1);
  draw();
});

async function start() {
  try {
    await loadOccupiedSlots();
  } catch (error) {
    console.error("No se pudo consultar la disponibilidad:", error);
    notice.textContent =
      "No se pudo cargar la disponibilidad. Actualizá la página e intentá nuevamente.";
  }

  const draft = JSON.parse(localStorage.getItem(DRAFT) || "null");

  if (draft?.date && draft?.time) {
    selected = draft.date;
    selectedSlot = draft.time;

    const [year, month] = selected.split("-").map(Number);
    view = new Date(year, month - 1, 1);
  }

  draw();
  drawSlots();

  onAuthStateChanged(auth, user => {
    currentUser = user;

    if (draft && user) {
      notice.innerHTML = `
        Veo que estabas por reservar el ${draft.date} a las ${draft.time}.
        <button class="button button-primary" id="resumeBooking">
          Continuar reserva
        </button>
      `;

      document.getElementById("resumeBooking")
        ?.addEventListener("click", confirmBooking);
    } else if (draft && !user) {
      showLoginOptions();
    }
  });
}

start();
