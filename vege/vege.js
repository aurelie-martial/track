// Défi 30 végétaux : partagé entre LilyTracker (index.html) et la page iPad (nahil.html).
// window.vegeMine et window.nahilVeg : lundi ISO -> [aliments cochés]
window.vegeMine = window.vegeMine || {};
window.nahilVeg = window.nahilVeg || {};
// Aliments ajoutés à la main : [{ id, label }]
window.vegeCustom = window.vegeCustom || [];
const VEGE_GOAL = 30;

const VEGE_ART = (() => {
    const p = (d, f) => `<path d="${d}" fill="${f}"/>`;
    const l = (d, s, w = 2.5) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round"/>`;
    const c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
    const leaf = (x, y) => p(`M${x} ${y}q3-8 11-6q-2 8-11 6z`, '#5C9E3F');
    const round = col => c(20, 23, 13, col) + leaf(20, 11);
    const oval = (col, rx = 11) => `<ellipse cx="20" cy="22" rx="${rx}" ry="14" fill="${col}"/>` + leaf(20, 9);
    const berries = col => c(14, 20, 7, col) + c(26, 20, 7, col) + c(20, 30, 7, col) + leaf(20, 13);
    const long = (col, w = 9) => l('M10 31L29 12', col, w) + l('M30 11l4-4', '#6E8F3A', 3);
    const root = col => p('M25 12l5 5L9 36z', col) + leaf(27, 13) + leaf(22, 9);
    const leaves = col => l('M20 36V18', '#A9C27A', 4) + `<ellipse cx="20" cy="17" rx="9" ry="13" fill="${col}"/>` + l('M20 8v22', '#CFE3A8', 1.5);
    const herb = col => l('M20 36V10', '#4F7F35') + [[20, 12], [12, 19], [28, 19], [12, 28], [28, 28]].map(a => `<ellipse cx="${a[0]}" cy="${a[1]}" rx="6" ry="4.5" fill="${col}"/>`).join('');
    const jar = col => `<rect x="11" y="9" width="18" height="6" rx="2" fill="#8A7A6A"/><rect x="9" y="15" width="22" height="21" rx="5" fill="${col}"/><rect x="14" y="21" width="12" height="9" rx="2" fill="#FFF7E8"/>`;
    return { p, l, c, leaf, round, oval, berries, long, root, leaves, herb, jar };
})();

