// Espace Nahil : partagé entre LilyTracker (index.html) et la page de son iPad (nahil.html)
const NAHIL_HTML = `
<div id="subtab-nahil">
            <div class="nh">
                <nav class="nh-menu">
                    <button type="button" data-view="habits" class="on" onclick="showNahilView('habits')">Habitudes</button>
                    <button type="button" data-view="wheel" onclick="showNahilView('wheel')">Roue des émotions</button>
                    <button type="button" data-view="progress" onclick="showNahilView('progress')">Évolution</button>
                    <button type="button" data-view="vege" onclick="showNahilView('vege')">Défi 30</button>
                </nav>
                <div data-panel="vege" hidden><div id="vege-nahil"></div></div>
                <div data-panel="habits">
                <div class="nh-week">
                    <button type="button" onclick="moveNahilWeek(-1)" aria-label="Semaine précédente">‹</button>
                    <span id="nahil-week-label"></span>
                    <button type="button" onclick="moveNahilWeek(1)" aria-label="Semaine suivante">›</button>
                </div>
                <p id="nahil-score" class="nh-score"></p>
                <p class="nh-away"><span id="nahil-away-label"></span> <button type="button" onclick="toggleNahilWeekPresence()">Inverser les semaines</button></p>
                <div id="nahil-rules"></div>
                <p class="nh-foot">Des petites habitudes aujourd'hui,<br><b>d'incroyables résultats demain ! ⭐</b></p>
                </div>
                <div class="nh-wheel" data-panel="wheel" hidden>
                    <h3>Ma roue des émotions</h3>
                    <p>Comment je me sens ? Touche la roue.</p>
                    <svg id="nahil-wheel" viewBox="-200 -200 400 400" role="group" aria-label="Roue des émotions"></svg>
                    <div id="nahil-emotion" class="nh-emotion" aria-live="polite">Au centre, je choisis la famille. Autour, le mot le plus juste.</div>
                </div>
                <div class="nh-progress" data-panel="progress" hidden>
                    <table>
                        <thead><tr><th>Semaine</th><th>⭐ Étoiles</th><th>🏆 Objectifs</th><th>Évolution</th></tr></thead>
                        <tbody id="nahil-progress-body"></tbody>
                    </table>
                    <h3>Règle par règle</h3>
                    <p class="nh-legend">Nombre de jours réussis par semaine. En vert : objectif atteint.</p>
                    <div id="nahil-progress-rules"></div>
                </div>
            </div>
            </div>
`;

// ---------- PAGE ESPACE NAHIL : les règles de l'affiche, cochées jour par jour ----------
// window.nahilChecks : date ISO -> { identifiant de règle: true }
const NAHIL_RULES = [
    { id: 'r1', c: '#173f8a', a: 'Petit dej sportif', b: 'le matin', img: 'r1' },
    { id: 'toilette', c: '#e8930c', a: 'Faire sa toilette', b: 'sans que ça soit demandé', emo: '🪥 🚿 🧼' },
    { id: 'r2', c: '#2e8b3a', a: 'Ranger ce qui est sorti', b: 'avant de sortir autre chose', img: 'r2' },
    { id: 'r4', c: '#6b3f9e', a: 'Apprendre', b: 'des langues', img: 'r4' },
    { id: 'r5', c: '#16858c', a: 'Définir et', b: 'gérer ses émotions', img: 'r5' },
    { id: 'r3', c: '#12284c', a: 'Chambre en ordre', b: 'chaque soir', img: 'r3' },
    { id: 'r7', c: '#d93a32', a: 'Parler correctement', b: 'à maman', img: 'r7' },
    { id: 'r9', c: '#e8760c', a: 'Aider', b: 'sans râler', img: 'r9' },
    { id: 'tache', c: '#4d9a2a', a: 'Faire une tâche', b: 'sans que ce soit demandé', img: 'r8' },
    { id: 'r6', c: '#6b3f9e', a: 'Dodo avant 21h', b: '21h30 selon foot', img: 'r6' }
];
window.nahilChecks = {};
// Objectifs (nombre de jours par semaine) : lundi ISO -> { identifiant de règle: n }.
// Un objectif saisi vaut pour sa semaine et les suivantes, jusqu'au prochain changement ;
// les semaines passées gardent le leur.
window.nahilGoals = {};
let nahilWeekStart = null;

function getNahilGoal(weekISO, ruleId) {
    const key = Object.keys(window.nahilGoals).filter(k => k <= weekISO && window.nahilGoals[k][ruleId]).sort().pop();
    if (key) return window.nahilGoals[key][ruleId];
    return ruleId === 'r4' ? 2 : 5;
}

