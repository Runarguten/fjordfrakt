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
const letters = 'ABCD';
const chapters = [
  'Reserverte felt',
  'Korte felt',
  'Veksellasting',
  'Meisterprøva',
  'Vektbalanse',
  'Farleg gods',
  'To stopp',
  'Blålys',
  'Kapteinsprøva',
];
function rules(v) {
  return [
    v.weights
      ? 'A+B og C+D skal vege like mykje ved avgang. Under lasting er grensa 5 t skilnad.'
      : '',
    v.danger ? 'Køyretøy merkte ! kan ikkje stå side om side i nabofelt, heller ikkje delvis.' : '',
    v.stops ? 'Utgang framme. I kvart felt skal S1 til Husevågøy stå framfor S2 til Oldeide.' : '',
    v.medical != null ? 'Hald eit heilt felt tomt til ambulansen + kjem. Han skal stå fremst.' : '',
    v.fixed ? 'Bokstaven på ein billett viser kva felt bilen må bruke. Spar plass til han.' : '',
    v.limits ? 'Maks 2 betyr at berre bil og varebil får køyre inn der.' : '',
    v.swap ? 'Byt felt etter kvar bil. Feltet du nett brukte, er stengt i eitt trekk.' : '',
  ]
    .filter(Boolean)
    .join(' ');
}
state.gold = Array.isArray(state.gold) ? state.gold : [];
state.usedHint = !!state.usedHint;
const level = () => voyages[state.index];
let busy = false,
  offline = false;
// Timed attempts are deliberately isolated from the saved campaign.
let trial = null;
let guiding = false;
let rewind = 0;
let lastPark = -Infinity;
function timedMenu() {
  const i = state.index,
    seconds = level().special ? 60 : 30;
  const best = state.times?.[i];
  modal(
    'TIDSPRØVE · TUR ' + (i + 1),
    'Rekk du ferja?',
    'Du får ' +
      seconds +
      ' sekund frå start. Klokka går også i bakgrunnen. Du kan ta bilar tilbake i køen. Hint er slått av. Vanleg tur blir lagra separat. ' +
      (best ? 'Beste tid ' + (best / 1000).toFixed(1) + ' s. ' : '') +
      rules(level()),
    [
      ['Start · ' + seconds + ' s', () => startTimed(seconds)],
      ['Tilbake', $('landing').hidden ? intro : home],
    ],
  );
}
function startTimed(seconds) {
  showDeck();
  guiding = false;
  const start = Date.now();
  trial = { campaign: state, start, end: start + seconds * 1000 };
  state = { ...state, moves: [], fixes: 0, usedHint: false };
  render();
  tick();
}
function tick() {
  if (!trial || trial.elapsed != null) return false;
  const left = Math.ceil((trial.end - Date.now()) / 1000);
  $('clock').textContent = 'Avgang om ' + Math.max(0, left) + ' s';
  $('clock').classList.toggle('urgent', left <= 10);
  if (left > 0) return false;
  if (!busy) endTimed(false);
  return true;
}
function endTimed(win) {
  if (dialog.open) dialog.close();
  const { campaign, elapsed } = trial;
  trial = null;
  state = campaign;
  if (win) {
    state.times ??= {};
    state.times[state.index] = Math.min(state.times[state.index] ?? Infinity, elapsed);
    save();
  }
  render();
  modal(
    'TIDSPRØVE · TUR ' + (state.index + 1),
    win ? 'Du rakk ferja!' : 'Ferja har gått',
    win
      ? 'Tid ' +
          (elapsed / 1000).toFixed(1) +
          ' s · Rekord ' +
          (state.times[state.index] / 1000).toFixed(1) +
          ' s.'
      : 'Prøv ein ny avgang eller hald fram utan klokke.',
    [
      ['Ny tidsprøve', timedMenu],
      ['Vanleg tur', intro],
      ['Heim', home],
    ],
  );
}
setInterval(() => {
  if (trial) tick();
}, 150);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) tick();
});

function symbols(v, j) {
  return [
    v.danger?.includes(j) ? '!' : '',
    v.medical === j ? '+' : '',
    v.stops ? ['', 'S1', 'S2'][v.stops[j]] : '',
  ].join('');
}
function guideFor(v, free) {
  if (!v.special) return '';
  const a = [];
  if (v.weights) {
    const [l, r] = weights(free);
    a.push('A+B ' + l + ' t  ↔  C+D ' + r + ' t  ·  Maks avvik ' + v.limit + ' t');
  }
  if (v.stops) a.push('S1 Husevågøy  ·  S2 Oldeide');
  if (v.danger) a.push('! Farleg gods');
  if (v.medical != null) a.push('+ Ambulanse');
  return a.join('  ·  ');
}

