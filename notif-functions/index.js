const { onSchedule } = require('firebase-functions/v2/scheduler');
const { initializeApp, getApps } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getMessaging } = require('firebase-admin/messaging');
const { parisNow, composeMenu } = require('./menu');
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { timingSafeEqual, createHmac } = require('node:crypto');
const { todayKeys, todayList, applyTick, daySummary, applyPrioTick } = require('./widget');
const { todoSummary, parsePlan, upcomingPosts, calendarDays } = require('./jkme');

const WIDGET_CODE = defineSecret('WIDGET_CODE');
// Le code de Nahil (4 caractères ou plus, essais limités).
const NAHIL_CODE = defineSecret('NAHIL_CODE');
const nahil = require('./nahil');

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

function goodCode(given, expected) {
    const a = Buffer.from(given || ''), b = Buffer.from(expected || '');
    return b.length >= 16 && a.length === b.length && timingSafeEqual(a, b);
}

// Widget Scriptable : lit les habitudes du jour (GET) et coche une case (POST). Protégé par un code secret.
exports.widgetHabitudes = onRequest({ region: 'europe-west1', secrets: [WIDGET_CODE], invoker: 'public', maxInstances: 2 }, async (req, res) => {
    if (!goodCode(req.get('x-widget-code'), WIDGET_CODE.value().trim())) { res.status(401).json({ error: 'code' }); return; }
    const ref = getFirestore().doc(`users/${USER_ID}`);
    const t = todayKeys();

    if (req.method === 'GET') {
        const data = (await ref.get()).data() || {};
        res.json({ ...todayList(data, t), summary: daySummary(data, t) });
        return;
    }
    // Case d'une tâche Prio de la To Do.
    const task = req.method === 'POST' && req.body && req.body.task;
    if (task) {
        const summary = await getFirestore().runTransaction(async tx => {
            const data = (await tx.get(ref)).data() || {};
            const todoData = applyPrioTick(data, String(task.block), task.id);
            if (!todoData) return null;
            tx.update(ref, { todoData });
            return daySummary({ ...data, todoData }, t);
        });
        if (!summary) { res.status(404).json({ error: 'tache' }); return; }
        res.json({ date: t.key, summary });
        return;
    }
    const { id, done, date } = req.body || {};
    if (req.method !== 'POST' || id === undefined || typeof done !== 'boolean') { res.status(400).json({ error: 'demande' }); return; }
    // Une liste affichée la veille ne doit pas cocher la case d'aujourd'hui.
    if (date !== t.key) { res.status(409).json({ error: 'date' }); return; }

    const result = await getFirestore().runTransaction(async tx => {
        const data = (await tx.get(ref)).data() || {};
        const habits = applyTick(data, t, id, done);
        if (!habits) return null;
        tx.update(ref, { habits });
        return todayList({ ...data, habits }, t);
    });
    if (!result) { res.status(404).json({ error: 'habitude' }); return; }
    res.json(result);
});

// Le planning éditorial est relu sur la page JKME (publique), gardé dix minutes.
let planCache = { at: 0, rows: [] };
async function editorialPlan() {
    if (Date.now() - planCache.at < 600000) return planCache.rows;
    try {
        const response = await fetch('https://aurelie-martial.github.io/jkme/index.html', { signal: AbortSignal.timeout(8000) });
        if (response.ok) planCache = { at: Date.now(), rows: parsePlan(await response.text()) };
    } catch (error) {
        console.warn('planning JKME illisible', error.message);
    }
    return planCache.rows;
}

// Widget « Todo JKME » du bureau : lecture seule de la base du projet JKME (le compte de service de
// la fonction y a le rôle de lecteur). Protégé par le même code secret.
exports.widgetJkme = onRequest({ region: 'europe-west1', secrets: [WIDGET_CODE], invoker: 'public', maxInstances: 2 }, async (req, res) => {
    if (!goodCode(req.get('x-widget-code'), WIDGET_CODE.value().trim())) { res.status(401).json({ error: 'code' }); return; }
    if (req.method !== 'GET') { res.status(405).json({ error: 'demande' }); return; }
    const jkme = getApps().find(a => a.name === 'jkme') || initializeApp({ projectId: 'jkme-5bad3' }, 'jkme');
    try {
        const data = (await getFirestore(jkme).doc('users/jkme-shared').get()).data() || {};
        const today = todayKeys().iso;
        const plan = await editorialPlan();
        res.json({ ...todoSummary(data.tasks, today), posts: upcomingPosts(data.igPosts, plan, today), calendar: calendarDays(data.igPosts, plan) });
    } catch (error) {
        console.error(error);
        res.status(502).json({ error: 'jkme' });
    }
});

// Espace Nahil sur son iPad (page nahil.html et widget). Ne lit et n'écrit que les champs nahil* du
// document : le reste (budget, santé, To Do...) n'est jamais renvoyé.
const same = (given, expected) => {
    const a = Buffer.from(given || ''), b = Buffer.from(expected || '');
    return a.length === b.length && timingSafeEqual(a, b);
};

exports.espaceNahil = onRequest({ region: 'europe-west1', secrets: [NAHIL_CODE], invoker: 'public', maxInstances: 2, cors: ['https://aurelie-martial.github.io'] }, async (req, res) => {
    const childCode = NAHIL_CODE.value().trim();
    const given = req.get('x-nahil-code') || '';
    if (childCode.length < 4 || !given) { res.status(401).json({ error: 'code' }); return; }
    const db = getFirestore();
    const ref = db.doc(`users/${USER_ID}`);
    const today = todayKeys().iso;
    const lockRef = db.doc('nahilLock/espace');
    const wrong = same(given, childCode) ? null : createHmac('sha256', childCode).update(given).digest('hex');
    const access = await db.runTransaction(async tx => {
        const verdict = nahil.guard((await tx.get(lockRef)).data(), wrong, today, Date.now());
        if (verdict.lock) tx.set(lockRef, verdict.lock);
        return verdict.status;
    });
    if (access !== 200) { res.status(access).json({ error: access === 429 ? 'bloque' : 'code' }); return; }

    if (req.method === 'GET') {
        const data = (await ref.get()).data() || {};
        res.json({ ...nahil.state(data, today), summary: nahil.summary(data, today) });
        return;
    }
    const body = (req.method === 'POST' && req.body) || {};
    if (body.action !== 'check' && body.action !== 'vege') { res.status(400).json({ error: 'demande' }); return; }
    const result = await db.runTransaction(async tx => {
        const data = (await tx.get(ref)).data() || {};
        const field = body.action === 'vege' ? 'nahilVeg' : 'nahilChecks';
        const value = body.action === 'vege' ? nahil.applyVege(data, today, body) : nahil.applyCheck(data, today, body);
        if (!value) return null;
        tx.update(ref, { [field]: value });
        const updated = { ...data, [field]: value };
        return { ...nahil.state(updated, today), summary: nahil.summary(updated, today) };
    });
    if (!result) { res.status(409).json({ error: 'refus' }); return; }
    res.json(result);
});