const VEGE_ITEMS = (() => {
    const { p, l, c, leaf, round, oval, berries, long, root, leaves, herb, jar } = VEGE_ART;
    const florets = (a, b) => `<rect x="17" y="21" width="6" height="15" rx="2" fill="#B9CF8A"/>` + c(13, 19, 8, a) + c(27, 19, 8, a) + c(20, 13, 9, b);
    return {
        'Fruits': [
            ['banane', 'Banane', l('M9 11q3 22 24 20', '#E8BE3C', 7)],
            ['pomme', 'Pomme', p('M20 13c14-7 17 10 10 19c-4 6-7 3-10 3s-6 3-10-3c-7-9-4-26 10-19z', '#D9534F') + leaf(20, 12)],
            ['poire', 'Poire', p('M20 9c6 0 4 9 8 13s3 14-8 14s-12-10-8-14s2-13 8-13z', '#B9CF52') + leaf(20, 9)],
            ['kiwi', 'Kiwi', c(20, 21, 15, '#8B6A3E') + c(20, 21, 12, '#9CC746') + c(20, 21, 4, '#F1F3D0')],
            ['clementine', 'Clémentine', round('#F08C2E')],
            ['orange', 'Orange', round('#E8741E')],
            ['citron', 'Citron', oval('#F2D33C')],
            ['mangue', 'Mangue', p('M29 11c9 9 2 25-11 25S5 24 13 17s10-11 16-6z', '#F2A23A') + leaf(27, 11)],
            ['ananas', 'Ananas', `<ellipse cx="20" cy="26" rx="10" ry="12" fill="#E5A82E"/>` + l('M20 14V4M20 14l-7-8M20 14l7-8', '#4F8A45', 3)],
            ['fraise', 'Fraise', p('M8 16q12-8 24 0q-2 14-12 21Q10 30 8 16z', '#D9404A') + leaf(20, 13)],
            ['framboise', 'Framboise', berries('#C2406A')],
            ['myrtille', 'Myrtille', berries('#4A5A96')],
            ['raisin', 'Raisin', berries('#7B4B8E')],
            ['melon', 'Melon', c(20, 22, 14, '#D9C27A') + l('M20 8v28M11 12q6 10 0 20M29 12q-6 10 0 20', '#B59A4E', 1.5)],
            ['pasteque', 'Pastèque', p('M4 16h32q-2 18-16 18T4 16z', '#3F7D43') + p('M8 16h24q-2 13-12 13T8 16z', '#E4555C')],
            ['peche', 'Pêche', round('#F0956A')],
            ['abricot', 'Abricot', round('#F2AA45')],
            ['prune', 'Prune', oval('#6E3F78')],
            ['cerise', 'Cerise', l('M14 27q2-14 12-20M27 27q-1-10-1-20', '#5C8A35') + c(13, 29, 7, '#B8243C') + c(27, 29, 7, '#B8243C')],
            ['grenade', 'Grenade', round('#A8283A')],
            ['passion', 'Fruit de la passion', c(20, 22, 14, '#6E2F5E') + c(20, 22, 10, '#F2C33C') + c(16, 20, 1.8, '#3B2A1A') + c(23, 19, 1.8, '#3B2A1A') + c(21, 26, 1.8, '#3B2A1A')]
        ],
        'Légumes': [
            ['carotte', 'Carotte', root('#EC7B2D')],
            ['brocoli', 'Brocoli', florets('#3F7D43', '#4C914F')],
            ['choufleur', 'Chou-fleur', florets('#E9DFC2', '#F1EAD4')],
            ['courgette', 'Courgette', long('#4E8B3A')],
            ['concombre', 'Concombre', long('#3F7A45')],
            ['tomate', 'Tomate', round('#DB4437')],
            ['poivron', 'Poivron', p('M11 13q9-5 18 0q6 6 1 18q-4 8-10 3q-6 5-10-3q-5-12 1-18z', '#E0552F') + l('M20 13V6', '#4F7F35', 3)],
            ['aubergine', 'Aubergine', p('M27 11q10 10-2 20T8 33q-3-9 7-12t12-10z', '#5E3370') + leaf(27, 11)],
            ['haricot', 'Haricots verts', l('M8 30q12 0 22-20M14 35q12-2 20-18', '#5A9A3C', 4)],
            ['avocat', 'Avocat', p('M20 5c7 0 6 9 10 14s3 18-10 18S6 24 10 19S13 5 20 5z', '#4E7A34') + p('M20 9c5 0 4 8 7 12s1 13-7 13s-10-9-7-13s2-12 7-12z', '#D5E38A') + c(20, 27, 5, '#7A4E2B')],
            ['betterave', 'Betterave', c(20, 24, 12, '#86285A') + l('M20 13V5M20 13l7-7', '#5C9E3F') + l('M20 35v4', '#86285A')],
            ['radis', 'Radis', c(20, 25, 10, '#D5446A') + l('M20 35v4', '#F3D7DD') + leaf(20, 16) + leaf(14, 12)],
            ['poireau', 'Poireau', l('M20 22v14', '#E9EFD8', 9) + l('M20 23L11 6M20 23V5M20 23l9-17', '#4F8A45', 4)],
            ['oignon', 'Oignon', p('M20 8q14 10 12 20q-3 9-12 9T8 28Q6 18 20 8z', '#C9894A')],
            ['ail', 'Ail', p('M20 8q15 13 11 23q-11 9-22 0Q5 21 20 8z', '#EFE6D6') + l('M20 12v24', '#C9BBA3', 1.5)],
            ['champignon', 'Champignon', p('M6 21q2-15 14-15t14 15z', '#A9744F') + `<rect x="15" y="21" width="10" height="15" rx="4" fill="#EFE2CC"/>`],
            ['salade', 'Salade', leaves('#8FC45A')],
            ['epinard', 'Épinards', leaves('#3F7D43')],
            ['chou', 'Chou', c(20, 22, 15, '#9CBF6A') + l('M20 36q-14-8-8-23M20 36q14-8 8-23M20 36V9', '#CFE3A8', 1.5)],
            ['potiron', 'Potiron', `<ellipse cx="20" cy="24" rx="16" ry="12" fill="#E8792A"/>` + l('M20 13q-8 11 0 22q8-11 0-22', '#C85F17', 1.5) + l('M20 12V7', '#5C8A35', 3)],
            ['pommedeterre', 'Pomme de terre', `<ellipse cx="20" cy="22" rx="15" ry="11" fill="#C9A066"/>` + c(15, 20, 1.5, '#8A6A3E') + c(26, 25, 1.5, '#8A6A3E')],
            ['patatedouce', 'Patate douce', p('M5 27q8-16 22-15q11 2 8 7q-9 16-30 8z', '#B7603F')],
            ['mais', 'Maïs', `<ellipse cx="20" cy="19" rx="8" ry="15" fill="#F0C63A"/>` + p('M8 20q2 16 12 17q10-1 12-17q-8 6-12 14q-4-8-12-14z', '#6FA044')],
            ['fenouil', 'Fenouil', c(20, 28, 9, '#E3EBCB') + l('M20 20V6M20 20L11 9M20 20l9-11', '#5C9E3F', 3)]
        ],
        'Épices et herbes': [
            ['persil', 'Persil', herb('#4C9A3F')],
            ['basilic', 'Basilic', herb('#2F7D46')],
            ['menthe', 'Menthe', herb('#49A47A')],
            ['ciboulette', 'Ciboulette', l('M14 36L11 7M19 36V5M24 36l4-29', '#4F8A45', 3)],
            ['coriandre', 'Coriandre', herb('#6BAA4A')],
            ['thym', 'Thym', herb('#7C8F5A')],
            ['curry', 'Curry', jar('#E0A21C')],
            ['curcuma', 'Curcuma', jar('#D9860F')],
            ['cumin', 'Cumin', jar('#9A6B35')],
            ['paprika', 'Paprika', jar('#C63F2B')],
            ['poivre', 'Poivre', jar('#55504A')],
            ['muscade', 'Muscade', oval('#8A5A35', 10)],
            ['cannelle', 'Cannelle', l('M9 30L28 11', '#A45A2A', 6) + l('M15 34L34 15', '#8A4620', 6)],
            ['gingembre', 'Gingembre', l('M10 28q10-4 20-8M18 25l-3-11M25 22l7 9', '#D2AE6D', 7)],
            ['herbesprovence', 'Herbes de Provence', jar('#6F8A45')],
            ['mexicaines', 'Épices mexicaines', jar('#B4441F')]
        ]
    };
})();

