// Übersetzungen: Deutsch ist die Grundsprache, hier stehen Englisch und Spanisch.
// Die App übersetzt angezeigte Texte automatisch; eigene Inhalte (Ziele, Namen) bleiben unverändert.
(() => {
const LANGS = { de: 'Deutsch', en: 'English', es: 'Español' };
let L = 'de';
try { L = localStorage.getItem('lang') || '' } catch (e) {}
if (!LANGS[L]) { const n = (navigator.language || 'de').slice(0, 2); L = LANGS[n] ? n : 'de'; }
self.LANG = L; self.LANGS = LANGS;
document.documentElement.lang = L;

self.I18N_ARR = {
  de: { days: ['Mo','Di','Mi','Do','Fr','Sa','So'], wd: ['So','Mo','Di','Mi','Do','Fr','Sa'],
        mon: ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'] },
  en: { days: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], wd: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],
        mon: ['January','February','March','April','May','June','July','August','September','October','November','December'] },
  es: { days: ['Lu','Ma','Mi','Ju','Vi','Sá','Do'], wd: ['Do','Lu','Ma','Mi','Ju','Vi','Sá'],
        mon: ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'] }
}[L];

// Feste Texte: Deutsch → [Englisch, Spanisch]
const X = {
 'Passwort vergessen?':['Forgot password?', '¿Olvidaste la contraseña?'],
 'Passwort vergessen':['Forgot password', 'Contraseña olvidada'],
 'Benutzername':['Username', 'Usuario'],
 'Wiederherstellungscode':['Recovery code', 'Código de recuperación'],
 'Keinen Code? Dann bitte den Admin, dein Passwort zurückzusetzen.':['No code? Ask the admin to reset your password.', '¿Sin código? Pide al administrador que restablezca tu contraseña.'],
 'Passwort zurücksetzen':['Reset password', 'Restablecer contraseña'],
 'Mit diesem Code kannst du dein Passwort selbst zurücksetzen, falls du es vergisst. Speichere ihn jetzt, z. B. als Screenshot oder im Passwort-Manager. Er wird nur dieses eine Mal angezeigt.':['With this code you can reset your password yourself if you forget it. Save it now, e.g. as a screenshot or in a password manager. It is shown only this once.', 'Con este código puedes restablecer tu contraseña si la olvidas. Guárdalo ahora, p. ej. como captura o en un gestor de contraseñas. Solo se muestra esta vez.'],
 'Kopieren':['Copy', 'Copiar'],
 'Kopiert':['Copied', 'Copiado'],
 'Ich habe ihn gespeichert':['I’ve saved it', 'Lo he guardado'],
 'Bitte Benutzername und Code prüfen':['Please check username and code', 'Revisa el usuario y el código'],
 'Wird geprüft …':['Checking …', 'Comprobando …'],
 'Für diesen Benutzernamen gibt es keinen Wiederherstellungscode':['There is no recovery code for this username', 'No hay código de recuperación para este usuario'],
 'Der Code stimmt nicht':['The code is incorrect', 'El código no es correcto'],
 'Der Code ist veraltet – bitte den Admin fragen':['The code is outdated – please ask the admin', 'El código está desactualizado: pregunta al administrador'],
 'Zurücksetzen fehlgeschlagen':['Reset failed', 'No se pudo restablecer'],
 'Ein neuer Code ersetzt den alten. Der alte funktioniert danach nicht mehr.':['A new code replaces the old one. The old one will stop working.', 'Un código nuevo sustituye al anterior, que dejará de funcionar.'],
 'Mit dem Code kannst du ein vergessenes Passwort selbst zurücksetzen.':['With the code you can reset a forgotten password yourself.', 'Con el código puedes restablecer tú mismo una contraseña olvidada.'],
 'Code erstellen':['Create code', 'Crear código'],
 'Neuen Code erstellen':['Create new code', 'Crear código nuevo'],
 'Bitte einen neuen Wiederherstellungscode erstellen':['Please create a new recovery code', 'Crea un nuevo código de recuperación'],
 'Eingerichtet. Damit kannst du ein vergessenes Passwort selbst zurücksetzen.':['Set up. You can use it to reset a forgotten password yourself.', 'Configurado. Con él puedes restablecer tú mismo una contraseña olvidada.'],
 'Noch nicht eingerichtet. Ohne Code kann ein vergessenes Passwort nur der Admin zurücksetzen.':['Not set up yet. Without a code, only the admin can reset a forgotten password.', 'Aún no configurado. Sin código, solo el administrador puede restablecer una contraseña olvidada.'],
 'Sichere dein Konto: Erstelle einen Wiederherstellungscode für den Fall, dass du dein Passwort vergisst.':['Secure your account: create a recovery code in case you forget your password.', 'Protege tu cuenta: crea un código de recuperación por si olvidas la contraseña.'],
 'Erstellen':['Create', 'Crear'],
 'Passwort':['Password', 'Contraseña'],
 'Fertig':['Done', 'Listo'],
 'Vorläufiges Passwort für diesen Nutzer:':['Temporary password for this user:', 'Contraseña temporal para este usuario:'],
 'Es wird beim nächsten Lauf (ca. alle 15 Minuten) aktiv. Schneller: GitHub → Actions → „Passwort-Resets“ → „Run workflow“. Danach kann sich die Person damit anmelden und unter dem Zahnrad ein eigenes Passwort und einen neuen Wiederherstellungscode erstellen.':['It becomes active on the next run (about every 15 minutes). Faster: GitHub → Actions → “Passwort-Resets” → “Run workflow”. The person can then sign in with it and set their own password and a new recovery code under the gear icon.', 'Se activa en la próxima ejecución (aprox. cada 15 minutos). Más rápido: GitHub → Actions → «Passwort-Resets» → «Run workflow». Luego la persona puede entrar con ella y crear su propia contraseña y un nuevo código en el engranaje.'],
 'Lade …':['Loading …','Cargando …'],'Lade Gruppe …':['Loading group …','Cargando grupo …'],
 'Woche':['Week','Semana'],'Konto':['Account','Cuenta'],'Verlauf':['History','Historial'],
 'Einstellungen':['Settings','Ajustes'],'Meine Ziele':['My goals','Mis metas'],'To-dos':['To-dos','Tareas'],
 '+ Gruppe':['+ Group','+ Grupo'],'Gruppen verwalten':['Manage groups','Gestionar grupos'],
 'Vorherige Woche':['Previous week','Semana anterior'],'Nächste Woche':['Next week','Semana siguiente'],
 'Monatsziel':['Monthly goal','Meta del mes'],'Großes Ziel':['Big goal','Meta grande'],'Kleines Ziel':['Small goal','Meta pequeña'],
 '✓ erfüllt':['✓ achieved','✓ cumplida'],'✗ nicht erfüllt':['✗ not achieved','✗ no cumplida'],'✓ alles erledigt':['✓ all done','✓ todo hecho'],
 'Noch nichts eingetragen.':['Nothing added yet.','Aún no hay nada.'],
 '+ Monatsziel hinzufügen':['+ Add monthly goal','+ Añadir meta del mes'],'+ Ziel hinzufügen':['+ Add goal','+ Añadir meta'],
 'nur für mich':['just for me','solo para mí'],'täglich':['daily','a diario'],
 'Noch keine Woche angelegt.':['No week set up yet.','Aún no hay ninguna semana.'],
 'Erste Woche anlegen':['Create first week','Crear la primera semana'],
 'Diese Woche hast du noch keine Ziele.':['You have no goals this week yet.','Aún no tienes metas esta semana.'],
 'Hintergrundbild':['Wallpaper','Fondo de pantalla'],'Neue Woche':['New week','Nueva semana'],
 'Noch keine Gruppe':['No group yet','Aún no hay grupo'],
 'Erstelle eine Gruppe und lade jemanden mit dem Code ein, oder tritt mit einem Code bei.':['Create a group and invite someone with the code, or join with a code.','Crea un grupo e invita a alguien con el código, o únete con un código.'],
 'Gruppe erstellen / beitreten':['Create / join group','Crear / unirse a un grupo'],
 'Woche in dieser Gruppe abgeschlossen':['Week closed in this group','Semana cerrada en este grupo'],
 'Wieder öffnen':['Reopen','Reabrir'],'Die Woche ist vorbei. Zeit für die Abrechnung.':['The week is over. Time to settle up.','La semana terminó. Hora de hacer cuentas.'],
 'Abschließen':['Close week','Cerrar semana'],
 'Du hast noch keine Ziele mit dieser Gruppe geteilt. Neue Ziele hier werden automatisch geteilt; bestehende teilst du unter „Meine Ziele“.':['You haven’t shared any goals with this group yet. New goals added here are shared automatically; share existing ones under “My goals”.','Aún no has compartido metas con este grupo. Las metas nuevas aquí se comparten automáticamente; las existentes, en «Mis metas».'],
 'Gruppe & Einladen':['Group & invite','Grupo e invitar'],'Vorzeitig abschließen':['Close early','Cerrar antes'],
 'Offene Salden':['Open balances','Saldos pendientes'],'Gruppentopf offen / eingezahlt':['Group pot open / paid in','Bote del grupo pendiente / pagado'],
 'Nichts offen.':['Nothing open.','Nada pendiente.'],'Noch keine Zahlungen.':['No payments yet.','Aún no hay pagos.'],
 'Bezahlt':['Paid','Pagado'],'Rückgängig':['Undo','Deshacer'],'Gruppentopf':['Group pot','Bote del grupo'],
 'Sobald ihr die erste Woche abschließt, siehst du hier Erfüllungsquote, Serien und den Verlauf.':['Once you close your first week, you’ll see success rate, streaks and history here.','Cuando cerréis la primera semana, verás aquí la tasa de éxito, las rachas y el historial.'],
 'Erfüllt':['Achieved','Cumplido'],'Ziele':['Goals','Metas'],'Serie ohne Strafe':['Streak without penalty','Racha sin multa'],
 'Anmelden':['Sign in','Iniciar sesión'],'Konto erstellen':['Create account','Crear cuenta'],
 'Ohne E-Mail: Denk dir einfach einen Benutzernamen aus. Beim ersten Mal tippst du auf „Konto erstellen“.':['No email needed: just make up a username. The first time, tap “Create account”.','Sin correo: inventa un nombre de usuario. La primera vez, toca «Crear cuenta».'],
 'Benutzername (3–30 Zeichen: a–z, 0–9, . _ -)':['Username (3–30 characters: a–z, 0–9, . _ -)','Usuario (3–30 caracteres: a–z, 0–9, . _ -)'],
 'Passwort (mind. 8 Zeichen)':['Password (at least 8 characters)','Contraseña (mín. 8 caracteres)'],
 'Merk dir Benutzername und Passwort gut. Ohne E-Mail lässt sich ein vergessenes Passwort nicht zurücksetzen.':['Remember your username and password. Without an email, a forgotten password can’t be reset.','Recuerda bien tu usuario y contraseña. Sin correo, una contraseña olvidada no se puede restablecer.'],
 'Willkommen':['Welcome','Bienvenido'],'Wie sollen dich die anderen in deinen Gruppen sehen?':['How should others in your groups see you?','¿Cómo quieres que te vean en tus grupos?'],
 'Dein Name':['Your name','Tu nombre'],'Weiter':['Continue','Continuar'],'Abmelden':['Sign out','Cerrar sesión'],
 'Warte auf Freischaltung':['Waiting for approval','Esperando aprobación'],
 'Dein Konto ist angelegt, muss aber erst vom Admin freigeschaltet werden. Sag ihm deinen Benutzernamen:':['Your account was created but must be approved by the admin first. Tell them your username:','Tu cuenta está creada, pero el administrador debe aprobarla. Dile tu nombre de usuario:'],
 'Sobald du freigeschaltet bist, geht die App hier von selbst weiter.':['As soon as you’re approved, the app will continue here automatically.','En cuanto te aprueben, la app seguirá aquí automáticamente.'],
 'Neues Ziel':['New goal','Nueva meta'],'Ziel bearbeiten':['Edit goal','Editar meta'],'Art':['Type','Tipo'],'Ziel':['Goal','Meta'],
 'z. B. 20 Min Dehnen':['e.g. 20 min stretching','p. ej. 20 min de estiramiento'],'Details (optional)':['Details (optional)','Detalles (opcional)'],
 'z. B. 5× diese Woche':['e.g. 5× this week','p. ej. 5× esta semana'],'Wie oft abhaken?':['How many check-offs?','¿Cuántas veces marcar?'],
 'Erinnern an diesen Tagen':['Remind me on these days','Recordar estos días'],'Teilen mit':['Share with','Compartir con'],
 'Noch keine Gruppen – das Ziel gilt nur für dich.':['No groups yet – this goal is just for you.','Aún no hay grupos: la meta es solo para ti.'],
 'Löschen':['Delete','Eliminar'],'Abbrechen':['Cancel','Cancelar'],'Speichern':['Save','Guardar'],
 'Wirklich löschen?':['Really delete?','¿Eliminar de verdad?'],'Woche bearbeiten':['Edit week','Editar semana'],
 'Die Wochen gelten für alle Gruppen gleich.':['Weeks are the same for all groups.','Las semanas son iguales para todos los grupos.'],
 'KW':['Week no.','Semana n.º'],'Monat':['Month','Mes'],'Start':['Start','Inicio'],'Ende':['End','Fin'],'von':['of','de'],
 'Woche + meine Ziele löschen?':['Delete week + my goals?','¿Eliminar semana y mis metas?'],
 'Keine Ziele geteilt':['No goals shared','Ninguna meta compartida'],
 'Gruppen':['Groups','Grupos'],'Mit Code beitreten':['Join with code','Unirse con código'],'Beitreten':['Join','Unirse'],
 'z. B. K7QM2X':['e.g. K7QM2X','p. ej. K7QM2X'],'Neue Gruppe':['New group','Nuevo grupo'],'Schließen':['Close','Cerrar'],
 'Gruppe erstellen':['Create group','Crear grupo'],'Name':['Name','Nombre'],'z. B. Bester Freund':['e.g. Best friend','p. ej. Mejor amigo'],
 'Strafbeträge in € (0 = ohne Geld)':['Penalties in € (0 = no money)','Multas en € (0 = sin dinero)'],'Großes':['Big','Grande'],'Kleines':['Small','Pequeña'],
 'Wohin geht die Strafe?':['Where does the penalty go?','¿A dónde va la multa?'],
 'Aufteilen auf alle anderen':['Split among everyone else','Repartir entre los demás'],
 'Jeder andere bekommt den vollen Betrag':['Everyone else gets the full amount','Cada uno de los demás recibe el importe completo'],
 'Gemeinsamer Gruppentopf':['Shared group pot','Bote común del grupo'],
 'Einladen':['Invite','Invitar'],'Schick den Link und diesen Code. Wer ihn hat, kann der Gruppe beitreten.':['Send the link and this code. Anyone who has it can join the group.','Envía el enlace y este código. Quien lo tenga puede unirse al grupo.'],
 'Einladung kopieren':['Copy invitation','Copiar invitación'],'Mitglieder':['Members','Miembros'],'Entfernen':['Remove','Quitar'],'Wirklich?':['Sure?','¿Seguro?'],
 'Neuen Code erzeugen':['Generate new code','Generar código nuevo'],
 'Beim Entfernen wird automatisch ein neuer Code erzeugt, damit der alte nicht mehr funktioniert.':['Removing someone automatically creates a new code so the old one stops working.','Al quitar a alguien se genera un código nuevo para que el antiguo deje de funcionar.'],
 'Gruppe verlassen':['Leave group','Salir del grupo'],'Wirklich verlassen?':['Really leave?','¿Salir de verdad?'],
 'Admin':['Admin','Admin'],'Nutzer verwalten':['Manage users','Gestionar usuarios'],
 'Passwort ändern':['Change password','Cambiar contraseña'],'Konto & alle Daten löschen':['Delete account & all data','Eliminar cuenta y todos los datos'],
 'Aktuelles Passwort':['Current password','Contraseña actual'],'Neues Passwort (mind. 8 Zeichen)':['New password (at least 8 characters)','Nueva contraseña (mín. 8 caracteres)'],
 'Konto löschen':['Delete account','Eliminar cuenta'],
 'Gelöscht werden: dein Name, alle deine Ziele und To-dos, deine Gruppenmitgliedschaften, deine Geräte für Erinnerungen und dein Konto. Gruppen, in denen du allein bist, werden komplett gelöscht. Einträge im Strafen-Konto anderer bleiben ohne deinen Namen stehen. Das lässt sich nicht rückgängig machen.':['This deletes your name, all your goals and to-dos, your group memberships, your reminder devices and your account. Groups where you are the only member are deleted completely. Entries in other people’s penalty accounts remain without your name. This cannot be undone.','Se eliminan tu nombre, todas tus metas y tareas, tus grupos, tus dispositivos de recordatorio y tu cuenta. Los grupos en los que estás solo se eliminan por completo. Las entradas en las cuentas de multas de otros quedan sin tu nombre. No se puede deshacer.'],
 'Passwort zur Bestätigung':['Password to confirm','Contraseña para confirmar'],'Endgültig löschen':['Delete permanently','Eliminar definitivamente'],
 'Warten auf Freischaltung':['Waiting for approval','Esperando aprobación'],'Niemand wartet.':['Nobody is waiting.','Nadie espera.'],
 'Noch niemand außer dir.':['Nobody besides you yet.','Aún nadie aparte de ti.'],'Freischalten':['Approve','Aprobar'],'Sperren':['Block','Bloquear'],
 'Wirklich sperren?':['Really block?','¿Bloquear de verdad?'],'aufräumen':['clean up','limpiar'],'Ohne Namen':['No name','Sin nombre'],
 'Benutzername unbekannt':['Username unknown','Usuario desconocido'],
 'Sperren nimmt sofort jeden Zugriff auf Daten weg und entfernt die Person aus allen Gruppen. Das Konto selbst kannst du zusätzlich in Firebase unter Authentication → Nutzer deaktivieren oder löschen.':['Blocking removes all data access immediately and removes the person from all groups. You can also disable or delete the account itself in Firebase under Authentication → Users.','Bloquear quita al instante todo acceso a los datos y saca a la persona de todos los grupos. Además puedes desactivar o eliminar la cuenta en Firebase, en Authentication → Usuarios.'],
 'Konnte Nutzer nicht laden. Sind die neuen Regeln veröffentlicht?':['Couldn’t load users. Are the new rules published?','No se pudieron cargar los usuarios. ¿Se publicaron las reglas nuevas?'],
 'Strafbeträge anzeigen aus':['Show penalties from','Mostrar multas de'],'keine Beträge':['no amounts','sin importes'],
 'Wird erstellt …':['Creating …','Creando …'],
 'Heute & überfällig':['Today & overdue','Hoy y vencidas'],'Demnächst':['Upcoming','Próximamente'],'Ohne Datum':['No date','Sin fecha'],
 '+ Neues To-do':['+ New to-do','+ Nueva tarea'],'Erledigte löschen':['Delete completed','Eliminar completadas'],'Wirklich alle löschen?':['Really delete all?','¿Eliminar todas?'],
 'To-dos sind privat – nur du siehst sie.':['To-dos are private – only you can see them.','Las tareas son privadas: solo tú las ves.'],
 'Neues To-do':['New to-do','Nueva tarea'],'To-do bearbeiten':['Edit to-do','Editar tarea'],'Was ist zu tun?':['What needs doing?','¿Qué hay que hacer?'],
 'z. B. Herrn Würzburger anrufen':['e.g. call the landlord','p. ej. llamar al casero'],'Notiz (optional)':['Note (optional)','Nota (opcional)'],
 'Datum (optional)':['Date (optional)','Fecha (opcional)'],'Heute':['Today','Hoy'],'Morgen':['Tomorrow','Mañana'],'Gestern':['Yesterday','Ayer'],
 'In 1 Woche':['In 1 week','En 1 semana'],'Kein Datum':['No date','Sin fecha'],'Erinnern':['Remind','Recordar'],
 'Am Tag selbst (morgens, bis erledigt)':['On the day (mornings, until done)','El mismo día (por la mañana, hasta hecha)'],
 'Am Vorabend':['The evening before','La noche anterior'],'Und an diesen Wochentagen (bis erledigt)':['And on these weekdays (until done)','Y estos días de la semana (hasta hecha)'],
 'Erinnerungen aufs Handy':['Phone reminders','Recordatorios en el móvil'],
 'Erinnerungen aktivieren':['Turn on reminders','Activar recordatorios'],'Erinnerungen neu verbinden':['Reconnect reminders','Volver a conectar recordatorios'],
 'Test-Benachrichtigung':['Test notification','Notificación de prueba'],
 'Auf dem iPhone zuerst die App zum Home-Bildschirm hinzufügen (Teilen → „Zum Home-Bildschirm“) und von dort öffnen.':['On iPhone, first add the app to your Home Screen (Share → “Add to Home Screen”) and open it from there.','En iPhone, primero añade la app a la pantalla de inicio (Compartir → «Añadir a pantalla de inicio») y ábrela desde ahí.'],
 'Morgens kommt, was heute dran ist, abends was noch offen ist.':['In the morning you get what’s due today, in the evening what’s still open.','Por la mañana recibes lo que toca hoy y por la noche lo que queda pendiente.'],
 'Als App geöffnet':['Opened as app','Abierta como app'],'Benachrichtigungen':['Notifications','Notificaciones'],
 'Gerät registriert':['Device registered','Dispositivo registrado'],'Heute fällige Erinnerungen':['Reminders due today','Recordatorios de hoy'],
 'Ja':['Yes','Sí'],'Nein':['No','No'],'erlaubt':['allowed','permitidas'],'blockiert':['blocked','bloqueadas'],'noch nicht gefragt':['not asked yet','aún no preguntado'],
 'nicht unterstützt':['not supported','no compatible'],'wird geprüft …':['checking …','comprobando …'],
 'Design':['Theme','Tema'],'Sprache':['Language','Idioma'],
 'Gespeichert':['Saved','Guardado'],'Gesperrt':['Blocked','Bloqueado'],'Beigetreten ✓':['Joined ✓','Unido ✓'],
 'Woche abgeschlossen':['Week closed','Semana cerrada'],'Einladung kopiert':['Invitation copied','Invitación copiada'],
 'Erinnerungen aktiviert ✓':['Reminders turned on ✓','Recordatorios activados ✓'],'Passwort geändert':['Password changed','Contraseña cambiada'],
 'Konto und Daten gelöscht':['Account and data deleted','Cuenta y datos eliminados'],'Lösche Daten …':['Deleting data …','Eliminando datos …'],
 'Speichern fehlgeschlagen':['Saving failed','No se pudo guardar'],'Löschen fehlgeschlagen':['Deleting failed','No se pudo eliminar'],
 'Löschen unvollständig – bitte erneut versuchen':['Deletion incomplete – please try again','Eliminación incompleta: inténtalo de nuevo'],
 'Benachrichtigungen sind für diese App blockiert – bitte in den Einstellungen des Handys erlauben':['Notifications are blocked for this app – please allow them in your phone settings','Las notificaciones están bloqueadas para esta app: permítelas en los ajustes del móvil'],
 'Aktivieren fehlgeschlagen':['Activation failed','No se pudo activar'],'Benachrichtigungen wurden nicht erlaubt':['Notifications were not allowed','No se permitieron las notificaciones'],
 'Erst zum Home-Bildschirm hinzufügen und von dort öffnen':['Add to Home Screen first and open it from there','Primero añádela a la pantalla de inicio y ábrela desde ahí'],
 'Dieser Browser unterstützt keine Push-Nachrichten':['This browser doesn’t support push notifications','Este navegador no admite notificaciones push'],
 'Der VAPID-Schlüssel fehlt noch in config.js':['The VAPID key is still missing in config.js','Falta la clave VAPID en config.js'],
 'Bitte ein Ziel eintragen':['Please enter a goal','Introduce una meta'],'Bitte einen Namen eingeben':['Please enter a name','Introduce un nombre'],
 'Bitte deinen Namen eingeben':['Please enter your name','Introduce tu nombre'],'Bitte eintragen, was zu tun ist':['Please enter what needs doing','Indica qué hay que hacer'],
 'Bitte KW, Start und Ende prüfen':['Please check week no., start and end','Revisa semana, inicio y fin'],
 'Für dieses Startdatum gibt es schon eine Woche':['A week with this start date already exists','Ya existe una semana con esa fecha de inicio'],
 'Diesen Code gibt es nicht':['This code doesn’t exist','Este código no existe'],'Beitritt fehlgeschlagen':['Joining failed','No se pudo unir'],
 'Gruppe konnte nicht erstellt werden':['Group couldn’t be created','No se pudo crear el grupo'],'Gruppe konnte nicht geladen werden':['Group couldn’t be loaded','No se pudo cargar el grupo'],
 'Bitte Passwort eingeben':['Please enter your password','Introduce tu contraseña'],'Neues Passwort: mindestens 8 Zeichen':['New password: at least 8 characters','Nueva contraseña: mín. 8 caracteres'],
 'Passwort: mindestens 8 Zeichen':['Password: at least 8 characters','Contraseña: mín. 8 caracteres'],
 'Benutzername: 3–30 Zeichen, nur a–z, 0–9, . _ -':['Username: 3–30 characters, only a–z, 0–9, . _ -','Usuario: 3–30 caracteres, solo a–z, 0–9, . _ -'],
 'Benutzername oder Passwort falsch':['Wrong username or password','Usuario o contraseña incorrectos'],'Passwort falsch':['Wrong password','Contraseña incorrecta'],
 'Diesen Benutzernamen gibt es nicht':['This username doesn’t exist','Este usuario no existe'],'Dieser Benutzername ist schon vergeben':['This username is already taken','Este usuario ya existe'],
 'Ungültiger Benutzername':['Invalid username','Usuario no válido'],'Bitte ab- und wieder anmelden und erneut versuchen':['Please sign out, sign in again and retry','Cierra sesión, vuelve a entrar e inténtalo de nuevo'],
 'Zu viele Versuche, bitte kurz warten':['Too many attempts, please wait a moment','Demasiados intentos, espera un momento'],'Anmeldung fehlgeschlagen':['Sign-in failed','No se pudo iniciar sesión'],
 'Bitte zuerst Erinnerungen erlauben':['Please allow reminders first','Primero permite los recordatorios'],
 'Test: Benachrichtigungen funktionieren auf diesem Gerät.':['Test: notifications work on this device.','Prueba: las notificaciones funcionan en este dispositivo.'],
 'Name speichern':['Save name','Guardar nombre'],'Ehemaliges Mitglied':['Former member','Exmiembro'],'Ich':['Me','Yo'],
 'Sperren fehlgeschlagen':['Blocking failed','No se pudo bloquear'],'Entfernen fehlgeschlagen':['Removing failed','No se pudo quitar'],
 'Der Mann, der ich sein will, entsteht in dieser Woche.':['The man I want to be is being built this week.','El hombre que quiero ser se forja esta semana.']
};

// Texte mit eingesetzten Werten
const P = [
 [/^KW (\d+)$/, 'Week $1', 'Semana $1'],
 [/^Vorläufiges Passwort für (.+):$/, 'Temporary password for $1:', 'Contraseña temporal para $1:'],
 [/^Monatsziel (.+)$/, 'Monthly goal · $1', 'Meta del mes · $1'],
 [/^Erinnerung: (.+)$/, (m,t)=>'Reminder: '+t(m[1]), (m,t)=>'Recordatorio: '+t(m[1])],
 [/^Heute dran · (.+)$/, 'Due today · $1', 'Para hoy · $1'],
 [/^Offen \((\d+)\)$/, 'Open ($1)', 'Pendiente ($1)'],
 [/^Bezahlt \((\d+)\)$/, 'Paid ($1)', 'Pagado ($1)'],
 [/^Erledigt \((\d+)\)$/, 'Completed ($1)', 'Completadas ($1)'],
 [/^Freigeschaltet \((\d+)\)$/, 'Approved ($1)', 'Aprobados ($1)'],
 [/^Warten auf Freischaltung \((\d+)\)$/, 'Waiting for approval ($1)', 'Esperando aprobación ($1)'],
 [/^Heute & überfällig \((\d+)\)$/, 'Today & overdue ($1)', 'Hoy y vencidas ($1)'],
 [/^Demnächst \((\d+)\)$/, 'Upcoming ($1)', 'Próximamente ($1)'],
 [/^Ohne Datum \((\d+)\)$/, 'No date ($1)', 'Sin fecha ($1)'],
 [/^Ziele aus KW (\d+) übernehmen$/, 'Copy goals from week $1', 'Copiar metas de la semana $1'],
 [/^Meine Ziele aus KW (\d+) übernehmen$/, 'Copy my goals from week $1', 'Copiar mis metas de la semana $1'],
 [/^KW (\d+) abschließen$/, 'Close week $1', 'Cerrar semana $1'],
 [/^KW (\d+) · alle deine Ziele$/, 'Week $1 · all your goals', 'Semana $1 · todas tus metas'],
 [/^(.+) hat für diese Woche noch keine Ziele geteilt\.$/, '$1 hasn’t shared any goals this week yet.', '$1 aún no ha compartido metas esta semana.'],
 [/^Keine offenen To-dos\. Alles erledigt\.$/, 'No open to-dos. All done.', 'No hay tareas pendientes. Todo hecho.'],
 [/^Keine offenen To-dos\. Leg dein erstes an\.$/, 'No open to-dos. Create your first one.', 'No hay tareas pendientes. Crea la primera.'],
 [/^Plus = bekommt noch Geld, Minus = muss noch zahlen\. (.+)\.$/, (m,t)=>'Plus = still gets money, minus = still has to pay. '+t(m[1])+'.', (m,t)=>'Más = aún recibe dinero, menos = aún debe pagar. '+t(m[1])+'.'],
 [/^Gruppe (.+)\. Nicht erfüllte Ziele werden als offene Beträge ins Konto eingetragen \((.+)\)\.( Letzte Woche des Monats: das Monatsziel wird mitgewertet\.)?$/,
   (m,t)=>`Group ${m[1]}. Missed goals are added to the account as open amounts (${t(m[2])}).`+(m[3]?' Last week of the month: the monthly goal counts too.':''),
   (m,t)=>`Grupo ${m[1]}. Las metas no cumplidas se anotan como importes pendientes (${t(m[2])}).`+(m[3]?' Última semana del mes: también cuenta la meta del mes.':'')],
 [/^Benutzername: (.*)\. Gespeichert werden nur dein Name, deine Ziele, Gruppen und Strafen – keine E-Mail, keine Telefonnummer\.$/,
   'Username: $1. Only your name, goals, groups and penalties are stored – no email, no phone number.',
   'Usuario: $1. Solo se guardan tu nombre, metas, grupos y multas: sin correo ni teléfono.'],
 [/^(\d+) Freischaltung\(en\) von gelöschten Konten$/, '$1 approval(s) of deleted accounts', '$1 aprobación(es) de cuentas eliminadas'],
 [/^(.*) · (\d+) Gruppe\(n\)$/, '$1 · $2 group(s)', '$1 · $2 grupo(s)'],
 [/^(\d+) Wo\.$/, '$1 wk.', '$1 sem.'],
 [/^(Monat|Groß|Klein) (✓|✗)$/, (m)=>({Monat:'Month',Groß:'Big',Klein:'Small'})[m[1]]+' '+m[2], (m)=>({Monat:'Mes',Groß:'Grande',Klein:'Pequeña'})[m[1]]+' '+m[2]],
 [/^Entfernt\. Neuer Gruppencode: (.+)$/, 'Removed. New group code: $1', 'Quitado. Nuevo código: $1'],
 [/^Neuer Gruppencode: (.+)$/, 'New group code: $1', 'Nuevo código: $1'],
 [/^Code: (.+)$/, 'Code: $1', 'Código: $1'],
 [/^(.+) (\d+) von (\d+)(, erledigt)?$/, (m)=>`${m[1]} ${m[2]} of ${m[3]}${m[4]?', done':''}`, (m)=>`${m[1]} ${m[2]} de ${m[3]}${m[4]?', hecho':''}`],
 [/^(.+) wieder öffnen$/, '$1 reopen', '$1 reabrir'],
 [/^(.+) erledigt$/, '$1 done', '$1 hecha']
];

// Teilstücke in gemischten Texten
const SUB = [
 [' · Woche ', ' · Week ', ' · Semana '],
 ['Monatsziel', 'Monthly goal', 'Meta del mes'], ['Großes Ziel', 'Big goal', 'Meta grande'], ['Kleines Ziel', 'Small goal', 'Meta pequeña'],
 [' · bezahlt am ', ' · paid on ', ' · pagado el '], ['KW ', 'Week ', 'Semana '],
 [' · Ersteller', ' · creator', ' · creador'], [' (du)', ' (you)', ' (tú)'],
 ['am Vorabend', 'evening before', 'noche anterior'], ['am Tag', 'on the day', 'el mismo día'], ['täglich', 'daily', 'a diario'],
 [' (überfällig)', ' (overdue)', ' (vencida)']
];

const i = { en: 0, es: 1 }[L];
function tr(s) {
  if (i === undefined || s == null) return s;
  const str = String(s), t = str.trim();
  if (!t) return str;
  let r = X[t] ? X[t][i] : undefined;
  if (r === undefined) for (const p of P) { const m = t.match(p[0]); if (m) { const f = p[1 + i]; r = typeof f === 'function' ? f(m, tr) : t.replace(p[0], f); break; } }
  if (r === undefined) { let u = t; for (const s2 of SUB) u = u.split(s2[0]).join(s2[1 + i]); if (u !== t) r = u; }
  return r === undefined ? str : str.replace(t, r);
}
self.tr = tr;
if (i === undefined) return;

const ATTR = ['placeholder', 'aria-label', 'title', 'alt'];
function walk(n) {
  if (n.nodeType === 3) { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; return; }
  if (n.nodeType !== 1 || n.hasAttribute('data-u') || n.tagName === 'SCRIPT' || n.tagName === 'STYLE') return;
  for (const a of ATTR) if (n.hasAttribute(a)) { const o = n.getAttribute(a), v = tr(o); if (v !== o) n.setAttribute(a, v); }
  for (const c of n.childNodes) walk(c);
}
const inUser = n => { for (let p = n.nodeType === 1 ? n : n.parentElement; p; p = p.parentElement) if (p.hasAttribute && p.hasAttribute('data-u')) return true; return false; };
const run = () => walk(document.body);
new MutationObserver(ms => { for (const m of ms) {
  if (m.type === 'characterData') { if (!inUser(m.target)) walk(m.target); }
  else for (const n of m.addedNodes) if (!inUser(n)) walk(n);
} }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
if (document.body) run(); else addEventListener('DOMContentLoaded', run);
})();
