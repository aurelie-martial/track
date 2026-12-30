// Règles du widget « Habitudes du jour » : mêmes règles que la carte du tableau de bord, Sport inclus.
// Sans dépendance externe, pour pouvoir être testées seules.
const { mealText } = require('./menu');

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

// Tâches pas encore cochées du ou des blocs « prio » de la To Do ; null s'il n'y a aucun bloc.
function prioTasks(data) {
    const blocks = Object.keys(data.todoData || {}).filter(name => /prio/i.test(name));
    if (!blocks.length) return null;
    return blocks.flatMap(block => (data.todoData[block] || [])
        .filter(task => task && !task.completed && String(task.text || '').trim())
        .map(task => ({ block, id: String(task.id), text: String(task.text).trim() })));
}

// Coche une tâche Prio ; renvoie le nouveau todoData, ou null si la tâche est introuvable.
function applyPrioTick(data, block, id) {
    if (!(prioTasks(data) || []).some(t => t.block === block && t.id === String(id))) return null;
    return { ...data.todoData, [block]: data.todoData[block].map(task => task && String(task.id) === String(id) ? { ...task, completed: true } : task) };
}

// Résumé du jour : mêmes comptes que le tableau de bord (habitudes hors Sport), séance et repas.
function daySummary(data, t) {
    const list = todayList(data, t);
    const others = list.habits.filter(h => !/^\s*sport\s*$/i.test(h.category));
    const plan = String((data.sportWeekPlans || {})[t.iso] || '').trim();
    const planned = !!(plan || (data.sportWeekPhotos || {})[t.iso]) && !/repos|😴/i.test(plan);
    const manual = (data.sportWeekDone || {})[t.iso];
    const done = planned && (manual === true || (manual !== false && (data.sportActivities || []).some(a => a.date === t.iso)));
    const meals = (data.mealPlans || {})[t.iso] || {};
    const tasks = prioTasks(data);
    return {
        prio: tasks && tasks.map(t => t.text),
        prioTasks: tasks,
        habits: {
            done: others.filter(h => h.state === 'done').length,
            missed: others.filter(h => h.state === 'missed').length,
            total: others.length,
            rest: list.rest
        },
        sport: { planned, done, label: planned ? plan || 'Séance prévue' : '' },
        meals: { lunch: mealText(meals, 'lunch'), dinner: mealText(meals, 'dinner') }
    };
}

module.exports = { todayKeys, todayList, applyTick, daySummary, applyPrioTick };
