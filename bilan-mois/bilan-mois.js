// Bilan du mois : sport, poids et habitudes. Tout est calculé à l'ouverture à partir des données
// déjà en mémoire ; rien n'est enregistré ni modifié.
(function () {
    var MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    var FIRST = 2026 * 12; // premières données du tracker
    var shown = null;      // mois affiché (année * 12 + mois)

    function index(d) { return d.getFullYear() * 12 + d.getMonth(); }
    // Les 5 premiers jours d'un mois, on ouvre le mois qui vient de se terminer.
    function defaultMonth() {
        var now = new Date();
        return Math.max(FIRST, index(now) - (now.getDate() <= 5 ? 1 : 0));
    }
    function name(i) { return MONTHS[i % 12] + ' ' + Math.floor(i / 12); }
    function days(i) {
        var y = Math.floor(i / 12), m = i % 12, today = new Date(), out = [];
        for (var d = new Date(y, m, 1); d.getMonth() === m && d <= today; d.setDate(d.getDate() + 1)) out.push(new Date(d));
        return out;
    }
    function iso(d) { return formatDateISO(d); }
    function key(d) { return d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate(); }
    function num(v, digits) { return v.toLocaleString('fr-FR', { maximumFractionDigits: digits === undefined ? 1 : digits }); }
    function signed(v, unit) { return (v > 0 ? '+' : v < 0 ? '−' : '±') + num(Math.abs(v)) + (unit || ''); }
    function duration(min) {
        var h = Math.floor(min / 60), m = Math.round(min % 60);
        return h ? h + ' h' + (m ? ' ' + String(m).padStart(2, '0') : '') : m + ' min';
    }

    function sport(i) {
        var list = days(i), dates = {}, planned = 0, done = 0;
        list.forEach(function (d) {
            var s = iso(d);
            dates[s] = true;
            if ((window.sportWeekPlans[s] || '').trim()) { planned++; if (isSportDayDone(s)) done++; }
        });
        var acts = (window.sportActivities || []).filter(function (a) { return dates[a.date]; });
        var active = {}, types = {}, minutes = 0, calories = 0;
        acts.forEach(function (a) {
            var t = normalizeActivityType(a.type) || 'Autre';
            active[a.date] = true;
            types[t] = types[t] || { n: 0, min: 0 };
            types[t].n++;
            types[t].min += +a.duration || 0;
            minutes += +a.duration || 0;
            calories += +a.calories || 0;
        });
        // Une séance cochée à la main, sans activité enregistrée, compte aussi comme jour actif.
        list.forEach(function (d) { if (window.sportWeekDone[iso(d)] === true) active[iso(d)] = true; });
        return { sessions: acts.length, activeDays: Object.keys(active).length, minutes: minutes, calories: calories, types: types, planned: planned, done: done };
    }

    function measures(field) {
        return (window.sportMeasurements || []).filter(function (m) {
            return m[field] !== null && m[field] !== undefined && m[field] !== '' && !isNaN(+m[field]);
        }).sort(function (a, b) { return a.date.localeCompare(b.date) || a.id - b.id; });
    }
    function body(i, field) {
        var prefix = Math.floor(i / 12) + '-' + String(i % 12 + 1).padStart(2, '0');
        var all = measures(field);
        var month = all.filter(function (m) { return m.date.slice(0, 7) === prefix; });
        if (!month.length) return null;
        var values = month.map(function (m) { return +m[field]; });
        var before = all.filter(function (m) { return m.date < prefix; }).pop();
        var last = values[values.length - 1];
        // Évolution : depuis la dernière mesure d'avant le mois, sinon depuis la première du mois.
        var from = before ? +before[field] : (values.length > 1 ? values[0] : null);
        return {
            values: values, last: last, min: Math.min.apply(null, values), max: Math.max.apply(null, values),
            mean: values.reduce(function (t, v) { return t + v; }, 0) / values.length,
            delta: from === null ? null : Math.round((last - from) * 10) / 10,
            since: before ? formatDateFRShort(before.date) : formatDateFRShort(month[0].date)
        };
    }

    // Mêmes règles que la colonne « Réussite » : faits ÷ (faits + pas faits).
    function habits(i) {
        var y = Math.floor(i / 12), m = i % 12, list = days(i);
        return (window.habits || []).filter(function (h) { return !isHabitHiddenInMonth(h, y, m); }).map(function (h) {
            var done = 0, missed = 0;
            list.forEach(function (d) {
                if (window.habitRestDays && window.habitRestDays[key(d)]) return;
                if (isHabitArchivedOnDay(h, y, m, d.getDate()) || (isSonHabit(h) && !isSonDay(d))) return;
                if (h.history[key(d)] === true) done++;
                else if (h.history[key(d)] === 'missed') missed++;
            });
            return { title: h.title, category: h.category, done: done, missed: missed, rate: done + missed ? Math.round(done * 100 / (done + missed)) : null };
        }).filter(function (h) { return h.done + h.missed > 0; });
    }
    function overall(rows) {
        var done = 0, total = 0;
        rows.forEach(function (h) { done += h.done; total += h.done + h.missed; });
        return total ? Math.round(done * 100 / total) : null;
    }

    function tile(value, label) {
        return '<div class="rounded-2xl bg-slate-50 py-3 px-2 text-center"><div class="text-2xl font-extrabold text-slate-800">' + value +
            '</div><div class="text-[11px] font-semibold text-slate-400">' + label + '</div></div>';
    }
    function block(title, color, content) {
        return '<div class="bg-white rounded-2xl border border-slate-100 shadow-xs p-4 space-y-3"><div class="text-[11px] font-bold uppercase tracking-wide ' + color + '">' + title + '</div>' + content + '</div>';
    }
    function empty(text) { return '<div class="text-sm text-slate-400">' + text + '</div>'; }
    function compare(text) { return '<div class="text-xs text-slate-500">' + text + '</div>'; }

    function sportBlock(i) {
        var s = sport(i), p = sport(i - 1);
        if (!s.sessions && !s.activeDays && !s.planned) return block('💪 Sport', 'text-emerald-600', empty('Aucune séance ce mois-ci.'));
        var html = '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">' + tile(s.sessions, 'activités') + tile(s.activeDays, 'jours actifs') +
            tile(duration(s.minutes), 'de sport') + tile(num(s.calories, 0), 'kcal') + '</div>';
        if (s.planned) html += '<div class="text-sm text-slate-700">Séances prévues réalisées : <b>' + s.done + ' sur ' + s.planned + '</b></div>';
        html += Object.keys(s.types).sort(function (a, b) { return s.types[b].n - s.types[a].n; }).map(function (t) {
            return '<div class="flex justify-between text-sm text-slate-600"><span>' + escapeMealText(t) + '</span><span class="font-semibold">' + s.types[t].n + ' × · ' + duration(s.types[t].min) + '</span></div>';
        }).join('');
        if (p.sessions) html += compare('Par rapport à ' + name(i - 1) + ' : ' + signed(s.sessions - p.sessions) + ' activité(s), ' +
            (s.minutes >= p.minutes ? '+' : '−') + duration(Math.abs(s.minutes - p.minutes)));
        return block('💪 Sport', 'text-emerald-600', html);
    }

    function curve(values) {
        if (values.length < 2) return '';
        var lo = Math.min.apply(null, values), span = Math.max.apply(null, values) - lo || 1;
        var points = values.map(function (v, k) { return (4 + k * 292 / (values.length - 1)).toFixed(1) + ',' + (54 - (v - lo) * 48 / span).toFixed(1); }).join(' ');
        return '<svg viewBox="0 0 300 60" class="w-full h-16 text-indigo-500" role="img" aria-label="Courbe du poids sur le mois"><polyline points="' + points +
            '" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }

    function weightBlock(i) {
        var w = body(i, 'weight'), p = body(i - 1, 'weight');
        var html = '';
        if (w) {
            html += '<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">' + tile(num(w.last) + ' kg', 'dernière pesée') +
                tile(w.delta === null ? '—' : signed(w.delta, ' kg'), w.delta === null ? 'évolution' : 'depuis le ' + w.since) +
                tile(num(w.mean) + ' kg', 'moyenne') + tile(w.values.length, 'pesée(s)') + '</div>' + curve(w.values);
            if (w.values.length > 1) html += compare('Entre ' + num(w.min) + ' et ' + num(w.max) + ' kg');
            if (p) html += compare('Moyenne par rapport à ' + name(i - 1) + ' : ' + signed(Math.round((w.mean - p.mean) * 10) / 10, ' kg'));
        } else html += empty('Aucune pesée ce mois-ci.');
        [['bodyFat', 'Masse grasse', ' %'], ['muscleMass', 'Masse musculaire', ' kg']].forEach(function (f) {
            var v = body(i, f[0]);
            if (v) html += '<div class="flex justify-between text-sm text-slate-600"><span>' + f[1] + '</span><span class="font-semibold">' + num(v.last) + f[2] +
                (v.delta === null ? '' : ' (' + signed(v.delta) + ')') + '</span></div>';
        });
        return block('⚖️ Poids', 'text-indigo-600', html);
    }

    function habitsBlock(i) {
        var rows = habits(i);
        if (!rows.length) return block('🌱 Habitudes', 'text-amber-600', empty('Aucune case remplie ce mois-ci.'));
        var total = overall(rows), previous = overall(habits(i - 1));
        var sorted = rows.slice().sort(function (a, b) { return b.rate - a.rate || b.done - a.done; });
        var best = sorted.filter(function (h) { return h.rate >= 80; }).slice(0, 3);
        var weak = sorted.filter(function (h) { return h.rate < 50; }).slice(-3).reverse();
        var html = '<div class="grid grid-cols-2 gap-2">' + tile(total + ' %', 'de réussite') +
            tile(previous === null ? '—' : signed(total - previous, ' pts'), 'vs ' + name(i - 1)) + '</div>';
        var names = function (list) { return list.map(function (h) { return escapeMealText(h.title); }).join(' · '); };
        if (best.length) html += '<div class="text-sm text-slate-700">🏆 <b>Tes points forts :</b> ' + names(best) + '</div>';
        if (weak.length) html += '<div class="text-sm text-slate-700">🎯 <b>À travailler :</b> ' + names(weak) + '</div>';
        var groups = {};
        sorted.forEach(function (h) { (groups[h.category] = groups[h.category] || []).push(h); });
        html += Object.keys(groups).map(function (c) {
            return '<div><div class="text-[11px] font-bold uppercase text-slate-400 mt-2 mb-1">' + escapeMealText(c) + '</div>' + groups[c].map(function (h) {
                return '<div class="py-1"><div class="flex justify-between gap-2 text-sm text-slate-600"><span>' + escapeMealText(h.title) + '</span><span class="font-semibold whitespace-nowrap">' +
                    h.done + '/' + (h.done + h.missed) + ' · ' + h.rate + ' %</span></div><div class="h-1.5 rounded-full bg-slate-100 overflow-hidden"><div class="h-1.5 bg-indigo-500 rounded-full" style="width:' + h.rate + '%"></div></div></div>';
            }).join('') + '</div>';
        }).join('');
        return block('🌱 Habitudes', 'text-amber-600', html);
    }

    // Évolution sur les 6 mois qui se terminent au mois affiché.
    function trendBlock(end) {
        var months = [];
        for (var i = Math.max(FIRST, end - 5); i <= end; i++) months.push(i);
        if (months.length < 2) return '';
        var line = function (label, cells, cls) {
            return '<tr><th class="text-left font-medium text-slate-600 py-1 pr-1 truncate">' + label + '</th>' + cells.map(function (c) {
                return '<td class="p-0.5"><div class="rounded-md py-1 text-center ' + (cls ? cls(c) : 'bg-slate-50 text-slate-700') + '">' + (c === null ? '·' : c) + '</div></td>';
            }).join('') + '</tr>';
        };
        var color = function (r) {
            return r === null ? 'bg-slate-50 text-slate-300' : r >= 80 ? 'bg-emerald-100 text-emerald-800' : r >= 50 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-700';
        };
        var rows = {}, order = [];
        months.forEach(function (m, k) {
            habits(m).forEach(function (h) {
                var id = h.category + '|' + h.title;
                if (!rows[id]) { rows[id] = { title: h.title, rates: months.map(function () { return null; }) }; order.push(id); }
                rows[id].rates[k] = h.rate;
            });
        });
        // « Installée » ou « stagne » : les 3 derniers mois, tous remplis, du même côté du seuil.
        var lasting = function (test) {
            return order.filter(function (id) {
                var last = rows[id].rates.slice(-3);
                return last.length === 3 && last.every(function (r) { return r !== null && test(r); });
            }).map(function (id) { return escapeMealText(rows[id].title); }).join(' · ');
        };
        var solid = lasting(function (r) { return r >= 80; }), stuck = lasting(function (r) { return r < 50; });
        var table = '<table class="w-full table-fixed text-xs"><thead><tr><th class="w-24 sm:w-48"></th>' + months.map(function (m) {
            return '<th class="font-semibold text-slate-400 py-1">' + monthsShortList[m % 12] + '</th>';
        }).join('') + '</tr></thead><tbody>' +
            line('Sport (activités)', months.map(function (m) { return sport(m).sessions; })) +
            line('Poids moyen', months.map(function (m) { var w = body(m, 'weight'); return w ? num(w.mean) : null; })) +
            order.map(function (id) { return line(escapeMealText(rows[id].title), rows[id].rates, color); }).join('') + '</tbody></table>';
        return block('📈 Évolution sur ' + months.length + ' mois', 'text-indigo-600', table +
            compare('Habitudes : réussite en %. Vert à partir de 80, rouge sous 50.') +
            (solid ? '<div class="text-sm text-slate-700">✅ <b>Bien installées depuis 3 mois :</b> ' + solid + '</div>' : '') +
            (stuck ? '<div class="text-sm text-slate-700">🔁 <b>À reformuler (sous 50 % depuis 3 mois) :</b> ' + stuck + '</div>' : ''));
    }

    window.renderBilanMois = function () {
        var root = document.getElementById('bilan-mois-root');
        if (!root || !document.getElementById('bilan-mois').classList.contains('active')) return;
        if (window.__userDataLoaded === false) { root.innerHTML = '<div class="text-center py-10 text-sm text-slate-400">⏳ Chargement de tes données…</div>'; return; }
        if (shown === null) shown = defaultMonth();
        var now = index(new Date());
        var arrow = function (step, label, sign, off) {
            return '<button type="button" onclick="moveBilanMois(' + step + ')" aria-label="' + label + '" class="w-9 h-9 rounded-full bg-indigo-50 text-indigo-600 font-bold disabled:opacity-30"' + (off ? ' disabled' : '') + '>' + sign + '</button>';
        };
        root.innerHTML = '<div class="flex items-center justify-between gap-2"><h2 class="text-xl sm:text-2xl font-bold text-slate-800">🗓️ Bilan du mois</h2></div>' +
            '<div class="flex items-center justify-center gap-4">' + arrow(-1, 'Mois précédent', '‹', shown <= FIRST) +
            '<div class="text-base font-bold text-slate-700 capitalize w-44 text-center">' + name(shown) + '</div>' + arrow(1, 'Mois suivant', '›', shown >= now) + '</div>' +
            (shown === now ? '<p class="text-center text-xs text-slate-400">Mois en cours, chiffres arrêtés à aujourd\'hui.</p>' : '') +
            '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">' + sportBlock(shown) + weightBlock(shown) + habitsBlock(shown) + '</div>' + trendBlock(shown);
    };
    window.moveBilanMois = function (step) {
        shown = Math.min(index(new Date()), Math.max(FIRST, shown + step));
        window.renderBilanMois();
    };
    window.openBilanMois = function (month) {
        closeUserMenus();
        shown = month === undefined ? defaultMonth() : month;
        switchTab('bilan-mois');
        window.scrollTo({ top: 0 });
    };
    // Résumé au-dessus des cases à cocher : les mois terminés, et le mois en cours sur ses 3 derniers jours.
    window.renderResumeMois = function (month) {
        var box = document.getElementById('habit-month-summary');
        if (!box) return;
        var now = new Date(), current = index(now);
        var ending = now.getDate() > new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - 3;
        var visible = window.__userDataLoaded !== false && month >= FIRST && (month < current || (month === current && ending));
        var s = visible && sport(month), w = visible && body(month, 'weight'), rows = visible ? habits(month) : [];
        visible = visible && (rows.length > 0 || !!w || s.sessions > 0 || s.activeDays > 0);
        box.classList.toggle('hidden', !visible);
        if (!visible) { box.innerHTML = ''; return; }
        var previous = overall(habits(month - 1)), total = overall(rows);
        var cell = function (label, color, value, detail) {
            return '<div class="rounded-2xl bg-slate-50 py-3 px-1 text-center"><div class="text-[11px] font-bold uppercase ' + color + '">' + label +
                '</div><div class="text-xl font-extrabold text-slate-800">' + value + '</div><div class="text-[11px] text-slate-400">' + detail + '</div></div>';
        };
        var sorted = rows.slice().sort(function (a, b) { return b.rate - a.rate || b.done - a.done; });
        var names = function (list) { return list.map(function (h) { return escapeMealText(h.title); }).join(' · '); };
        var best = sorted.filter(function (h) { return h.rate >= 80; }).slice(0, 3);
        var weak = sorted.filter(function (h) { return h.rate < 50; }).slice(-3).reverse();
        box.innerHTML = block('🗓️ Résumé de ' + name(month), 'text-indigo-600',
            '<div class="grid grid-cols-3 gap-2">' +
            cell('Sport', 'text-emerald-600', s.sessions, 'activité(s) · ' + duration(s.minutes)) +
            cell('Poids', 'text-indigo-600', w ? num(w.last) + ' kg' : '—', w && w.delta !== null ? signed(w.delta, ' kg') : (w ? 'dernière pesée' : 'aucune pesée')) +
            cell('Habitudes', 'text-amber-600', total === null ? '—' : total + ' %', total !== null && previous !== null ? signed(total - previous, ' pts') : 'de réussite') +
            '</div>' +
            (best.length ? '<div class="text-sm text-slate-700">🏆 <b>Points forts :</b> ' + names(best) + '</div>' : '') +
            (weak.length ? '<div class="text-sm text-slate-700">🎯 <b>À travailler :</b> ' + names(weak) + '</div>' : '') +
            '<button type="button" onclick="openBilanMois(' + month + ')" class="text-xs font-semibold text-indigo-600">Voir le détail →</button>');
    };
    // Rappel sur le tableau de bord : 3 derniers jours du mois et 5 premiers du suivant.
    window.bilanMoisBanner = function () {
        var now = new Date(), last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
        var month = now.getDate() > last - 3 ? index(now) : (now.getDate() <= 5 ? index(now) - 1 : null);
        if (month === null || month < FIRST) return '';
        return '<button type="button" onclick="openBilanMois(' + month + ')" class="col-span-full w-full text-left rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 font-semibold text-sm p-4">🗓️ Ton bilan de ' + name(month) + ' est prêt →</button>';
    };
})();
