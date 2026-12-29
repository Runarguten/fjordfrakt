const $ = (id) => document.getElementById(id);
const dialog = document.querySelector('dialog');
const names = ['', 'Bil', 'Varebil', 'Buss', 'Vogntog'];
const key = 'fjordfrakt.ferry.v1';
const spaces = (n) => (n === 1 ? '1 plass' : n + ' plassar');
function vehicle(size, side = false, parked = false) {
  const color = parked ? '#acbfca' : ['', '#ff6840', '#47d9b3', '#ffc440', '#6bafff'][size];
  const h = 60 * size;
  const windows = Array.from(
    { length: size * 2 },
    (_, i) => '<path d="M7 ' + (27 + i * 22) + 'h5v17H7zm25 0h5v17h-5z"/>',
  ).join('');
  const body =
    '<rect x="3" y="1" width="38" height="' +
    (h - 2) +
    '" rx="9" fill="' +
    color +
    '" stroke="#142f3c" stroke-width="2"/><path fill="#fffdcf" d="M8 5h7v4H8zm21 0h7v4h-7z"/><path fill="#17384b" d="M9 14Q22 10 35 14L37 24H7Z"/><path fill="#acf4f9" opacity=".6" d="M12 15h9l-6 7H9z"/><g fill="#14374a">' +
    (size === 1
      ? '<path d="M9 41H35L34 49H10ZM7 27h3v12H7zm27 0h3v12h-3z"/>'
      : size === 3
        ? windows
        : '<rect x="6" y="29" width="32" height="' +
          (h - 34) +
          '" rx="4" fill="#ffffff54" stroke="#133b4b44"/><path stroke="#14374a40" stroke-width="2" d="M14 36V' +
          (h - 14) +
          'M22 36V' +
          (h - 14) +
          'M30 36V' +
          (h - 14) +
          '"/>') +
    '</g><path fill="#b93730" d="M8 ' +
    (h - 8) +
    'h8v4H8zm20 0h8v4h-8z"/>';
  return (
    '<svg aria-hidden="true" viewBox="0 0 ' +
    (side ? h + ' 44' : '44 ' + h) +
    '"><g transform="' +
    (side ? 'translate(' + h + ' 0) rotate(90)' : '') +
    '">' +
    body +
    '</g></svg>'
  );
}
let state = { index: 0, moves: [], done: [], fixes: 0 };
try {
  const old = JSON.parse(localStorage.getItem(key));
  if (
    old &&
    Number.isInteger(old.index) &&
    voyages[old.index] &&
    Array.isArray(old.moves) &&
    replay(voyages[old.index], old.moves) &&
    Array.isArray(old.done) &&
    old.done.every((i) => Number.isInteger(i) && voyages[i])
  )
    state = old;
} catch {}
const level = () => voyages[state.index];
let busy = false,
  offline = false;
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch {
    offline = true;
  }
}
function modal(tag, title, body, items, map = false) {
  $('tag').textContent = tag;
  $('title').textContent = title;
  dialog.querySelector('p').textContent = body;
  const area = $('choices');
  area.className = map ? 'map' : '';
  area.replaceChildren();
  for (const [label, action] of items) {
    const b = document.createElement('button');
    b.textContent = label;
    b.disabled = !action;
    b.onclick = () => {
      dialog.close();
      action();
    };
    area.append(b);
  }
  dialog.showModal();
}
function openMap() {
  const options = voyages.map((v, i) => [
    i + 1 + (state.done.includes(i) ? ' ✓' : ''),
    i === 0 || state.done.includes(i - 1) ? () => choose(i) : null,
  ]);
  modal(
    'NORDFJORD',
    'Vel tur',
    'Fullfør ein tur for å opne den neste.',
    [
      ...options,
      [
        'Tilbake',
        () => {
          if (state.moves.length === level().queue.length) finish();
        },
      ],
    ],
    true,
  );
}
function choose(i) {
  const run = () => {
    state.index = i;
    state.moves = [];
    state.fixes = 0;
    save();
    render();
    intro();
  };
  if (state.moves.length && state.moves.length < level().queue.length && i !== state.index)
    modal('BYT TUR', 'Forlate køen?', 'Denne lastinga blir nullstilt. Fullførte turar er trygge.', [
      ['Hald fram', () => {}],
      ['Byt tur', run],
    ]);
  else if (i !== state.index || state.moves.length === level().queue.length) run();
}
function intro() {
  const { route, queue } = level();
  if (state.moves.length === queue.length) return finish();
  modal(
    'TUR ' + (state.index + 1) + ' AV ' + voyages.length,
    route.join(' → '),
    state.moves.length
      ? 'Du har parkert ' + state.moves.length + ' av ' + queue.length + '. Køen ventar.'
      : !state.index
        ? 'Få alle tre køyretøya om bord. Bussen står først og treng tre plassar. Trykk på det gule feltet med fire ledige plassar.'
        : 'Få alle ' +
          queue.length +
          ' køyretøya om bord i kørekkjefølgje. Dei grå bilane er allereie parkerte.',
    [
      [state.moves.length ? 'Hald fram' : 'Start tur ' + (state.index + 1), () => {}],
      ['Vel tur', openMap],
    ],
  );
}
function render(arrival = false) {
  const v = level(),
    k = state.moves.length,
    size = v.queue[k];
  const free = replay(v, state.moves),
    height = Math.max(...v.lanes);
  $('route').textContent = 'Tur ' + (state.index + 1) + '  ·  ' + v.route.join(' → ');
  $('ferry').style.setProperty('--width', v.lanes.length * 88 + 42 + 'px');
  $('lanes').style.setProperty('--n', height);
  $('lanes').replaceChildren();
  v.lanes.forEach((capacity, i) => {
    const b = document.createElement('button');
    const ok = free[i] >= size;
    b.className = 'lane' + (ok ? '' : ' closed');
    b.setAttribute('aria-label', 'Felt ' + (i + 1) + ', ' + spaces(free[i]) + ' ledig');
    const track = document.createElement('div');
    track.className = 'track';
    track.innerHTML = '<span>·</span>'.repeat(height);
    let offset = 0;
    function park(n, fixed, last) {
      track.insertAdjacentHTML('beforeend', vehicle(n, false, fixed));
      const svg = track.lastChild;
      svg.style.top = (offset / height) * 100 + '%';
      svg.style.height = (n / height) * 100 + '%';
      if (last && arrival) svg.classList.add('arrive');
      offset += n;
    }
    if (height - capacity) park(height - capacity, true, false);
    state.moves.forEach((lane, j) => {
      if (lane === i) park(v.queue[j], false, j === k - 1);
    });
    b.append(track);
    const label = document.createElement('b');
    label.textContent = free[i]
      ? (ok ? '↑ ' : '') + free[i] + ' ledig' + (free[i] === 1 ? '' : 'e')
      : 'Fullt';
    b.append(label);
    b.onclick = () => load(i);
    $('lanes').append(b);
  });
  $('line').replaceChildren();
  v.queue.slice(k).forEach((n, j) => {
    const card = document.createElement('div');
    card.className = 'ticket';
    card.innerHTML =
      '<small>' +
      (j ? 'NR. ' + (j + 1) : 'FØRST') +
      '</small>' +
      vehicle(n, j === 0 || v.queue.length - k < 6) +
      '<div>' +
      n +
      '</div>';
    if (j === 0) card.lastChild.textContent = names[n] + ' · ' + spaces(n);
    $('line').append(card);
  });
  $('guide').textContent = !size
    ? 'Alle er om bord!'
    : !free.some((f) => f >= size)
      ? 'Ikkje nok plass. Angre eller be om hint.'
      : k === 0 && state.index === 0
        ? 'Trykk på «4 ledige» for å parkere bussen.'
        : 'Vel felt for ' +
          ['', 'bilen', 'varebilen', 'bussen', 'vogntoget'][size] +
          ' · ' +
          spaces(size);
  $('undo').disabled = !k;
  $('foot').textContent =
    (offline ? 'Lagring utilgjengeleg' : 'Fjordfrakt 0.1.1 · Alfa') +
    '　·　' +
    state.done.length +
    ' av ' +
    voyages.length +
    ' turar';
}
function load(i) {
  if (busy) return;
  const v = level(),
    size = v.queue[state.moves.length],
    free = replay(v, state.moves);
  if (!size) return;
  if (free[i] < size) {
    $('guide').textContent = 'Treng ' + spaces(size) + '. Her er det berre ' + free[i] + ' ledige.';
    return;
  }
  state.moves.push(i);
  save();
  render(true);
  busy = true;
  const ready = state.moves.length === v.queue.length;
  setTimeout(() => {
    if (ready) {
      $('ferry').classList.add('sail');
      setTimeout(finish, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 840);
    } else busy = false;
  }, 320);
}
function finish() {
  busy = false;
  $('ferry').classList.remove('sail');
  const i = state.index;
  if (!state.done.includes(i)) state.done.push(i);
  save();
  const next = i + 1 < voyages.length;
  modal(
    'I HAMN · ' + level().route[1].toUpperCase(),
    next ? 'Alle kom med!' : 'Fjorden rundt!',
    level().queue.length +
      ' køyretøy om bord. ' +
      (state.fixes
        ? 'Du angra ' + state.fixes + ' gong' + (state.fixes > 1 ? 'er.' : '.')
        : 'Perfekt på første forsøk!'),
    [
      ...(next ? [['Neste tur →', () => choose(i + 1)]] : []),
      ['Spel om att', () => choose(i)],
      ['Vel tur', openMap],
    ],
  );
}
dialog.addEventListener('cancel', (e) => {
  if (state.moves.length === level().queue.length) {
    e.preventDefault();
    dialog.close();
    finish();
  }
});
$('map').onclick = () => {
  if (!busy) openMap();
};
$('help').onclick = () => {
  if (!busy)
    modal(
      'SPELEREGLAR',
      'Slik lastar du',
      'Les køen frå venstre. Talet under kvar bil er lengda. Trykk på eit felt med nok ledig plass. Du kan ikkje byte rekkjefølgje. Spar lange felt til bussar og vogntog. Angre så ofte du vil.',
      [['Tilbake til ferja', () => {}]],
    );
};
$('undo').onclick = () => {
  if (!busy && state.moves.length) {
    state.moves.pop();
    state.fixes++;
    save();
    render();
  }
};
$('hint').onclick = () => {
  if (busy) return;
  const tip = hint(level(), state.moves);
  if (tip.undo) {
    $('guide').textContent = 'Angre ' + tip.undo + ' trekk for å få plass til alle.';
    return;
  }
  render();
  $('lanes').children[tip.lane].classList.add('tip');
  $('guide').textContent = 'Vel felt ' + (tip.lane + 1) + ' frå venstre.';
};
render();
intro();
