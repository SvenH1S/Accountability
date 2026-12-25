# Accountability-App – Einrichtung

Am besten am Computer. Dauer: ca. 30–45 Minuten. Alles ist kostenlos.

## Teil 1 – Firebase (Datenbank, Login, Push)

1. **Projekt anlegen:** console.firebase.google.com → „Projekt hinzufügen“ → Name `accountability` → Google Analytics ausschalten → Erstellen.
2. **Login einschalten:** Links „Build → Authentication“ → „Jetzt starten“ → „E-Mail/Passwort“ → aktivieren → Speichern. (Die App nutzt das technisch für Benutzername + Passwort – es wird keine echte E-Mail abgefragt.)
3. **Datenbank anlegen:** „Build → Firestore Database“ → „Datenbank erstellen“ → Standort `eur3 (Europe)` → „Im Produktionsmodus starten“.
4. **Regeln:** In Firestore Tab „Regeln“ → alles löschen → Inhalt der Datei `firestore.rules` einfügen → „Veröffentlichen“.
5. *(entfällt – Beitrittscodes erstellt die App jetzt selbst pro Gruppe)*
6. **Web-App registrieren:** Zahnrad → „Projekteinstellungen“ → unten „Meine Apps“ → Symbol `</>` → Name `accountability` → Registrieren. Den Block `firebaseConfig = { … }` kopieren und in `config.js` einfügen (Inhalt zwischen den geschweiften Klammern ersetzen).
7. **Push-Schlüssel:** Projekteinstellungen → Tab „Cloud Messaging“ → „Web-Push-Zertifikate“ → „Schlüsselpaar generieren“ → Schlüssel kopieren → in `config.js` bei `VAPID_KEY` einfügen.
8. **Dienstkonto-Schlüssel:** Projekteinstellungen → Tab „Dienstkonten“ → „Neuen privaten Schlüssel generieren“ → JSON-Datei wird heruntergeladen. Gut aufheben, niemandem schicken, nicht ins Repository hochladen.

## Teil 2 – GitHub (Hosting + Erinnerungen)

9. **Konto & Repository:** github.com → Konto erstellen → „New repository“ → Name `accountability` → **Public** → Create.
10. **Dateien hochladen:** „uploading an existing file“ → alle Dateien und Ordner aus dem ZIP hineinziehen (außer `.github`) → „Commit changes“.
11. **Erinnerungs-Workflow:** „Add file → Create new file“ → Name: `.github/workflows/reminders.yml` → Inhalt der gleichnamigen Datei aus dem ZIP einfügen → Commit.
12. **Seite einschalten:** Settings → Pages → Source „Deploy from a branch“ → Branch `main`, Ordner `/ (root)` → Save. Nach 1–2 Minuten ist die App unter `https://DEINNAME.github.io/accountability/` erreichbar.
13. **Domain freigeben:** Firebase → Authentication → Tab „Einstellungen“ → „Autorisierte Domains“ → `DEINNAME.github.io` hinzufügen.
14. **Geheimnis hinterlegen:** GitHub-Repo → Settings → „Secrets and variables → Actions“ → „New repository secret“ → Name `FIREBASE_SERVICE_ACCOUNT` → kompletten Inhalt der JSON-Datei aus Schritt 8 einfügen.
15. **App-Adresse hinterlegen:** Gleiche Seite → Tab „Variables“ → „New repository variable“ → Name `APP_URL` → Wert `https://DEINNAME.github.io/accountability/`.

## Teil 3 – Aufs Handy

16. **iPhone:** Adresse in Safari öffnen → Teilen → „Zum Home-Bildschirm“. Danach nur noch über das App-Symbol öffnen (nötig für Push, ab iOS 16.4).
    **Android:** In Chrome öffnen → Menü → „App installieren“.
17. **Benutzername + Passwort ausdenken** → „Konto erstellen“ → Anzeigenamen eingeben. Gut merken: Ohne E-Mail lässt sich ein Passwort nicht zurücksetzen.
18. **„Erste Woche anlegen“** (z. B. KW 52, 21.12.–31.12., Woche 4 von 4). Die Wochen gelten für alle Gruppen.
18b. **„+ Gruppe“** → Name, Strafbeträge (0 = ohne Geld) und Verteilung wählen → „Gruppe erstellen“. Du bekommst einen 6-stelligen Code.
18c. Unter **„Meine Ziele“** legst du deine Ziele an und wählst bei jedem, mit welchen Gruppen es geteilt wird. Einmal abhaken zählt in allen Gruppen.
18d. Unter **„To-dos“** legst du private Aufgaben mit Datum und Erinnerung an (am Tag selbst, am Vorabend oder an festen Wochentagen).
19. **Zahnrad → Erinnerungen aktivieren** → erlauben.
20. Bei jedem Ziel die **Erinnerungstage** antippen – nur dafür kommen Pushs.
21. **Test:** GitHub → Tab „Actions“ → „Erinnerungen“ → „Run workflow“.

## Teil 4 – Andere einladen

In der Gruppe → „Gruppe & Einladen“ → „Einladung kopieren“ und per WhatsApp schicken. Die andere Person öffnet den Link, erstellt ein Konto (nur Benutzername + Passwort), tippt auf „+ Gruppe“ und gibt den Code bei „Mit Code beitreten“ ein. Für jede Gruppe gibt es einen eigenen Code – so bleiben die Gruppen getrennt.

**Strafen-Verteilung pro Gruppe:**
- *Aufteilen:* Der Betrag wird auf alle anderen Mitglieder verteilt.
- *Voller Betrag:* Jedes andere Mitglied bekommt den vollen Betrag.
- *Gruppentopf:* Das Geld geht in einen gemeinsamen Topf.

## Gut zu wissen

- Erinnerungen kommen ca. 07:00 und 20:00 Uhr (im Sommer eine Stunde später). GitHub startet geplante Abläufe manchmal einige Minuten verspätet.
- Montags morgens kommt zusätzlich eine Erinnerung an offene Strafen, und wenn eine Woche vorbei, aber nicht abgeschlossen ist.
- Änderungen an der App: Datei auf GitHub mit dem Stift bearbeiten → nach ca. 1 Minute aktiv (evtl. App einmal schließen und neu öffnen).

- Was gespeichert wird und was nicht, steht in `DATENSCHUTZ.md`.
- Konto & alle Daten löschen: Zahnrad → „Konto & alle Daten löschen“.
