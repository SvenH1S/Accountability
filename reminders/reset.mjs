// Führt Passwort-Resets aus, die der Admin in der App angefordert hat.
import admin from 'firebase-admin';

admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const db = admin.firestore();
const auth = admin.auth();

const snap = await db.collection('resets').get();
if (snap.empty) { console.log('Keine offenen Passwort-Resets.'); process.exit(0); }

for (const d of snap.docs) {
  const { pw, user } = d.data();
  try {
    if (!pw || pw.length < 8) throw new Error('ungültiges vorläufiges Passwort');
    const u = await auth.getUser(d.id);
    const name = user || (u.email || '').split('@')[0];
    await auth.updateUser(d.id, { password: pw });
    await auth.revokeRefreshTokens(d.id);            // alte Anmeldungen abmelden
    if (name) await db.collection('recovery').doc(name).delete();   // alter Code passt nicht mehr
    await db.collection('users').doc(d.id).update({ rk: admin.firestore.FieldValue.delete() }).catch(() => {});
    await d.ref.delete();
    console.log(`Passwort zurückgesetzt für ${name || d.id}`);
  } catch (e) {
    console.log(`Fehler bei ${d.id}: ${e.code || e.message}`);
  }
}
process.exit(0);
