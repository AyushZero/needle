(() => {
  const modes = ['auto', 'light', 'dark', 'gta-light', 'gta-dark'];
  const labels = { auto: 'Auto', light: 'Light', dark: 'Dark', 'gta-light': 'GTAVI Light', 'gta-dark': 'GTAVI Dark' };
  const system = matchMedia('(prefers-color-scheme: dark)');
  let preference = 'auto';
  try { const saved = localStorage.getItem('needle-theme'); if (modes.includes(saved)) preference = saved; } catch {}
  function apply() {
    document.documentElement.dataset.theme = preference === 'auto' ? (system.matches ? 'dark' : 'light') : preference;
    document.documentElement.dataset.themePreference = preference;
    const label = document.getElementById('appearance-label');
    if (label) label.textContent = labels[preference];
    document.querySelectorAll('[data-theme-choice]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeChoice === preference)));
  }
  apply();
  system.addEventListener('change', () => { if (preference === 'auto') apply(); });
  addEventListener('storage', event => {
    if (event.key === 'needle-theme') { preference = modes.includes(event.newValue) ? event.newValue : 'auto'; apply(); }
  });
  document.addEventListener('DOMContentLoaded', () => {
    const trigger = document.getElementById('appearance-toggle'), panel = document.getElementById('appearance-panel');
    const group = document.getElementById('gta-group'), gta = document.getElementById('gta-toggle'), variants = document.getElementById('gta-variants');
    let pinned = false;
    function expandGta(open) { variants.hidden = !open; gta.setAttribute('aria-expanded', String(open)); }
    function close() { panel.hidden = true; trigger.setAttribute('aria-expanded', 'false'); pinned = false; expandGta(false); }
    trigger.addEventListener('click', () => {
      const open = panel.hidden; panel.hidden = !open; trigger.setAttribute('aria-expanded', String(open));
      if (open && preference.startsWith('gta-')) expandGta(true);
    });
    gta.addEventListener('click', () => { pinned = !pinned; expandGta(pinned); });
    group.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') expandGta(true); });
    group.addEventListener('pointerleave', () => { if (!pinned && !group.contains(document.activeElement)) expandGta(false); });
    document.querySelectorAll('[data-theme-choice]').forEach(button => button.addEventListener('click', () => {
      preference = button.dataset.themeChoice;
      try { localStorage.setItem('needle-theme', preference); } catch {}
      apply(); close(); trigger.focus();
    }));
    document.addEventListener('click', event => { if (!document.getElementById('appearance').contains(event.target)) close(); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) { close(); trigger.focus(); } });
    apply();
  });
})();
