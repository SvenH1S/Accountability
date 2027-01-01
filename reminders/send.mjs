// Schickt morgens "Heute dran" und abends "Noch offen" per Push – pro Person, über alle Gruppen.
import admin from 'firebase-admin';
import { readFileSync } from 'node:fs';

// Admin-UID aus config.js lesen (der Admin bekommt immer Erinnerungen)
let ADMIN = '';
try { ADMIN = (readFileSync(new URL('../config.js', import.meta.url), 'utf8').match(/ADMIN_UID\s*=\s*"([^"]+)"/) || [])[1] || ''; } catch (e) {}

const TX = {
  de: { morning: 'Heute dran 💪', evening: 'Noch offen heute', todos: 'To-dos:', over: ' (überfällig)', tom: ' (morgen)',
        close: (kw, g) => `KW ${kw} in „${g}“ abschließen`, owe: (g, s) => `Offen in „${g}“: ${s}` },
  en: { morning: 'Due today 💪', evening: 'Still open today', todos: 'To-dos:', over: ' (overdue)', tom: ' (tomorrow)',
        close: (kw, g) => `Close week ${kw} in “${g}”`, owe: (g, s) => `Open in “${g}”: ${s}` },
  es: { morning: 'Para hoy 💪', evening: 'Pendiente hoy', todos: 'Tareas:', over: ' (vencida)', tom: ' (mañana)',
        close: (kw, g) => `Cierra la semana ${kw} en «${g}»`, owe: (g, s) => `Pendiente en «${g}»: ${s}` }
};

admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = admin.firestore();
const fcm = admin.messaging();
const APP_URL = process.env.APP_URL || '';

const tz = 'Europe/Berlin';
const now = new Date();
const today = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }).format(now));
const mode = process.env.MODE || (hour < 14 ? 'morning' : 'evening');
const wd = (new Date(today + 'T12:00:00Z').getUTCDay() + 6) % 7; // 0 = Montag

const docs = async ref => (await ref.get()).docs.map(d => ({ id: d.id, ...d.data() }));
const done = g => (g.ticks || []).length >= (g.target || 1);
const eur = n => (Math.round(n * 100) / 100).toLocaleString('de-DE') + ' €';

const weeks = await docs(db.collection('weeks'));
const week = weeks.filter(w => w.start <= today && today <= w.end).sort((a, b) => b.start.localeCompare(a.start))[0];
const lastEnded = weeks.filter(w => w.end < today).sort((a, b) => b.end.localeCompare(a.end))[0];
const approvedIds = new Set((await db.collection('approved').get()).docs.map(d => d.id));
if (ADMIN) approvedIds.add(ADMIN);
const users = (await docs(db.collection('users'))).filter(u => approvedIds.has(u.id));
const groups = await docs(db.collection('groups'));
if (!week) console.log('Achtung: Für heute ist keine Woche angelegt – Ziel-Erinnerungen entfallen.');
console.log({ today, hour, mode, wd, week: week?.id, lastEnded: lastEnded?.id, users: users.length, groups: groups.length });

// Pro Gruppe: offene Abschlüsse und offene Strafen
const extra = {}; // uid -> [Funktionen (Sprache) => Zeile]
const add = (u, f) => (extra[u] = extra[u] || []).push(f);
for (const g of groups) {
  if (mode === 'morning' && lastEnded) {
    const closed = await db.collection('groups').doc(g.id).collection('closed').doc(lastEnded.id).get();
    if (!closed.exists) for (const u of g.members || []) add(u, t => t.close(lastEnded.kw, g.name));
  }
  if (mode === 'morning' && wd === 0) {
    const debts = (await docs(db.collection('groups').doc(g.id).collection('debts'))).filter(d => !d.paid);
    for (const u of g.members || []) {
      const sum = debts.filter(d => d.from === u).reduce((a, d) => a + Number(d.amt || 0), 0);
      if (sum) add(u, t => t.owe(g.name, eur(sum)));
    }
  }
}

for (const u of users) {
  const lines = [], t = TX[u.lang] || TX.de;
  let nGoals = 0, nTodos = 0;
  if (week) {
    const goals = await docs(db.collection('users').doc(u.id).collection('goals'));
    const due = goals.filter(g => (g.weekId === week.id || (g.kind === 'month' && g.month === week.month))
      && (g.remind || []).includes(wd) && !done(g));
    const list = mode === 'morning' ? due : due.filter(g => !(g.ticks || []).includes(today));
    nGoals = list.length;
    if (list.length) lines.push(list.map(g => '• ' + g.text).join('\n'));
  }
  // Persönliche To-dos
  const todos = (await docs(db.collection('users').doc(u.id).collection('todos'))).filter(t => !t.done);
  const tomorrow = new Date(today + 'T12:00:00Z'); tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const tm = tomorrow.toISOString().slice(0, 10);
  const tdue = todos.filter(t => {
    const r = t.remind || {};
    if ((r.days || []).includes(wd)) return true;
    if (mode === 'morning') return r.dayOf && t.due && t.due <= today;
    return r.dayBefore && t.due === tm;
  });
  nTodos = tdue.length;
  if (tdue.length) lines.push(t.todos + '\n' + tdue.map(x => '• ' + x.text + (x.due && x.due < today ? t.over : x.due === tm ? t.tom : '')).join('\n'));
  lines.push(...(extra[u.id] || []).map(f => f(t)));
  if (!lines.length) { console.log(`${u.name || u.id}: nichts fällig (Ziele mit Erinnerung heute: 0, To-dos: 0)`); continue; }

  const tdoc = await db.collection('tokens').doc(u.id).get();
  const tokens = [...new Set(tdoc.exists ? (tdoc.data().tokens || []) : [])];
  if (!tokens.length) { console.log(`${u.name || u.id}: ${nGoals} Ziel(e), ${nTodos} To-do(s) fällig – ABER KEIN GERÄT REGISTRIERT (in der App: Zahnrad → Erinnerungen aktivieren)`); continue; }

  const res = await fcm.sendEachForMulticast({
    tokens,
    notification: { title: mode === 'morning' ? t.morning : t.evening, body: lines.join('\n') },
    webpush: APP_URL ? { fcmOptions: { link: APP_URL } } : undefined
  });
  console.log(`${u.name || u.id}: ${nGoals} Ziel(e), ${nTodos} To-do(s) → ${res.successCount} gesendet, ${res.failureCount} Fehler`);
  res.responses.forEach((r, i) => { if (!r.success) console.log('   Fehler:', r.error?.code, r.error?.message); });
  const bad = res.responses.map((r, i) => (!r.success && /registration-token-not-registered|invalid-registration-token|invalid-argument/.test(r.error?.code || '')) ? tokens[i] : null).filter(Boolean);
  if (bad.length) await tdoc.ref.update({ tokens: admin.firestore.FieldValue.arrayRemove(...bad) });
}
process.exit(0);
