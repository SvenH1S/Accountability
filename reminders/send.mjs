// Schickt morgens "Heute dran" und abends "Noch offen" per Push – pro Person, über alle Gruppen.
import admin from 'firebase-admin';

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
const users = (await docs(db.collection('users'))).filter(u => approvedIds.has(u.id));
const groups = await docs(db.collection('groups'));
console.log({ today, hour, mode, wd, week: week?.id, lastEnded: lastEnded?.id, users: users.length, groups: groups.length });

// Pro Gruppe: offene Abschlüsse und offene Strafen
const extra = {}; // uid -> [Zeilen]
const add = (u, line) => (extra[u] = extra[u] || []).push(line);
for (const g of groups) {
  if (mode === 'morning' && lastEnded) {
    const closed = await db.collection('groups').doc(g.id).collection('closed').doc(lastEnded.id).get();
    if (!closed.exists) for (const u of g.members || []) add(u, `KW ${lastEnded.kw} in „${g.name}“ abschließen`);
  }
  if (mode === 'morning' && wd === 0) {
    const debts = (await docs(db.collection('groups').doc(g.id).collection('debts'))).filter(d => !d.paid);
    for (const u of g.members || []) {
      const sum = debts.filter(d => d.from === u).reduce((a, d) => a + Number(d.amt || 0), 0);
      if (sum) add(u, `Offen in „${g.name}“: ${eur(sum)}`);
    }
  }
}

for (const u of users) {
  const lines = [];
  if (week) {
    const goals = await docs(db.collection('users').doc(u.id).collection('goals'));
    const due = goals.filter(g => (g.weekId === week.id || (g.kind === 'month' && g.month === week.month))
      && (g.remind || []).includes(wd) && !done(g));
    const list = mode === 'morning' ? due : due.filter(g => !(g.ticks || []).includes(today));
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
  if (tdue.length) lines.push('To-dos:\n' + tdue.map(t => '• ' + t.text + (t.due && t.due < today ? ' (überfällig)' : t.due === tm ? ' (morgen)' : '')).join('\n'));
  lines.push(...(extra[u.id] || []));
  if (!lines.length) continue;

  const tdoc = await db.collection('tokens').doc(u.id).get();
  const tokens = [...new Set(tdoc.exists ? (tdoc.data().tokens || []) : [])];
  if (!tokens.length) { console.log(`${u.name || u.id}: keine Geräte`); continue; }

  const res = await fcm.sendEachForMulticast({
    tokens,
    notification: { title: mode === 'morning' ? 'Heute dran 💪' : 'Noch offen heute', body: lines.join('\n') },
    webpush: APP_URL ? { fcmOptions: { link: APP_URL } } : undefined
  });
  console.log(`${u.name || u.id}: ${res.successCount} gesendet, ${res.failureCount} Fehler`);
  const bad = res.responses.map((r, i) => (!r.success && /registration-token-not-registered|invalid-registration-token|invalid-argument/.test(r.error?.code || '')) ? tokens[i] : null).filter(Boolean);
  if (bad.length) await tdoc.ref.update({ tokens: admin.firestore.FieldValue.arrayRemove(...bad) });
}
process.exit(0);
