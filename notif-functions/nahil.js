// Espace Nahil sur son iPad : règles de calcul (sans Firebase, pour pouvoir être vérifiées à part).
const RULES = ['r1', 'toilette', 'r2', 'r4', 'r5', 'r3', 'r7', 'r9', 'tache', 'r6'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const shift = (iso, days) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const mondayOf = iso => shift(iso, -((new Date(iso + 'T12:00:00Z').getUTCDay() + 6) % 7));

// Même calcul que dans l'application : semaine choisie, sinon déduite des jours « Mon fils ».
function anchor(data, today) {
    if (data.nahilSonWeek) return data.nahilSonWeek;
    const sonDays = new Set(data.widgetSonDays || []);
    const monday = mondayOf(today), next = shift(monday, 7);
    const count = start => [0, 1, 2, 3, 4, 5, 6].filter(i => sonDays.has(shift(start, i))).length;
    return count(next) > count(monday) ? next : monday;
}

const isWithHim = (week, from) => Math.abs(Math.round((Date.parse(week) - Date.parse(from)) / (7 * 86400000))) % 2 === 0;

function goalOf(goals, week, rule) {
    const key = Object.keys(goals).filter(k => k <= week && goals[k][rule]).sort().pop();
    return key ? goals[key][rule] : (rule === 'r4' ? 2 : 5);
}

// Ce que l'iPad reçoit : uniquement l'espace Nahil.
function state(data, today) {
    return { today, sonWeek: anchor(data, today), checks: data.nahilChecks || {}, goals: data.nahilGoals || {} };
}

// Résumé pour le widget.
function summary(data, today) {
    const week = mondayOf(today), checks = data.nahilChecks || {}, goals = data.nahilGoals || {};
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => shift(week, i));
    const counts = RULES.map(r => days.filter(d => checks[d] && checks[d][r]).length);
    return {
        today, withHim: isWithHim(week, anchor(data, today)),
        stars: counts.reduce((a, b) => a + b, 0),
        won: RULES.filter((r, i) => counts[i] >= goalOf(goals, week, r)).length,
        total: RULES.length,
        done: RULES.filter(r => checks[today] && checks[today][r])
    };
}

// Cocher ou décocher : seulement la semaine en cours, jusqu'à aujourd'hui.
function applyCheck(data, today, { date, rule, done }) {
    if (!RULES.includes(rule) || !DATE.test(date || '') || typeof done !== 'boolean' || date > today) return null;
    const week = mondayOf(date);
    if (!isWithHim(week, anchor(data, today))) return null;
    if (week !== mondayOf(today)) return null;
    const checks = { ...(data.nahilChecks || {}) };
    const day = { ...(checks[date] || {}) };
    if (done) day[rule] = true; else delete day[rule];
    if (Object.keys(day).length) checks[date] = day; else delete checks[date];
    return checks;
}

module.exports = { RULES, state, summary, applyCheck };
