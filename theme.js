// Farbthemen – wird im <head> geladen, damit die App sofort in der richtigen Farbe erscheint.
self.THEMES = {
  glut: { name: { de: 'Nacht & Glut', en: 'Night & Ember', es: 'Noche y brasa' }, scheme: 'dark',
    bg: '#0b1219', card: 'rgba(17,27,37,.78)', line: 'rgba(237,230,218,.10)', ink: '#EDE6DA', mut: '#9fb0bd',
    em: '#e89a52', ice: '#8fc3d6', sand: '#c9b79c', bad: '#e2705f', ok: '#9ccf8f',
    in: '#0c141b', pan: '#121c26', on: '#10161c', onem: '#1a1008',
    g1: '#0b1219', g2: '#0e1820', g3: '#16130f', glow1: '#5a2c13', glow2: '#1d3346' },
  ozean: { name: { de: 'Ozean', en: 'Ocean', es: 'Océano' }, scheme: 'dark',
    bg: '#061a20', card: 'rgba(10,38,46,.8)', line: 'rgba(220,240,240,.11)', ink: '#E6F2F0', mut: '#8fb3b5',
    em: '#3fd0c0', ice: '#7cb8ff', sand: '#b9d3c9', bad: '#ff7a6b', ok: '#9be09a',
    in: '#05151a', pan: '#0b242b', on: '#05191e', onem: '#03201c',
    g1: '#061a22', g2: '#082a33', g3: '#04161b', glow1: '#0b4b52', glow2: '#123a5a' },
  wald: { name: { de: 'Wald', en: 'Forest', es: 'Bosque' }, scheme: 'dark',
    bg: '#0d1510', card: 'rgba(22,34,26,.8)', line: 'rgba(230,238,220,.10)', ink: '#E9EEDF', mut: '#a3b09a',
    em: '#d4ad4f', ice: '#8fc49a', sand: '#c8b994', bad: '#e0745f', ok: '#a6d68a',
    in: '#0a120d', pan: '#142019', on: '#0d1510', onem: '#1a1405',
    g1: '#0c1510', g2: '#111d15', g3: '#15130c', glow1: '#3e3415', glow2: '#1d3324' },
  mitternacht: { name: { de: 'Mitternacht & Gold', en: 'Midnight & Gold', es: 'Medianoche y oro' }, scheme: 'dark',
    bg: '#0a0a0c', card: 'rgba(26,26,30,.86)', line: 'rgba(240,240,245,.10)', ink: '#F2F0EA', mut: '#9a9aa3',
    em: '#f2c14e', ice: '#a3a8ff', sand: '#cfc6b0', bad: '#ff6b6b', ok: '#8fdc97',
    in: '#0c0c0f', pan: '#17171b', on: '#0a0a0c', onem: '#1c1404',
    g1: '#0a0a0c', g2: '#101014', g3: '#121008', glow1: '#3a2c08', glow2: '#1d1f3a' },
  sand: { name: { de: 'Sand (hell)', en: 'Sand (light)', es: 'Arena (claro)' }, scheme: 'light',
    bg: '#f4eee4', card: 'rgba(255,255,255,.86)', line: 'rgba(40,30,20,.13)', ink: '#2a241d', mut: '#75695b',
    em: '#c25b22', ice: '#2a7590', sand: '#8a7550', bad: '#c2412f', ok: '#3f8a4a',
    in: '#ffffff', pan: '#fbf7f0', on: '#fbf7f0', onem: '#ffffff',
    g1: '#f6f1e8', g2: '#f1e9dc', g3: '#ecdcc6', glow1: '#f0c9a3', glow2: '#dbe7ec' },
  hell: { name: { de: 'Klar (hell)', en: 'Clear (light)', es: 'Claro' }, scheme: 'light',
    bg: '#f6f7f9', card: 'rgba(255,255,255,.92)', line: 'rgba(20,30,45,.12)', ink: '#18202b', mut: '#5f6b7a',
    em: '#2563eb', ice: '#0e8a7d', sand: '#7a6a55', bad: '#d23b2f', ok: '#2e8b46',
    in: '#ffffff', pan: '#ffffff', on: '#ffffff', onem: '#ffffff',
    g1: '#f8f9fb', g2: '#f2f4f7', g3: '#eceff3', glow1: '#dbe6ff', glow2: '#e3f3ef' }
};
self.applyTheme = function (key) {
  const t = self.THEMES[key] || self.THEMES.glut, r = document.documentElement;
  for (const [k, v] of Object.entries(t)) if (k !== 'name' && k !== 'scheme') r.style.setProperty('--' + k, v);
  r.style.colorScheme = t.scheme;
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t.bg;
  self.THEME = self.THEMES[key] ? key : 'glut';
  try { localStorage.setItem('theme', self.THEME) } catch (e) {}
};
(() => { let k = 'glut'; try { k = localStorage.getItem('theme') || 'glut' } catch (e) {} self.applyTheme(k) })();
