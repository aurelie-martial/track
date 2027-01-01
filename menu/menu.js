// Nouveau menu, à l'essai : activé depuis le menu de la photo de profil, sur cet appareil seulement.
// Sans activation, rien ne change.
(function () {
    var KEY = 'lilytracker-nouveau-menu';
    function on() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
    var ITEMS = [
        { id: 'today', icon: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>', label: "Aujourd'hui", tabs: ['dashboard'] },
        { id: 'follow', icon: '<path fill-rule="evenodd" d="M12 2a10 10 0 100 20 10 10 0 000-20zm5 7.7l-6.2 6.4-3.8-3.7 1.8-1.8 2 2 4.4-4.6z"/>', label: 'Suivi', tabs: ['habit-tracker', 'bilan-mois', 'bilan'] },
        { id: 'health', icon: '<path d="M12 21C5.5 16.6 2.5 13 2.5 8.9 2.5 6 4.7 4 7.4 4c1.9 0 3.5 1 4.6 2.6C13.1 5 14.700 4 16.6 4c2.700 0 4.9 2 4.9 4.9 0 4.100-3 7.700-9.5 12.100z"/>', label: 'Santé', tabs: ['sport-nutrition'] },
        { id: 'plan', icon: '<path d="M7 2h2v2h6V2h2v2h2a2 2 0 012 2v2H3V6a2 2 0 012-2h2zM3 10h18v10a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>', label: 'Planning', tabs: ['agenda', 'todo'] },
        { id: 'budget', icon: '<path fill-rule="evenodd" d="M4 4h14a2 2 0 012 2v1H5a1 1 0 000 2h15a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2zm13 9a1.700 1.700 0 100 3.400 1.700 1.700 0 000-3.400z"/>', label: 'Budget', tabs: ['budget'] }
    ];
    var lastPlan = 'agenda';

    function toggle() {
        try { localStorage.setItem(KEY, on() ? '0' : '1'); } catch (e) { return alert('Impossible d’enregistrer ce choix sur cet appareil.'); }
        location.reload();
    }
    function addToggles() {
        ['mobile-user-menu'].forEach(function (id) {
            var menu = document.getElementById(id);
            if (!menu) return;
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 font-medium flex items-center gap-2';
            b.textContent = on() ? '↩️ Revenir à l’ancien menu' : '🧪 Essayer le nouveau menu';
            b.onclick = toggle;
            menu.insertBefore(b, menu.lastElementChild);
        });
    }

    function go(item) {
        if (item.id === 'today') openDashboard();
        else switchTab(item.id === 'plan' ? lastPlan : item.tabs[0]);
        window.scrollTo({ top: 0 });
    }
    function button(text, tabs, click, cls) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = cls;
        b.innerHTML = text;
        b.dataset.tabs = tabs.join(' ');
        b.onclick = click;
        return b;
    }
    function selector(tabs, entries) {
        var bar = document.createElement('div');
        bar.className = 'menu-sub';
        bar.dataset.group = tabs.join(' ');
        entries.forEach(function (e) {
            bar.appendChild(button(e[0], [e[1]], function () { switchTab(e[1]); window.scrollTo({ top: 0 }); }, ''));
        });
        return bar;
    }
    function highlight(tab) {
        if (tab === 'agenda' || tab === 'todo') lastPlan = tab;
        document.querySelectorAll('[data-tabs]').forEach(function (b) {
            var active = b.dataset.tabs.split(' ').indexOf(tab) >= 0;
            b.classList.toggle('is-active', active);
            if (active) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
        });
        document.querySelectorAll('[data-group]').forEach(function (bar) {
            bar.hidden = bar.dataset.group.split(' ').indexOf(tab) < 0;
        });
    }

    function build() {
        // Téléphone uniquement : sur ordinateur, le menu habituel ne change pas.
        if (!window.matchMedia('(max-width: 767px)').matches) return;
        addToggles();
        if (!on()) return;
        var old = document.getElementById('btn-habit-tracker').closest('nav');
        var first = document.querySelector('.tab-content');
        document.body.classList.add('nouveau-menu');
        // Permet à la barre de descendre jusqu'au bord de l'écran de l'iPhone.
        var view = document.querySelector('meta[name="viewport"]');
        if (view) view.content += ', viewport-fit=cover';

        var nav = document.createElement('nav');
        nav.id = 'menu-principal';
        nav.setAttribute('aria-label', 'Menu principal');
        ITEMS.forEach(function (item) {
            var html = '<svg class="menu-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' + item.icon + '</svg><span>' + item.label + '</span>';
            nav.appendChild(button(html, item.tabs, function () { go(item); }, ''));
        });
        old.style.display = 'none';
        old.parentNode.classList.add('menu-ancienne-zone'); // pour resserrer l'en-tête
        document.body.appendChild(nav);

        first.parentNode.insertBefore(selector(['habit-tracker', 'bilan-mois', 'bilan'],
            [['Habitudes', 'habit-tracker'], ['Bilan du mois', 'bilan-mois'], ['Bilan 2026', 'bilan']]), first);
        first.parentNode.insertBefore(selector(['agenda', 'todo'], [['Agenda', 'agenda'], ['Todo', 'todo']]), first);

        // Les entrées rangées dans la barre sortent du menu de la photo.
        document.querySelectorAll('#mobile-user-menu button, #desktop-user-menu button').forEach(function (b) {
            if (/openDashboard|openBilan/.test(b.getAttribute('onclick') || '')) b.style.display = 'none';
        });

        var original = window.switchTab;
        window.switchTab = function (tab) {
            original.apply(this, arguments);
            highlight(tab);
        };
        var active = document.querySelector('.tab-content.active');
        highlight(active ? active.id : 'dashboard');
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
    else build();
})();
