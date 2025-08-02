// Import Firebase SDKs
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, set, get, child } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import flatpickr from "https://cdn.skypack.dev/flatpickr";

// Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyCcrKH0PJ-3Jf9tcNzdBbESGCbS_b_22Gs",
  authDomain: "hairbooking-f134f.firebaseapp.com",
  databaseURL: "https://hairbooking-f134f-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "hairbooking-f134f",
  storageBucket: "hairbooking-f134f.appspot.com",
  messagingSenderId: "258485686379",
  appId: "1:258485686379:web:434a694c7e64c87262612e"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

// Υπολογισμός συνολικής τιμής
const serviceCheckboxes = document.querySelectorAll('.service');
const totalPriceEl = document.getElementById('totalPrice');

if (totalPriceEl && serviceCheckboxes.length > 0) {
  serviceCheckboxes.forEach(cb => {
    cb.addEventListener('change', () => {
      let total = 0;
      serviceCheckboxes.forEach(box => {
        if (box.checked) {
          total += parseFloat(box.dataset.price);
        }
      });
      totalPriceEl.textContent = `€${total}`;
    });
  });
}

// Περιορισμός ημερομηνίας (σήμερα έως 1 μήνα)
window.addEventListener('DOMContentLoaded', () => {
  const dateInput = document.getElementById('date');
  if (dateInput) {
    const today = new Date();
    const oneMonthLater = new Date();
    oneMonthLater.setMonth(today.getMonth() + 1);

    const format = (d) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    };

    dateInput.min = format(today);
    dateInput.max = format(oneMonthLater);
  }

  // Flatpickr για ώρα
  const timeInput = document.getElementById("time");
  if (timeInput) {
    flatpickr(timeInput, {
      enableTime: true,
      noCalendar: true,
      dateFormat: "H:i",
      time_24hr: true
    });
  }
});

// Αυτόματη συμπλήρωση στοιχείων βάσει τηλεφώνου
const phoneInput = document.getElementById('phone');
if (phoneInput) {
  phoneInput.addEventListener('blur', async () => {
    const phone = phoneInput.value.trim();
    if (phone.length < 6) return;

    const userRef = ref(db, `clients/${phone}`);
    const snapshot = await get(userRef);
    if (snapshot.exists()) {
      const data = snapshot.val();
      document.getElementById('name').value = data.name || '';
      document.getElementById('surname').value = data.surname || '';
    }
  });
}

// Υποβολή φόρμας κράτησης με έλεγχο χρονικής επικάλυψης
const bookingForm = document.getElementById('bookingForm');
if (bookingForm) {
  bookingForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const date = document.getElementById('date').value;
    const time = document.getElementById('time').value;
    const phone = document.getElementById('phone').value.trim();
    const name = document.getElementById('name').value.trim();
    const surname = document.getElementById('surname').value.trim();
    const hairdresser = document.querySelector('input[name="hairdresser"]:checked')?.value;
    const selectedServices = Array.from(document.querySelectorAll('.service:checked')).map(s => s.value);
    const total = totalPriceEl.textContent;

    if (!date || !time || !phone || !name || !surname || !hairdresser || selectedServices.length === 0) {
      alert('Συμπλήρωσε όλα τα πεδία και επίλεξε υπηρεσίες & κομμωτή.');
      return;
    }

    const timeToMinutes = (t) => {
      const [h, m] = t.split(':').map(Number);
      return h * 60 + m;
    };
    const selectedTimeMinutes = timeToMinutes(time);

    // Έλεγχος αν υπάρχει κράτηση με τον ίδιο κομμωτή ±30 λεπτά
    const bookingsRef = ref(db, `bookings/${date}`);
    const snapshot = await get(bookingsRef);
    if (snapshot.exists()) {
      const bookings = snapshot.val();
      for (const bookedTime in bookings) {
        const diff = Math.abs(timeToMinutes(bookedTime) - selectedTimeMinutes);
        if (diff < 30 && bookings[bookedTime][hairdresser]) {
          alert(`⚠️ Ο/Η ${hairdresser} έχει ήδη κράτηση σε κοντινή ώρα. Παρακαλώ επέλεξε άλλη ώρα ή κομμωτή.`);
          return;
        }
      }
    }

    // Αν όλα είναι εντάξει, καταχώρηση κράτησης
    const bookingRef = ref(db, `bookings/${date}/${time}/${hairdresser}`);
    await set(bookingRef, {
      phone,
      name,
      surname,
      services: selectedServices,
      total,
      timestamp: Date.now()
    });

    await set(ref(db, `clients/${phone}`), { name, surname });

    document.getElementById('successMessage').style.display = 'block';
    e.target.reset();
    totalPriceEl.textContent = '€0';
  });
}

// Κουμπί Login ανοίγει νέα καρτέλα
const loginBtn = document.getElementById("loginButton");
if (loginBtn) {
  loginBtn.addEventListener("click", () => {
    window.open("login.html", "_blank");
  });
}

// === THEME TOGGLE ===
function setTheme(mode) {
  const body = document.body;
  const lightBtn = document.getElementById('lightBtn');
  const darkBtn = document.getElementById('darkBtn');

  if (mode === 'dark') {
    body.classList.add('dark-mode');
    darkBtn.classList.add('active');
    lightBtn.classList.remove('active');
    localStorage.setItem("theme", "dark");
  } else {
    body.classList.remove('dark-mode');
    lightBtn.classList.add('active');
    darkBtn.classList.remove('active');
    localStorage.setItem("theme", "light");
  }
}

window.addEventListener("DOMContentLoaded", () => {
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme === "dark") {
    setTheme("dark");
  } else {
    setTheme("light");
  }
});

// ✅ Κάνει την setTheme διαθέσιμη στο HTML (για onclick)
window.setTheme = setTheme;
