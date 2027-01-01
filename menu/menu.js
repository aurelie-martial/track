// Nouveau menu, à l'essai : activé depuis le menu de la photo de profil, sur cet appareil seulement.
// Sans activation, rien ne change.
(function () {
    var KEY = 'lilytracker-nouveau-menu';
    function on() { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } }
    var ITEMS = [
        { id: 'today', icon: '🏠', label: "Aujourd'hui", tabs: ['dashboard'] },
        { id: 'follow', icon: '🌱', label: 'Suivi', tabs: ['habit-tracker', 'bilan-mois', 'bilan'] },
        { id: 'health', icon: '💪', label: 'Santé', tabs: ['sport-nutrition'] },
        { id: 'plan', icon: '🗓️', label: 'Planning', tabs: ['agenda', 'todo'] },
        { id: 'budget', icon: '💰', label: 'Budget', tabs: ['budget'] }
    ];
    var lastPlan = 'agenda';

    function toggle() {
        try { localStorage.setItem(KEY, on() ? '0' : '1'); } catch (e) { return alert('Impossible d’enregistrer ce choix sur cet appareil.'); }
        location.reload();
    }
    function addToggles() {
        ['mobile-user-menu', 'desktop-user-menu'].forEach(function (id) {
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
        addToggles();
        if (!on()) return;
        var old = document.getElementById('btn-habit-tracker').closest('nav');
        var first = document.querySelector('.tab-content');
        document.body.classList.add('nouveau-menu');

        var nav = document.createElement('nav');
        nav.id = 'menu-principal';
        nav.setAttribute('aria-label', 'Menu principal');
        var top = nav.cloneNode();
        top.id = 'menu-principal-large';
        ITEMS.forEach(function (item) {
            var html = '<span class="menu-icon">' + item.icon + '</span><span>' + item.label + '</span>';
            nav.appendChild(button(html, item.tabs, function () { go(item); }, ''));
            top.appendChild(button(html, item.tabs, function () { go(item); }, ''));
        });
        old.style.display = 'none';
        old.parentNode.insertBefore(top, old);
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