function setNahilGoal(weekISO, ruleId, value) {
    const n = Math.min(7, Math.max(1, value));
    // La semaine suivante déjà passée ne doit pas changer : on lui fige son objectif actuel.
    const next = new Date(weekISO + 'T12:00:00'); next.setDate(next.getDate() + 7);
    const nextISO = formatDateISO(next);
    if (nextISO <= formatDateISO(getMondayOfWeek(new Date())) && !window.nahilGoals[nextISO]?.[ruleId]) {
        window.nahilGoals[nextISO] = { ...window.nahilGoals[nextISO], [ruleId]: getNahilGoal(nextISO, ruleId) };
    }
    window.nahilGoals[weekISO] = { ...window.nahilGoals[weekISO], [ruleId]: n };
    renderNahil();
    saveData();
}

function moveNahilWeek(step) {
    nahilWeekStart.setDate(nahilWeekStart.getDate() + 7 * step);
    renderNahil();
}

function toggleNahilCheck(dateStr, ruleId) {
    const day = window.nahilChecks[dateStr] || {};
    if (day[ruleId]) delete day[ruleId]; else day[ruleId] = true;
    if (Object.keys(day).length) window.nahilChecks[dateStr] = day; else delete window.nahilChecks[dateStr];
    renderNahil();
    if (window.nahilSend) window.nahilSend({ action: 'check', date: dateStr, rule: ruleId, done: !!day[ruleId] });
    else saveData();
}

// Roue des émotions : 6 familles au centre, 3 nuances chacune autour. Rien n'est enregistré.
const NAHIL_EMOTIONS = [
    { n: 'Joie', e: '😄', c: '#f7c843', m: ['Content', 'Fier', 'Excité'], tip: 'Je partage ma joie : je raconte ce qui m’a fait plaisir.' },
    { n: 'Calme', e: '😌', c: '#8fce8a', m: ['Tranquille', 'Confiant', 'Rassuré'], tip: 'Je profite de ce moment et je remarque ce qui m’aide à me sentir bien.' },
    { n: 'Surprise', e: '😮', c: '#f6a35c', m: ['Étonné', 'Curieux', 'Perdu'], tip: 'Je pose une question pour comprendre ce qui se passe.' },
    { n: 'Peur', e: '😨', c: '#b79ad9', m: ['Inquiet', 'Stressé', 'Timide'], tip: 'Je le dis à un adulte en qui j’ai confiance. Je souffle doucement 5 fois.' },
    { n: 'Tristesse', e: '😢', c: '#8fc0ea', m: ['Déçu', 'Seul', 'Vexé'], tip: 'J’ai le droit de pleurer. Je demande un câlin ou je parle à quelqu’un.' },
    { n: 'Colère', e: '😠', c: '#ee8078', m: ['Énervé', 'Frustré', 'Jaloux'], tip: 'Je m’éloigne un moment, je respire 5 fois, puis je dis avec des mots ce qui ne va pas.' }
];

function renderNahilWheel() {
    const svg = document.getElementById('nahil-wheel');
    if (!svg || svg.childElementCount) return;
    const pt = (r, a) => `${(r * Math.cos(a * Math.PI / 180)).toFixed(2)} ${(r * Math.sin(a * Math.PI / 180)).toFixed(2)}`;
    const arc = (r1, r2, a, b) => `M${pt(r1, a)}L${pt(r2, a)}A${r2} ${r2} 0 0 1 ${pt(r2, b)}L${pt(r1, b)}A${r1} ${r1} 0 0 0 ${pt(r1, a)}Z`;
    const slice = (i, word, d, label) => `<g class="nh-slice" role="button" tabindex="0" data-i="${i}" data-word="${word}" aria-label="${word}">${d}${label}</g>`;
    svg.innerHTML = NAHIL_EMOTIONS.map((em, i) => {
        const start = -120 + i * 60, mid = start + 30;
        const [x, y] = pt(66, mid).split(' ').map(Number);
        const family = slice(i, em.n, `<path d="${arc(0.1, 100, start, start + 60)}" fill="${em.c}"/>`,
            `<text x="${x}" y="${y - 6}" font-size="22">${em.e}</text><text x="${x}" y="${y + 17}" font-size="13">${em.n}</text>`);
        const nuances = em.m.map((word, k) => {
            const a = start + k * 20, c = a + 10;
            const flip = Math.cos(c * Math.PI / 180) < 0; // texte jamais à l'envers
            return slice(i, word, `<path d="${arc(100, 196, a, a + 20)}" fill="${em.c}" fill-opacity=".45"/>`,
                `<text transform="rotate(${flip ? c + 180 : c}) translate(${flip ? -148 : 148} 0)" font-size="14">${word}</text>`);
        }).join('');
        return family + nuances;
    }).join('');
    const pick = (ev) => {
        const g = ev.target.closest('.nh-slice');
        if (!g) return;
        svg.querySelectorAll('.nh-slice').forEach(el => el.classList.toggle('on', el === g));
        const em = NAHIL_EMOTIONS[g.dataset.i];
        const box = document.getElementById('nahil-emotion');
        box.style.borderColor = em.c;
        box.innerHTML = `<b>${em.e} Je me sens ${g.dataset.word === em.n ? 'dans la famille « ' + em.n + ' »' : g.dataset.word.toLowerCase()}</b>${em.tip}`;
    };
    svg.addEventListener('click', pick);
    svg.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(ev); } });
}

