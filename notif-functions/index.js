const { onSchedule } = require('firebase-functions/v2/scheduler');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const { parisNow, composeMenu } = require('./menu');

initializeApp();

// Compte unique autorisé dans l'application (même valeur que ALLOWED_UID dans index.html).
const USER_ID = '7SSaq8H8ZTV3Gek7rVDsV7sZ2r33';

// Passe toutes les heures et envoie, à l'heure choisie dans l'application, le menu du jour et/ou
// le rappel du soir : deux notifications distinctes. Lecture seule.
exports.menuDuJour = onSchedule({ schedule: '0 * * * *', timeZone: 'Europe/Paris', region: 'europe-west1' }, async () => {
    const snap = await getFirestore().doc(`users/${USER_ID}`).get();
    const data = snap.data() || {};
    const settings = data.menuNotif || {};
    const { date, hour } = parisNow();
    if (!settings.enabled || !(settings.tokens || []).length) return;

    const messages = [];
    const menu = settings.menu !== false && settings.hour === hour && composeMenu(data.mealPlans, date);
    if (menu) messages.push({ tag: 'menu-du-jour', title: '🍳 Au menu aujourd\'hui', body: menu });
    if (settings.reminder !== false && (settings.reminderHour ?? 20) === hour) {
        messages.push({ tag: 'rappel-tracker', title: '📝 Ton tracker', body: 'Pense à remplir ta journée.' });
    }

    for (const message of messages) {
        const result = await getMessaging().sendEachForMulticast({
            tokens: settings.tokens,
            data: message,
            webpush: { headers: { Urgency: 'high', TTL: '14400' } }
        });
        console.log(`${message.tag} : ${result.successCount} envoyée(s), ${result.failureCount} échec(s)`);
        result.responses.forEach(r => { if (r.error) console.warn(r.error.code); });
    }
});
