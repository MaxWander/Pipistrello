'use strict';

// Keyboard and pointer navigation share the same buttons.
const menu = document.querySelector('.menu');
const nav = document.getElementById('navigation');
const narrow = matchMedia('(max-width: 790px)');
function setMenu(open) {
  menu.hidden = !narrow.matches;
  nav.hidden = narrow.matches && !open;
  menu.setAttribute('aria-expanded', String(open && narrow.matches));
}
setMenu(false);
menu.addEventListener('click', () => {
  setMenu(nav.hidden);
  if (!nav.hidden) nav.querySelector('a').focus();
});
nav.addEventListener('click', () => setMenu(false));
narrow.addEventListener('change', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && narrow.matches && !nav.hidden) {
    setMenu(false);
    menu.focus();
  }
});
for (const type of ['click', 'focusin']) {
  document.addEventListener(type, event => {
    if (!event.target.closest('header')) setMenu(false);
  });
}

function choices(id, select) {
  const group = document.getElementById(id);
  const items = [...group.querySelectorAll('button')];
  function activate(button) {
    for (const item of items) item.setAttribute('aria-pressed', String(item === button));
    select(button);
  }
  for (const item of items) item.addEventListener('click', () => activate(item));
  activate(group.querySelector('[aria-pressed="true"]'));
  group.hidden = false;
}

choices('views', button => {
  for (const panel of document.querySelectorAll('.cad figure')) {
    panel.hidden = panel.id !== button.getAttribute('aria-controls');
  }
});

// Recorded Testhalle rows in simulation/examples/Vergleich.csv. The additional
// fields explain the public firmware mapping. This view does not run a model.
const frames = {
  0: [[303, 361, 163, 370, 276], 3, '03 A3 00', 'Centre', '0.5925',
      'At the starting position S3 reads 163 cm. Disable it in the hall and S5 becomes the nearest channel at 276 cm.'],
  2: [[345, 133, 336, null, null], 2, '02 85 00', '30° left', '0.6675',
      'Neither right-hand channel returns a valid echo. S2 reads 133 cm, or 85 in hexadecimal.'],
  4: [[329, 85, 86, 348, 244], 2, '02 55 00', '30° left', '0.7875',
      'S2 is 1 cm closer than S3. Giving more weight to the centre, as the lab can do, would select S3 instead.'],
  6: [[320, 337, 86, 85, 339], 4, '04 55 00', '30° right', '0.7875',
      'The nearest echo is still 85 cm away. The first byte changes from 02 to 04, selecting the file for 30° right at the same volume.'],
  8: [[null, 328, 145, 133, 346], 4, '04 85 00', '30° right', '0.6675',
      'S4 still selects the file for 30° right. At 133 cm the volume setting drops from 0.7875 to 0.6675.']
};
choices('times', button => {
  const [values, id, bytes, sound, setting, note] = frames[button.dataset.second];
  document.querySelectorAll('.values li').forEach((item, index) => {
    item.classList.toggle('closest', index + 1 === id);
    item.querySelector('strong').textContent = values[index] ?? '—';
    item.querySelector('small').textContent = values[index] === null ? 'N/A' : 'cm';
    item.setAttribute('aria-label', 'S' + (index + 1) + ', ' +
      (values[index] === null ? 'no valid echo' : values[index] + ' centimetres') +
      (index + 1 === id ? ', selected' : ''));
  });
  document.querySelector('.packet strong').textContent = bytes;
  document.querySelector('.cue strong').textContent = sound;
  document.querySelector('.cue small').textContent = 'Volume setting ' + setting;
  document.getElementById('frame-note').textContent = note;
});

// Move the same video between inline and modal playback.
const dialog = document.getElementById('player');
const film = document.getElementById('film');
const home = film.parentElement;
const video = film.querySelector('video');
const watch = document.getElementById('watch');
watch.addEventListener('click', event => {
  if (!dialog.showModal) return;
  event.preventDefault();
  document.getElementById('movie').append(film);
  dialog.showModal();
  video.currentTime = 0;
  video.play().catch(() => video.focus());
});
dialog.querySelector('button').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => {
  video.pause();
  home.prepend(film);
  watch.focus({preventScroll: true});
});
