const THEMES = [
  { id: 'juguete', name: 'Juguete', color: '#686de0' },
  { id: 'neon',    name: 'Neón',    color: '#0c0a1f' },
  { id: 'pixel',   name: 'Pixel',   color: '#29366f' },
  { id: 'tecno',   name: 'Tecno',   color: '#07090d' }
];

const themeBtn = document.querySelector('#theme-btn');
const themeName = document.querySelector('#theme-name');
const themeMeta = document.querySelector('meta[name="theme-color"]');

function setTheme(id) {
  const theme = THEMES.find((t) => t.id === id) || THEMES[0];
  const next = THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length];

  document.documentElement.dataset.theme = theme.id;
  themeName.textContent = theme.name;
  themeMeta.content = theme.color;
  themeBtn.setAttribute('aria-label', 'Cambiar diseño. Ahora: ' + theme.name + '. Siguiente: ' + next.name);
  themeBtn.title = 'Siguiente: ' + next.name;

  try {
    localStorage.setItem('foco-theme', theme.id);
  } catch (e) {}
}

themeBtn.addEventListener('click', () => {
  const now = THEMES.findIndex((t) => t.id === document.documentElement.dataset.theme);
  setTheme(THEMES[(now + 1) % THEMES.length].id);
});

setTheme(document.documentElement.dataset.theme);
