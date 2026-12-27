// Résumé de la Todo JKME pour le widget du bureau. Sans dépendance, pour pouvoir être testé seul.
// Mêmes règles que le planning JKME : semaines du lundi au dimanche, les « brouillons » sont ignorés.
const PROJECTS = [['insta', 'Instagram'], ['roman', 'Roman graphique'], ['projet', 'Projet']];

const shift = (iso, days) => {
    const d = new Date(`${iso}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
};

function weekNumber(iso) {
    const d = new Date(`${iso}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    return Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000) / 7);
}

function todoSummary(tasks, today) {
    const day = new Date(`${today}T12:00:00Z`).getUTCDay() || 7;
    const monday = shift(today, 1 - day), sunday = shift(today, 7 - day);
    const dated = (tasks || []).filter(t => t && t.due && t.status !== 'sandbox');
    const open = dated.filter(t => t.status !== 'done');
    const short = t => ({ title: String(t.title || ''), due: t.due });
    const week = dated.filter(t => t.due >= monday && t.due <= sunday);
    const known = PROJECTS.map(p => p[0]);
    return {
        week: weekNumber(today),
        done: week.filter(t => t.status === 'done').length,
        total: week.length,
        late: open.filter(t => t.due < today).sort((a, b) => a.due.localeCompare(b.due)).map(short),
        projects: PROJECTS.map(([id, label]) => ({
            id, label,
            // Une tâche sans projet connu est rangée avec le roman, comme dans JKME.
            tasks: open.filter(t => (known.includes(t.project) ? t.project : 'roman') === id && t.due >= today && t.due <= sunday)
                .sort((a, b) => a.due.localeCompare(b.due)).map(short)
        }))
    };
}

// Planning éditorial écrit dans la page JKME (IG_CAL_PLAN) : [date, statut, format, titre].
function parsePlan(html) {
    const block = (/const IG_CAL_PLAN = \[([\s\S]*?)\n\s*\];/.exec(html) || [])[1] || '';
    return [...block.matchAll(/\['(\d{4}-\d{2}-\d{2})','(\w+)','([^']*)','((?:[^'\\]|\\.)*)'\]/g)]
        .map(([, date, status, format, title]) => ({ date, status, format, title: title.replace(/\\(.)/g, '$1') }));
}

// Posts à venir, comme le calendrier Instagram de JKME : ceux de l'appli (leur propre statut),
// puis les lignes du planning qui n'ont pas encore de post dans l'appli. Les publiés sont retirés.
function upcomingPosts(posts, plan, today) {
    const inApp = {}, seen = {}, out = [];
    for (const p of posts || []) {
        if (!p || !p.pubDate) continue;
        inApp[p.pubDate] = (inApp[p.pubDate] || 0) + 1;
        const title = String(p.menuName || '').trim() || String(p.caption || '').trim().slice(0, 40) || '(sans légende)';
        out.push({ date: p.pubDate, status: p.status || 'draft', title });
    }
    for (const row of plan) {
        seen[row.date] = (seen[row.date] || 0) + 1;
        if (seen[row.date] > (inApp[row.date] || 0)) out.push({ date: row.date, status: row.status, title: row.title });
    }
    return out.filter(p => p.date >= today && p.status !== 'published').sort((a, b) => a.date.localeCompare(b.date));
}

module.exports = { todoSummary, parsePlan, upcomingPosts };
