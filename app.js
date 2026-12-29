const $ = (id) => document.getElementById(id);
const dialog = document.querySelector('dialog');
const key = 'fjordfrakt.v1';
let data = { best: 0, trips: 0, round: null, previous: null };
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved?.round?.grid?.length === 36) data = saved;
} catch {}
let slot = 0,
  turns = 0,
  anchor = null,
  notice = '',
  temporary = false;
const shapeAt = (i) => {
  let shape = shapes[data.round.hand[i]];
  if (i === slot) for (let j = 0; j < turns; j++) shape = rotate(shape);
  return shape;
};
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    temporary = true;
  }
}
function modal(title, body, options) {
  dialog.querySelector('h2').textContent = title;
  dialog.querySelector('p').textContent = body;
  $('actions').replaceChildren();
  for (const [label, action] of options) {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = () => {
      dialog.close();
      action();
    };
    $('actions').append(b);
  }
  dialog.showModal();
}
dialog.oncancel = (e) => {
  e.preventDefault();
  dialog.close();
  if (!data.round) home();
  else resume();
};
function home() {
  const options = [];
  if (data.round) options.push(['Spel vidare', resume]);
  options.push(
    [
      'Ny avgang',
      () =>
        data.round?.moves
          ? modal(
              'Ny avgang?',
              'Den påbyrja turen blir avslutta. Rekorden og kaia blir verande.',
              [
                ['Hald fram', resume],
                ['Start på nytt', fresh],
              ],
            )
          : fresh(),
    ],
    ['Slik spelar du', () => help(home)],
  );
  modal(
    'Fjordfrakt',
    'Pakk ferja mellom Anda og Lote. Lever seks lass før dekket blir fullt. ' +
      progress(),
    options,
  );
}
function progress() {
  return data.trips === 0
    ? 'Første tur gir deg naust på kaia.'
    : data.trips < 3
      ? 'Fyr etter tre turar · ' + data.trips + '/3'
      : 'Kaia er utbygd · ' + data.trips + ' turar';
}
function help(back) {
  modal(
    'Slik spelar du',
    'Vel ei last. Den kvite prikken viser kva rute du skal trykkje på. Snu ved behov og stadfest med «Last om bord». Ei full rad eller kolonne blir lossa og gir eitt lass. Gullrada gir to og flyttar seg etter tre trekk. Fleire lass i same trekk gir ekstra poeng.',
    [['Tilbake', back]],
  );
}
function fresh() {
  data.round = start(Math.floor(Math.random() * 2 ** 32));
  data.previous = null;
  save();
  resume();
}
function resume() {
  slot = turns = 0;
  anchor = null;
  notice = '';
  draw();
  if (stuck(data.round)) blocked();
}
function blocked() {
  modal(
    'Fullt dekk',
    'Ingen av lastene passar, sjølv etter rotering. Du fekk ' +
      data.round.points +
      ' poeng.',
    [
      ...(data.previous ? [['Angre siste trekk', undo]] : []),
      ['Ny avgang', fresh],
    ],
  );
}
function undo() {
  if (!data.previous) return;
  data.round = data.previous;
  data.previous = null;
  save();
  resume();
}
function draw() {
  const s = data.round || start();
  $('port').style.display = data.trips ? '' : 'none';
  $('light').style.display = data.trips >= 3 ? '' : 'none';
  $('route').textContent = data.trips % 2 ? 'Lote → Anda' : 'Anda → Lote';
  $('cargo').textContent = s.units + ' / 6 lass';
  $('score').textContent = s.points + ' p';
  $('best').textContent =
    (temporary ? 'Utan lagring' : 'Rekord ' + data.best) +
    ' · ' +
    data.trips +
    ' turar';
  $('deck').replaceChildren();
  const footprint = anchor === null ? null : fit(s.grid, shapeAt(slot), anchor);
  s.grid.forEach((value, i) => {
    const b = document.createElement('button');
    const gold = Math.floor(i / 6) === express(s);
    if (gold) b.className = 'express';
    const ghost = footprint?.includes(i);
    b.setAttribute(
      'aria-label',
      'Rad ' +
        (1 + Math.floor(i / 6)) +
        ', plass ' +
        ((i % 6) + 1) +
        (gold ? ', ekspress' : '') +
        (value ? ', lasta' : ghost ? ', vald' : ''),
    );
    if (value || ghost)
      b.innerHTML =
        '<i class="c' +
        (value || slot + 1) +
        (ghost ? ' ghost' : '') +
        '"></i>';
    if (i === anchor) b.classList.add('anchor');
    b.onclick = () => {
      anchor = i;
      notice = '';
      draw();
      $('deck').children[i].focus({ preventScroll: true });
    };
    $('deck').append(b);
  });
  $('message').textContent =
    anchor !== null && !footprint
      ? 'Lasten passar ikkje her. Snu eller vel ei ny rute.'
      : notice ||
        (!s.moves && slot === 0 && !turns && anchor === null
          ? 'Trykk på første ledige rute i gullrada.'
          : 'Gullrad ×2 · flyttar seg om ' + (3 - (s.moves % 3)) + ' trekk');
  $('hand').replaceChildren();
  s.hand.forEach((id, i) => {
    const b = document.createElement('button');
    b.setAttribute('aria-pressed', slot === i);
    let shape = shapes[id];
    if (data.round) shape = shapeAt(i);
    b.setAttribute(
      'aria-label',
      'Last ' + (i + 1) + ', ' + shape.length + ' kasser',
    );
    const left = Math.min(...shape.map((p) => p[0]));
    for (const [x, y] of shape)
      b.innerHTML +=
        '<i class="c' +
        (i + 1) +
        '" style="grid-area:' +
        (y + 1) +
        '/' +
        (x - left + 1) +
        '"></i>';
    b.onclick = () => {
      slot = i;
      turns = 0;
      notice = '';
      draw();
    };
    $('hand').append(b);
  });
  $('load').disabled = !footprint;
  $('undo').disabled = !data.previous;
}
$('load').onclick = () => {
  const before = data.round,
    next = place(before, slot, turns, anchor);
  if (!next) return;
  data.previous = before;
  data.round = next;
  data.best = Math.max(data.best, next.points);
  const delivered = next.units - before.units;
  notice = delivered
    ? 'Levert ' +
      delivered +
      ' lass · +' +
      (next.points - before.points) +
      ' poeng'
    : '';
  turns = 0;
  anchor = null;
  if (next.units >= 6) {
    data.trips++;
    data.previous = null;
    data.round = null;
    save();
    draw();
    modal(
      'Vel i hamn!',
      next.points +
        ' poeng på ' +
        next.moves +
        ' trekk. ' +
        (data.trips === 1
          ? 'Nye naust på kaia! '
          : data.trips === 3
            ? 'Fyret er tent! '
            : '') +
        progress(),
      [
        ['Neste avgang', fresh],
        ['Meny', home],
      ],
    );
  } else {
    save();
    draw();
    if (stuck(next)) blocked();
  }
};
$('rotate').onclick = () => {
  turns = (turns + 1) % 4;
  notice = '';
  draw();
};
$('undo').onclick = undo;
$('menu').onclick = home;
$('help').onclick = () => help(() => {});
draw();
home();