function showNahilView(view) {
    document.querySelectorAll('#subtab-nahil [data-panel]').forEach(el => el.hidden = el.dataset.panel !== view);
    document.querySelectorAll('#subtab-nahil .nh-menu button').forEach(el => el.classList.toggle('on', el.dataset.view === view));
}

// Une semaine sur deux avec Nahil. window.nahilSonWeek = lundi d'une semaine où il est là
// (fixé avec « Inverser les semaines »). Tant qu'il est vide, on le déduit de l'agenda :
// celle des deux semaines (celle-ci ou la suivante) qui compte le plus de jours « Mon fils ».
window.nahilSonWeek = '';

function getNahilAnchor() {
    if (window.nahilSonWeek) return window.nahilSonWeek;
    const monday = getMondayOfWeek(new Date());
    const next = new Date(monday); next.setDate(next.getDate() + 7);
    const count = start => [...Array(7)].filter((_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return isSonDay(d); }).length;
    return formatDateISO(count(next) > count(monday) ? next : monday);
}

function isNahilWeek(weekISO) {
    const weeks = Math.round((new Date(weekISO + 'T12:00:00') - new Date(getNahilAnchor() + 'T12:00:00')) / (7 * 86400000));
    return Math.abs(weeks) % 2 === 0;
}

function toggleNahilWeekPresence() {
    const d = new Date(getNahilAnchor() + 'T12:00:00'); d.setDate(d.getDate() + 7);
    window.nahilSonWeek = formatDateISO(d);
    renderNahil();
    saveData();
}

// Tableau des semaines, de la première cochée jusqu'à la semaine en cours
function renderNahilProgress() {
    const body = document.getElementById('nahil-progress-body');
    const current = formatDateISO(getMondayOfWeek(new Date()));
    const first = Object.keys(window.nahilChecks).sort()[0];
    const d = getMondayOfWeek(first ? new Date(first + 'T12:00:00') : new Date());
    const rows = [];
    for (; formatDateISO(d) <= current; d.setDate(d.getDate() + 7)) {
        const week = formatDateISO(d);
        const days = [...Array(7)].map((_, i) => { const x = new Date(d); x.setDate(x.getDate() + i); return formatDateISO(x); });
        const counts = NAHIL_RULES.map(r => days.filter(iso => window.nahilChecks[iso]?.[r.id]).length);
        rows.push({
            week, counts, label: d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
            stars: counts.reduce((a, b) => a + b, 0),
            won: NAHIL_RULES.filter((r, i) => counts[i] >= getNahilGoal(week, r.id)).length,
            here: isNahilWeek(week)
        });
    }
    const max = Math.max(1, ...rows.map(r => r.stars));
    let previous = null;
    body.innerHTML = rows.map(r => {
        const away = !r.here && !r.stars;
        let trend = '—';
        if (!away) {
            if (previous !== null) {
                const diff = r.stars - previous;
                trend = diff > 0 ? `<span class="nh-ok">▲ +${diff}</span>` : diff < 0 ? `<span class="nh-ko">▼ ${diff}</span>` : '= 0';
            }
            previous = r.stars;
        }
        if (away) return `<tr class="away"><td>${r.label}</td><td colspan="3">Semaine sans Nahil</td></tr>`;
        return `<tr><td>${r.label}${r.week === current ? '<small>en cours</small>' : ''}</td>
            <td><b>${r.stars}</b><i style="width:${Math.round(r.stars / max * 100)}%"></i></td>
            <td>${r.won} / ${NAHIL_RULES.length}</td><td>${r.week === current ? '⏳' : trend}</td></tr>`;
    }).reverse().join('');

    // Une carte par règle : les 8 dernières semaines avec lui, de la plus ancienne à la plus récente
    const shown = rows.filter(r => r.here || r.stars).slice(-8);
    document.getElementById('nahil-progress-rules').innerHTML = NAHIL_RULES.map((rule, i) => {
        const finished = shown.filter(r => r.week !== current);
        let trend = '';
        if (finished.length > 1) {
            const diff = finished[finished.length - 1].counts[i] - finished[finished.length - 2].counts[i];
            trend = diff > 0 ? '<span class="nh-ok">▲ en progrès</span>' : diff < 0 ? '<span class="nh-ko">▼ en baisse</span>' : '<span>= stable</span>';
        }
        const bars = shown.map(r => {
            const n = r.counts[i], ok = n >= getNahilGoal(r.week, rule.id);
            return `<div class="nh-bar${ok ? ' ok' : ''}"><b>${n}</b><i style="height:${Math.max(3, n / 7 * 54)}px"></i><small>${r.label}</small></div>`;
        }).join('');
        return `<article class="nh-evo" style="--c:${rule.c}">
            <p><span class="nh-badge">${i + 1}</span><span class="nh-evo-name">${rule.a} ${rule.b}</span>${trend}</p>
            <div class="nh-bars">${bars}</div>
        </article>`;
    }).join('');
}