const vegeEsc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const vegeKey = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
// Un ajout rejoint sa catégorie (sans catégorie : « Mes ajouts »). S'il porte le nom d'un
// aliment fourni, il prend sa place et son dessin, pour garder les cases déjà cochées.
const vegeCategories = () => {
    const { l, c, leaf, round, leaves, jar } = VEGE_ART;
    const art = { 'Fruits': round('#D9708C'), 'Légumes': leaves('#6FA044'), 'Épices et herbes': jar('#8C7A9E') };
    const other = c(20, 23, 13, '#8FAF6A') + leaf(20, 11) + l('M14 23h12M20 17v12', '#fff', 3);
    const out = Object.fromEntries(Object.entries(VEGE_ITEMS).map(([cat, items]) => [cat, [...items]]));
    window.vegeCustom.forEach(a => {
        const label = vegeEsc(a.label);
        for (const [cat, items] of Object.entries(out)) {
            const i = items.findIndex(x => vegeKey(x[1]) === vegeKey(label));
            if (i >= 0) { items[i] = [a.id, items[i][1], items[i][2]]; return; }
        }
        const cat = art[a.cat] ? a.cat : 'Mes ajouts';
        (out[cat] = out[cat] || []).push([a.id, label, art[a.cat] || other]);
    });
    return out;
};

// Nouvel aliment : ajouté à la liste des deux, et coché pour moi.
function addVege(event) {
    event.preventDefault();
    const input = event.target.elements.food;
    const label = input.value.trim().slice(0, 30);
    const cat = event.target.elements.cat.value;
    if (!label) return;
    let found = Object.values(vegeCategories()).flat().find(i => vegeKey(i[1]) === vegeKey(vegeEsc(label)));
    if (!found) {
        const id = 'x' + Array.from({ length: 10 }, () => String.fromCharCode(97 + Math.floor(Math.random() * 26))).join('');
        window.vegeCustom = [...window.vegeCustom, { id, label, cat }];
        found = [id];
    }
    input.value = '';
    if (!vegeList('mine').includes(found[0])) toggleVege('mine', found[0]);
}
const vegeWeek = () => formatDateISO(getMondayOfWeek(new Date()));
const vegeList = who => (who === 'nahil' ? window.nahilVeg : window.vegeMine)[vegeWeek()] || [];
const vegeCount = who => who === 'mine' && window.vegeMineCount != null ? window.vegeMineCount : vegeList(who).length;

