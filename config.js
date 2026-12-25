// ===== Deine Firebase-Werte (Schritt 4 der Anleitung) =====
// Ersetze den Block zwischen den geschweiften Klammern durch deinen
// "firebaseConfig"-Block aus der Firebase-Konsole.
self.FIREBASE_CONFIG = {
  apiKey: "AIzaSyCRTutn9HPDaNA9sk9aOWwW9-YNLt_tqtU",
  authDomain: "accountability-e48ba.firebaseapp.com",
  projectId: "accountability-e48ba",
  storageBucket: "accountability-e48ba.firebasestorage.app",
  messagingSenderId: "120181871775",
  appId: "1:120181871775:web:82947bc1d695ede0387eaa"
};

// Web-Push-Schlüssel (Schritt 6): Firebase → Projekteinstellungen →
// Cloud Messaging → Web-Push-Zertifikate → "Schlüsselpaar"
self.VAPID_KEY = "BEjzShp9ZClMurYHfJFUYImYlD9jgL0wbkSd_Wih2AmxPvwXebZAxl2Lzhs3pXeC8ZXclUXtEMa58kns4blEnS4";

// Admin-Konto (Nutzer-UID aus Firebase → Authentication → Nutzer).
// Nur dieses Konto sieht „Nutzer verwalten“ und darf freischalten/sperren.
self.ADMIN_UID = "ud9wMByEeXNqO2Ef8voLVg0RYHi2";
