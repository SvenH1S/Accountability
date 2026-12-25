# Datenschutz – was die App speichert

**Gespeichert (in Firebase, Rechenzentrum Europa):**
- Benutzername (frei erfunden) und Passwort (nur verschlüsselt als Hash, niemand kann es lesen)
- Anzeigename – sichtbar nur für Mitglieder deiner Gruppen
- Deine Ziele mit Haken (Datum des Hakens) – sichtbar nur in den Gruppen, mit denen du sie teilst
- Deine To-dos mit Datum und Erinnerungseinstellung – nur für dich sichtbar
- Gruppen, Mitgliedschaften, Wochenabschlüsse und Strafbeträge
- Nur wenn du Erinnerungen aktivierst: eine Geräte-Kennung für Push-Nachrichten

**Nicht gespeichert:** E-Mail, Telefonnummer, echter Name (außer du wählst ihn als Anzeigename), Standort, Kontakte, Werbe-IDs. Keine Analyse-Tools, kein Tracking, keine Werbung. Schriften liegen in der App selbst (kein Google Fonts).

**Technisch unvermeidbar:**
- Firebase speichert zum Konto das Erstell- und letzte Anmeldedatum.
- Google (Firebase) und GitHub (Hosting) sehen beim Aufruf die IP-Adresse in ihren Server-Protokollen.
- Push-Nachrichten laufen über Google bzw. Apple.
- Die Daten sind nicht Ende-zu-Ende-verschlüsselt; der Betreiber des Firebase-Projekts (du) und Google könnten sie technisch einsehen.

**Löschen:** Zahnrad → „Konto & alle Daten löschen“ entfernt Name, Ziele, Mitgliedschaften, Geräte-Kennungen und das Konto. Gruppen, in denen du allein bist, werden ganz gelöscht. Strafeinträge in Gruppen anderer bleiben ohne deinen Namen stehen.