function save() {
  if (trial) return;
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
  dialog.scrollTop = 0;
}
function openMap() {
  const options = voyages.map((v, i) => [
    i + 1 + (state.gold.includes(i) ? ' ★' : state.done.includes(i) ? ' ✓' : ''),
    i === 0 || i === 24 || (i >= 48 && i % 6 === 0) || state.done.includes(i - 1)
      ? () => choose(i)
      : null,
  ]);
  modal(
    'NORDFJORD',
    'Vel tur',
    'Vel første tur i kvar ny gruppe frå 49. ★ krev ein tur utan hint og utan å ta bilar tilbake.',
    [
      ...options,
      [
        'Tilbake',
        () => {
          if ($('landing').hidden && state.moves.length === level().queue.length) finish();
        },
      ],
    ],
    true,
  );
  const grid = $('choices'),
    buttons = [...grid.children];
  for (const [i, name] of [
    [0, 'Grunnturar'],
    [24, chapters[0]],
    [30, chapters[1]],
    [36, chapters[2]],
    [42, chapters[3]],
    ...chapters.slice(4).map((c, i) => [48 + i * 6, c]),
  ]) {
    const h = document.createElement('strong');
    h.textContent = name;
    grid.insertBefore(h, buttons[i]);
  }
  const hurry = document.createElement('button');
  hurry.textContent = 'Tidsprøve · Tur ' + (state.index + 1);
  hurry.className = 'hurry';
  hurry.onclick = () => {
    dialog.close();
    timedMenu();
  };
  grid.prepend(hurry);
  buttons[state.index].setAttribute('aria-current', 'step');
  buttons[state.index].scrollIntoView({ block: 'nearest' });
}
function choose(i) {
  const run = () => {
    guiding = false;
    lastPark = -Infinity;
    state.index = i;
    state.moves = [];
    state.fixes = 0;
    state.usedHint = false;
    save();
    render();
    intro();
  };
  if (state.moves.length && state.moves.length < level().queue.length && i !== state.index)
    modal('BYT TUR', 'Forlate køen?', 'Denne lastinga blir nullstilt. Fullførte turar er trygge.', [
      ['Hald fram', showDeck],
      ['Byt tur', run],
    ]);
  else if (i !== state.index || state.moves.length === level().queue.length) run();
  else intro();
}
function home() {
  if (busy || tick()) return;
  if (trial) {
    modal(
      'TIDSPRØVE',
      'Avslutte tidsprøva?',
      'Klokka går medan du vel. Den vanlege turen din blir ikkje endra.',
      [
        ['Hald fram med tidsprøva', () => {}],
        [
          'Avslutt og gå heim',
          () => {
            state = trial.campaign;
            trial = null;
            render();
            home();
          },
        ],
      ],
    );
    return;
  }
  document.querySelector('main').hidden = true;
  $('landing').hidden = false;
  const n = state.index + 1;
  const done = state.moves.length === level().queue.length;
  const resume = !done && state.moves.length > 0;
  $('progressText').textContent =
    state.done.length + ' av ' + voyages.length + ' turar fullførte · ' + state.gold.length + ' ★';
  $('progress').max = voyages.length;
  $('progress').value = state.done.length;
  $('play').textContent = done
    ? n < voyages.length
      ? 'Neste tur · ' + (n + 1)
      : 'Spel siste tur om att'
    : (resume ? 'Hald fram på tur ' : 'Start tur ') + n;
  $('play').onclick = () => {
    if (done) choose(Math.min(n, voyages.length - 1));
    else if (resume) showDeck();
    else intro();
  };
  $('first').hidden = state.index === 0;
  $('brand').focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
function showDeck() {
  $('landing').hidden = true;
  document.querySelector('main').hidden = false;
  window.scrollTo(0, 0);
}
$('pick').onclick = openMap;
$('first').onclick = () => choose(0);
$('race').onclick = timedMenu;
$('home').onclick = home;
function restartTour() {
  modal(
    'TUR ' + (state.index + 1),
    'Starte turen på nytt?',
    'Alle bilane du har parkert på denne turen, går tilbake i køen. Du beheld stjerner, rekordar og fullførte turar.',
    [
      ['Hald fram der eg slapp', () => {}],
      [
        'Ja, start på nytt',
        () => {
          state.moves = [];
          state.fixes = 0;
          state.usedHint = guiding = false;
          lastPark = -Infinity;
          save();
          render();
        },
      ],
    ],
  );
}
function intro() {
  showDeck();
  const { route, queue } = level();
  if (state.moves.length === queue.length) return finish();
  modal(
    'TUR ' + (state.index + 1) + ' AV ' + voyages.length,
    route.join(' → '),
    [
      state.moves.length
        ? 'Lagra forsøk. Du har parkert ' +
          state.moves.length +
          ' av ' +
          queue.length +
          ' frå køen. «Ta tilbake» flyttar den siste tilbake i køen.'
        : state.index === 0
          ? 'Få alle tre om bord. Trykk på «4 ledige» for å parkere bussen. Du kan ta han tilbake i køen med «Ta tilbake».'
          : 'Få alle ' + queue.length + ' om bord i den rekkjefølgja dei står i køen.',
      new Set(level().lanes).size > 1 ? 'Grå bilar er låste og skal stå i ro.' : '',
      state.index >= 24
        ? chapters[Math.floor((state.index - 24) / 6)] + ' · ' + rules(level())
        : '',
    ]
      .filter(Boolean)
      .join(' '),
    [
      [state.moves.length ? 'Hald fram der eg slapp' : 'Start tur ' + (state.index + 1), () => {}],
      ...(state.moves.length ? [['Start turen på nytt', restartTour]] : []),
      ...(state.index < 24 ? [['Prøv utfordringane · Tur 25', () => choose(24)]] : []),
      ...(state.index < 48 ? [['Nye turar · Frå 49', () => choose(48)]] : []),
      ['Tidsprøve', timedMenu],
      ['Vel tur', openMap],
      ['Heim', home],
    ],
  );
}
function render(arrival = false) {
  const v = level(),
    k = state.moves.length,
    size = v.queue[k];
  const free = replay(v, state.moves),
    height = Math.max(...v.lanes);
  $('brief').textContent = guideFor(v, free);
  $('clock').hidden = !trial;
  document.querySelector('h1').hidden = !!trial;
  $('hint').disabled = !!trial || !size;
  $('hint').textContent = trial ? 'Utan hint' : 'Vis hint';
  rewind = 0;
  $('rewind').hidden = true;
  $('map').disabled = !!trial;
  $('help').textContent = trial ? '×' : '?';
  $('help').setAttribute('aria-label', trial ? 'Avslutt tidsprøve' : 'Slik spelar du');
  document.body.classList.toggle('special', !!v.special);
  document.body.classList.toggle('balance', !!v.weights);
  $('route').textContent =
    'Tur ' + (state.index + 1) + '  ·  ' + (v.stops ? 'Måløy → Oldeide' : v.route.join(' → '));
  $('ferry').style.setProperty('--width', v.lanes.length * 88 + 42 + 'px');
  $('lanes').style.setProperty('--n', height);
  $('lanes').replaceChildren();
  v.lanes.forEach((capacity, i) => {
    const b = document.createElement('button');
    const why = reason(v, free, k, state.moves.at(-1), i);
    const ok = !!size && !why;
    b.className = 'lane' + (ok ? '' : ' closed');
    b.setAttribute(
      'aria-label',
      'Felt ' +
        (i + 1) +
        ', ' +
        spaces(free[i]) +
        ' ledig. ' +
        (state.index >= 24 ? letters[i] + '. ' : '') +
        why,
    );
    const track = document.createElement('div');
    track.className = 'track';
    track.innerHTML = '<span>·</span>'.repeat(height);
    let offset = 0;
    function park(n, fixed, last, j) {
      track.insertAdjacentHTML('beforeend', vehicle(n, false, fixed));
      const svg = track.lastChild;
      svg.style.top = (offset / height) * 100 + '%';
      svg.style.height = (n / height) * 100 + '%';
      if (fixed) {
        const lock = document.createElement('i');
        lock.className = 'locked';
        lock.textContent = 'Låst';
        lock.style.top = ((offset + n / 2) / height) * 100 + '%';
        track.append(lock);
        b.setAttribute('aria-label', b.getAttribute('aria-label') + ' Grå bil er låst.');
      } else {
        svg.dataset.move = j;
        if (last && size) svg.classList.add('returning');
      }
      if (last && arrival) svg.classList.add('arrive');
      if (!fixed && v.special) {
        const text = symbols(v, j);
        if (text) {
          const badge = document.createElement('em');
          badge.className =
            'cargo' + (v.medical === j ? ' medic' : v.danger?.includes(j) ? '' : ' stop');
          badge.textContent = text;
          badge.style.top = ((offset + n / 2) / height) * 100 + '%';
          track.append(badge);
        }
        svg.dataset.stop = v.stops?.[j] ?? 1;
      }
      offset += n;
    }
    if (height - capacity) park(height - capacity, true, false);
    state.moves.forEach((lane, j) => {
      if (lane === i) park(v.queue[j], false, j === k - 1, j);
    });
    if (state.index >= 24) {
      const top = document.createElement('div');
      top.className = 'laneName';
      top.textContent = letters[i] + (v.limits?.[i] === 2 ? ' · Maks 2' : '');
      b.append(top);
    }
    b.append(track);
    const label = document.createElement('b');
    label.textContent = free[i]
      ? (ok ? '↑ ' : '') + free[i] + ' ledig' + (free[i] === 1 ? '' : 'e')
      : 'Fullt';
    if (free[i] && v.swap && state.moves.at(-1) === i) label.textContent = 'Vent · ' + free[i];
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
    const reserved = v.fixed?.[j + k];
    if (reserved != null) {
      const badge = document.createElement('b');
      badge.textContent = letters[reserved];
      badge.setAttribute('aria-label', 'Berre felt ' + letters[reserved]);
      card.append(badge);
    }
    if (v.special) {
      const index = j + k;
      const mark = document.createElement('em');
      mark.className = 'cargo';
      mark.textContent = symbols(v, index);
      if (mark.textContent) card.prepend(mark);
      if (v.weights) {
        const mass = document.createElement('strong');
        mass.textContent = v.weights[index] + 't';
        card.append(mass);
      }
      if (v.medical === index) {
        card.classList.add('medic');
        if (!j) card.querySelector('div').textContent = 'Ambulanse · 2';
      }
      if (v.stops && !v.danger?.includes(index) && index !== v.medical) card.classList.add('stop');
      card.setAttribute(
        'aria-label',
        [
          v.medical === index ? 'Ambulanse' : names[n],
          spaces(n),
          v.weights ? v.weights[index] + ' tonn' : '',
          v.danger?.includes(index) ? 'farleg gods' : '',
          v.stops ? 'stopp ' + v.stops[index] : '',
          reserved != null ? 'felt ' + letters[reserved] : '',
        ]
          .filter(Boolean)
          .join(', '),
      );
    }
    $('line').append(card);
  });
  $('guide').textContent = !size
    ? 'Alle er om bord!'
    : !free.some((f, i) => step(v, free, k, state.moves.at(-1), i))
      ? 'Ingen felt passar. ' +
        (trial ? 'Ta siste bil tilbake i køen.' : 'Trykk på «Ta tilbake» eller «Vis hint».')
      : v.medical === k
        ? 'Ambulanse · Vel eit tomt felt'
        : v.fixed?.[k] != null
          ? 'Køyr til felt ' + letters[v.fixed[k]] + ' · ' + spaces(size)
          : v.swap && k
            ? 'Byt felt · ' + spaces(size) + ' · ' + letters[state.moves.at(-1)] + ' ventar'
            : k === 0 && state.index === 0
              ? 'Trykk på «4 ledige» for å parkere bussen.'
              : 'Vel felt for ' +
                ['', 'bilen', 'varebilen', 'bussen', 'vogntoget'][size] +
                ' · ' +
                spaces(size);
  $('undo').disabled = !k || !size;
  $('undo').textContent = '↶ Ta tilbake';
  if (k && size) {
    const from = document.createElement('span');
    from.textContent =
      'Felt ' +
      (state.index >= 24 ? letters[state.moves.at(-1)] : state.moves.at(-1) + 1) +
      ' → køen';
    $('undo').append(from);
  }
  if (guiding && size && !trial) showGuide();
  $('foot').textContent =
    (offline ? 'Lagring utilgjengeleg' : 'Fjordfrakt 0.1.7 · Alfa') +
    '　·　' +
    state.done.length +
    ' av ' +
    voyages.length +
    ' turar';
}
function load(i) {
  if (busy || tick() || performance.now() - lastPark < 180) return;
  const v = level(),
    size = v.queue[state.moves.length],
    free = replay(v, state.moves);
  if (!size) return;
  const why = reason(v, free, state.moves.length, state.moves.at(-1), i);
  if (why) {
    $('guide').textContent = why;
    return;
  }
  if (trial && state.moves.length + 1 === v.queue.length) trial.elapsed = Date.now() - trial.start;
  lastPark = performance.now();
  state.moves.push(i);
  save();
  render(true);
  if (state.moves.length !== v.queue.length) return;
  busy = true;
  setTimeout(() => {
    const delay = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 800;
    const sail = () => {
      $('ferry').classList.add('sail');
      setTimeout(finish, delay);
    };
    if (v.stops) {
      $('guide').textContent = 'Husevågøy · Første gruppe køyrer av';
      document.querySelectorAll('[data-stop="1"]').forEach((el) => {
        el.classList.add('exit');
        if (el.nextElementSibling?.matches('em')) el.nextElementSibling.hidden = true;
      });
      setTimeout(() => {
        $('guide').textContent = 'Vidare til Oldeide';
        sail();
      }, delay);
    } else sail();
  }, 320);
}
function finish() {
  busy = false;
  $('ferry').classList.remove('sail');
  if (trial) return endTimed(true);
  const i = state.index;

  if (!state.fixes && !state.usedHint && !state.gold.includes(i)) state.gold.push(i);
  if (!state.done.includes(i)) state.done.push(i);
  save();
  const next = i + 1 < voyages.length;
  modal(
    'I HAMN · ' + level().route.at(-1).toUpperCase(),
    next ? 'Alle kom med!' : 'Fjorden rundt!',
    level().queue.length +
      ' køyretøy om bord. ' +
      (state.fixes
        ? 'Du tok ' + state.fixes + (state.fixes === 1 ? ' bil' : ' bilar') + ' tilbake i køen.'
        : state.usedHint
          ? 'Prøv utan hint for å få stjerne.'
          : '★ Alle på rett plass på første forsøk!'),
    [
      ...(next ? [['Neste tur →', () => choose(i + 1)]] : []),
      ['Spel om att', () => choose(i)],
      ['Heim', home],
      ['Tidsprøve', timedMenu],
      ['Vel tur', openMap],
    ],
  );
}
dialog.addEventListener('cancel', (e) => {
  if (!$('landing').hidden) return;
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
  if (trial) {
    if (!busy) endTimed(false);
    return;
  }
  if (!busy)
    modal(
      'SPELEREGLAR',
      'Slik lastar du',
      rules(level()) +
        ' Les køen frå venstre. Talet under kvar bil er lengda. Trykk på eit felt med nok ledig plass. Du kan ikkje byte rekkjefølgje. Spar lange felt til bussar og vogntog. Grå bilar er låste. «Ta tilbake» flyttar den sist parkerte bilen tilbake fremst i køen. Den gule ramma viser kva du tek tilbake. ★ krev ein tur utan hint og utan å ta bilar tilbake.',
      [
        ['Tilbake til ferja', () => {}],
        ...(state.moves.length ? [['Start turen på nytt', restartTour]] : []),
      ],
    );
};
$('undo').onclick = () => {
  if (!busy && !tick() && state.moves.length) {
    lastPark = -Infinity;
    state.moves.pop();
    state.fixes++;
    save();
    render();
  }
};

function showGuide() {
  const tip = hint(level(), state.moves);
  const field = state.index >= 24 ? letters[tip.lane] : tip.lane + 1 + ' frå venstre';
  $('hint').textContent = 'Skjul hint';
  if (tip.undo) {
    rewind = tip.undo;
    $('guide').textContent =
      rewind === 1
        ? 'Flytt bilen med gul ramme tilbake i køen. Vel så felt ' + field + '.'
        : 'Flytt dei ' + rewind + ' siste tilbake i køen. Vel så felt ' + field + '.';
    for (const car of $('lanes').querySelectorAll('[data-move]')) {
      if (+car.dataset.move >= state.moves.length - rewind) car.classList.add('returning');
    }
    $('rewind').textContent =
      rewind === 1 ? '↶ Flytt bilen tilbake i køen' : '↶ Flytt ' + rewind + ' tilbake i køen';
    $('rewind').hidden = false;
    return;
  }
  const target = $('lanes').children[tip.lane];
  target.classList.add('tip');
  target.setAttribute('aria-label', 'Hint · ' + target.getAttribute('aria-label'));
  target.querySelector('b').textContent =
    'Vel ' + (state.index >= 24 ? letters[tip.lane] : tip.lane + 1);
  $('guide').textContent =
    'Vel felt ' + field + ' · ' + (state.moves.length + 1) + ' av ' + level().queue.length;
}
$('rewind').onclick = () => {
  if (!guiding || trial || busy || !rewind) return;
  state.moves.splice(-rewind);
  state.fixes += rewind;
  lastPark = -Infinity;
  save();
  render();
};
$('hint').onclick = () => {
  if (trial || busy || state.moves.length === level().queue.length) return;
  guiding = !guiding;
  if (guiding) {
    state.usedHint = true;
    save();
  }
  render();
};
render();
home();