function toggleVege(who, id) {
    const store = who === 'nahil' ? window.nahilVeg : window.vegeMine;
    const list = new Set(vegeList(who));
    const done = !list.has(id);
    if (done) list.add(id); else list.delete(id);
    store[vegeWeek()] = [...list];
    renderVege();
    if (who === 'nahil' && window.nahilSend) window.nahilSend({ action: 'vege', food: id, done });
    else saveData();
}

// Supprimer un aliment ajouté à la main (et sa case cochée cette semaine, des deux côtés).
function removeVege(id) {
    window.vegeCustom = window.vegeCustom.filter(a => a.id !== id);
    for (const store of [window.vegeMine, window.nahilVeg]) {
        const list = store[vegeWeek()];
        if (list) store[vegeWeek()] = list.filter(x => x !== id);
    }
    renderVege();
    saveData();
}

// who : 'mine' (sous-onglet Santé) ou 'nahil' (Espace Nahil et iPad)
function renderVegeIn(root, who) {
    const duel = isNahilWeek(vegeWeek());
    const playing = who === 'mine' || duel;
    const left = 7 - ((new Date().getDay() + 6) % 7);
    const bar = (name, n, cls) => `<div class="vg-row"><span>${name}</span><b>${n} / ${VEGE_GOAL}</b></div>
        <div class="vg-bar"><i class="${cls}" style="width:${Math.min(100, n / VEGE_GOAL * 100)}%"></i></div>`;
    let scores;
    if (!duel) scores = who === 'mine' ? bar('Moi', vegeCount('mine'), 'me') : '<p class="vg-note">Le duel revient la semaine où tu es avec maman.</p>';
    else if (who === 'mine') scores = bar('Moi', vegeCount('mine'), 'me') + bar('Nahil', vegeCount('nahil'), 'him');
    else scores = bar('Moi', vegeCount('nahil'), 'him') + bar('Maman', vegeCount('mine'), 'me');
    const ticked = new Set(vegeList(who));
    const grids = !playing ? '' : Object.entries(vegeCategories()).map(([cat, items]) => `<h4>${cat}</h4><div class="vg-grid">${items.map(([id, label, art]) =>
        `<button type="button" class="${ticked.has(id) ? 'on' : ''}" aria-pressed="${ticked.has(id)}" onclick="toggleVege('${who}','${id}')"><svg viewBox="0 0 40 40" aria-hidden="true">${art}</svg><span>${label}</span></button>`).join('')}</div>`).join('');
    const form = who !== 'mine' ? '' : `<form class="vg-add" onsubmit="addVege(event)"><input name="food" maxlength="30" placeholder="Ajouter un aliment" aria-label="Ajouter un aliment" autocomplete="off"><select name="cat" aria-label="Catégorie" required><option value="">Catégorie</option><option value="Fruits">Fruit</option><option value="Légumes">Légume</option><option value="Épices et herbes">Épice ou herbe</option></select><button type="submit">Ajouter</button></form>${!window.vegeCustom.length ? '' : `<p class="vg-note vg-mine-added">Mes ajouts (touche ✕ pour supprimer)</p><div class="vg-chips">${window.vegeCustom.map(a => `<button type="button" onclick="removeVege('${vegeEsc(a.id)}')" aria-label="Supprimer ${vegeEsc(a.label)}">${vegeEsc(a.label)} ✕</button>`).join('')}</div>`}`;
    const typed = root.querySelector('.vg-add input')?.value || '';
    const chosen = root.querySelector('.vg-add select')?.value || '';
    root.innerHTML = `<div class="vg vg-${who}"><h3>Défi 30 végétaux</h3>
        <p class="vg-note">${duel ? 'Duel de la semaine' : 'Semaine en solo'} · ${left === 1 ? 'dernier jour' : 'encore ' + left + ' jours'}</p>
        <div aria-live="polite">${scores}</div>${form}${grids}</div>`;
    if (typed) root.querySelector('.vg-add input').value = typed;
    if (typed && chosen) root.querySelector('.vg-add select').value = chosen;
}

function renderVege() {
    const mine = document.getElementById('vege-mine');
    if (mine) renderVegeIn(mine, 'mine');
    const his = document.getElementById('vege-nahil');
    if (his) renderVegeIn(his, 'nahil');
}