function mountNahil() {
    const root = document.getElementById('nahil-root');
    if (root && !root.childElementCount) root.innerHTML = NAHIL_HTML;
}

function renderNahil() {
    mountNahil();
    renderNahilWheel();
    const box = document.getElementById('nahil-rules');
    if (!box) return;
    if (!nahilWeekStart) nahilWeekStart = getMondayOfWeek(new Date());
    const todayStr = formatDateISO(new Date());
    const days = [...Array(7)].map((_, i) => {
        const d = new Date(nahilWeekStart); d.setDate(d.getDate() + i);
        return { d, iso: formatDateISO(d) };
    });
    const fmt = d => d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
    document.getElementById('nahil-week-label').textContent = `${fmt(days[0].d)} – ${fmt(days[6].d)}`;

    let stars = 0, won = 0;
    const week = days[0].iso;
    const here = isNahilWeek(week);
    box.classList.toggle('away', !here);
    document.getElementById('nahil-away-label').textContent = here ? 'Semaine avec Nahil' : 'Semaine sans Nahil';
    const over = days[6].iso < todayStr;
    box.innerHTML = NAHIL_RULES.map((r, i) => {
        const done = days.filter(x => window.nahilChecks[x.iso]?.[r.id]).length;
        stars += done;
        const goal = getNahilGoal(week, r.id);
        const ok = done >= goal;
        if (ok) won++;
        const status = ok ? '🏆 Réussi' : over ? '❌ Pas réussi' : `⏳ ${done} / ${goal}`;
        return `<article class="nh-rule" style="--c:${r.c}">
            <div class="nh-top">
                <span class="nh-num">${i + 1}</span>
                <p class="nh-text">${r.a}<em>${r.b}</em></p>
                ${r.img ? `<img class="nh-img" src="nahil/${r.img}.webp?v=2" alt="" loading="lazy">` : `<span class="nh-img nh-emo" aria-hidden="true">${r.emo}</span>`}
            </div>
            <div class="nh-days">${days.map(x => {
                const on = !!window.nahilChecks[x.iso]?.[r.id];
                const cls = [on ? 'on' : '', x.iso === todayStr ? 'today' : ''].join(' ');
                const name = x.d.toLocaleDateString('fr-FR', { weekday: 'long' });
                return `<button type="button" class="${cls}" aria-pressed="${on}" ${here && (!window.nahilCanCheck || window.nahilCanCheck(x.iso)) ? '' : 'disabled'} aria-label="${name} ${x.d.getDate()}" onclick="toggleNahilCheck('${x.iso}','${r.id}')">${on ? '★' : name.slice(0, 1).toUpperCase() + '<br>' + x.d.getDate()}</button>`;
            }).join('')}</div>
            <div class="nh-goal">
                <span>Objectif
                    <button type="button" ${here ? '' : 'disabled'} aria-label="Baisser l'objectif" onclick="setNahilGoal('${week}','${r.id}',${goal - 1})">−</button>
                    <b>${goal} j</b>
                    <button type="button" ${here ? '' : 'disabled'} aria-label="Augmenter l'objectif" onclick="setNahilGoal('${week}','${r.id}',${goal + 1})">+</button>
                </span>
                <span class="${ok ? 'nh-ok' : over ? 'nh-ko' : ''}">${status}${over ? ` (${done} / ${goal})` : ''}</span>
            </div>
        </article>`;
    }).join('');
    document.getElementById('nahil-score').textContent = `⭐ ${stars} étoile${stars > 1 ? 's' : ''} · 🏆 ${won} / ${NAHIL_RULES.length} objectifs réussis`;
    document.getElementById('nahil-score').hidden = !here;
    renderNahilProgress();
    renderVege();
}

