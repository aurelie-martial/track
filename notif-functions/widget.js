// Règles du widget « Habitudes du jour » : mêmes règles que la carte du tableau de bord, Sport inclus.
// Sans dépendance, pour pouvoir être testées seules.
function todayKeys(now = new Date()) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(now).map(x => [x.type, x.value]));
    const year = Number(p.year), month = Number(p.month) - 1, day = Number(p.day);
    return { year, month, day, key: `${year}-${month}-${day}`, iso: `${p.year}-${p.month}-${p.day}` };
}

function isArchived(h, { year, month, day }) {
    const from = h.deletedFrom;
    if (!from) return false;
    const y = from.year || 2026;
    return y < year || (y === year && (month > from.month || (month === from.month && day >= from.day)));
}

const isSonHabit = h => !!(h.withSon || (h.linkedEventId && h.linkedEventInvert));
const stateOf = v => v === true ? 'done' : v === 'missed' ? 'missed' : 'todo';

function todayList(data, t) {
    const son = data.widgetSonDays;
    const sonOff = Array.isArray(son) && !son.includes(t.iso);
    const habits = (data.habits || [])
        .filter(h => !isArchived(h, t) && !(isSonHabit(h) && sonOff) && (h.history || {})[t.key] !== 'na')
        .map(h => ({ id: String(h.id), title: h.title, category: h.category || '', state: stateOf((h.history || {})[t.key]) }));
    return { date: t.key, rest: !!(data.habitRestDays || {})[t.key], habits };
}

// Coche ou décoche une seule case ; renvoie la nouvelle liste d'habitudes, ou null si refusé.
function applyTick(data, t, id, done) {
    if (!todayList(data, t).habits.some(h => h.id === String(id))) return null;
    return data.habits.map(h => {
        if (String(h.id) !== String(id)) return h;
        const history = { ...(h.history || {}) };
        if (done) history[t.key] = true;
        else if (history[t.key] === true) delete history[t.key];
        return { ...h, history };
    });
}

module.exports = { todayKeys, todayList, applyTick };
