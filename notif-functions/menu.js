// Composition du message, sans dépendance, pour pouvoir être testée seule.
function parisNow(now = new Date()) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23'
    }).formatToParts(now).map(p => [p.type, p.value]));
    return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

function mealText(plan, field) {
    const meal = plan[field];
    if (!meal) return '';
    let text;
    if (typeof meal === 'string') text = meal;
    else if (plan[field + 'Unknown']) text = meal.note;
    else text = typeof meal.texte === 'string' ? meal.texte : [meal.proteine, meal.feculent, meal.legumes].filter(Boolean).join('\n');
    return String(text || '').split('\n').map(l => l.trim()).filter(Boolean).join(', ');
}

// Renvoie null s'il n'y a aucun repas inscrit ce jour-là.
function composeMenu(mealPlans, date) {
    const plan = (mealPlans || {})[date] || {};
    const lines = [['Midi', 'lunch'], ['Soir', 'dinner']]
        .map(([label, field]) => [label, mealText(plan, field)])
        .filter(([, text]) => text)
        .map(([label, text]) => `${label} : ${text}`);
    return lines.length ? lines.join('\n') : null;
}

module.exports = { parisNow, composeMenu, mealText };
