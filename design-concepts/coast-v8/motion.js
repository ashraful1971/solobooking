// The coast artwork stays still. Only small reflections over the water are animated.
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
const calm = () => systemMotion.matches || $('#reduce-motion').checked;
const tour = $('#tour');
const ease = 'cubic-bezier(.22,.72,.25,1)';
function move(node, frames, duration, delay = 0) {
  if (!node || calm() || !node.animate) return;
  return node.animate(frames, { duration, delay, easing: ease, fill: 'backwards' });
}

document.querySelectorAll('.glints').forEach((layer) => {
  for (let i = 0; i < 19; i++) {
    const s = document.createElement('i');
    const depth = ((i * 7) % 19) / 19;
    s.style.left = 65.5 + Math.sin(i * 6.85) * (2 + depth * 4) + '%';
    s.style.top = 62.5 + depth * 22 + '%';
    s.style.width = 0.38 + ((i * 13) % 10) / 10 + '%';
    s.style.animationDelay = ((i * 9) % 19) * 0.092 + 's';
    layer.append(s);
  }
});
function shimmer(layer) {
  if (calm() || layer.classList.contains('shining')) return;
  layer.classList.add('shining');
  setTimeout(() => layer.classList.remove('shining'), 3700);
}
const hero = $('.next');
hero.addEventListener('pointerenter', () => shimmer(hero.querySelector('.glints')));
hero.addEventListener('focusin', () => shimmer(hero.querySelector('.glints')));
shimmer(hero.querySelector('.glints'));

function captureDay() {
  const selected = $('#grid [aria-pressed=true]');
  return { month, cursor, previous: selected?.getBoundingClientRect() };
}
function animateDay(old) {
  if (calm()) return;
  if (month !== old.month) {
    const dir = Math.sign(month - old.month);
    for (const el of [$('#month'), $('#grid')]) {
      el.getAnimations().forEach((a) => a.cancel());
      move(
        el,
        [
          { opacity: 0.5, transform: 'translateX(' + dir * 12 + 'px)' },
          { opacity: 1, transform: 'none' },
        ],
        215,
      );
    }
  } else if (cursor !== old.cursor && old.previous) {
    const target = $('#grid [aria-pressed=true]');
    const box = target.getBoundingClientRect();
    // Travel with the selection background, leaving the date numbers fixed.
    const ring = document.createElement('span');
    ring.className = 'moving-date';
    ring.style.left = target.offsetLeft + 'px';
    ring.style.top = target.offsetTop + 'px';
    const grid = $('#grid');
    grid.querySelector('.moving-date')?.remove();
    grid.append(ring);
    target.classList.add('arriving');
    const slide = move(
      ring,
      [
        {
          transform:
            'translate(' + (old.previous.left - box.left) + 'px,' + (old.previous.top - box.top) + 'px)',
        },
        { transform: 'translate(0,0)' },
      ],
      220,
    );
    const end = () => {
      target.classList.remove('arriving');
      ring.remove();
    };
    if (slide) slide.onfinish = slide.oncancel = end;
    else end();
  }
  if (old.cursor !== cursor) {
    const shift = (cursor > old.cursor ? 1 : -1) * 9;
    const cards = [$('#agenda-title'), ...$('#rows').children];
    cards.forEach((el, i) =>
      move(
        el,
        [
          { opacity: 0.12, transform: 'translateX(' + shift + 'px)' },
          { opacity: 1, transform: 'none' },
        ],
        215,
        Math.min(i, 5) * 25,
      ),
    );
  }
}

function celebrateReview() {
  if (calm()) return;
  const seal = $('.result .av');
  const panel = $('.pending');
  move(panel, [{ boxShadow: '0 0 0 1px #46977970' }, { boxShadow: '0 0 0 12px #46977900' }], 590);
  for (let i = 0; i < 10; i++) {
    const ray = document.createElement('i');
    ray.className = 'ray';
    ray.style.setProperty('--turn', i * 36 + 'deg');
    seal.append(ray);
    const burst = move(
      ray,
      [
        { opacity: 0, transform: 'rotate(var(--turn)) translateY(-15px) scaleY(.15)' },
        { opacity: 1, transform: 'rotate(var(--turn)) translateY(-22px) scaleY(1)', offset: 0.36 },
        { opacity: 0, transform: 'rotate(var(--turn)) translateY(-30px) scaleY(.2)' },
      ],
      550,
      100 + (i % 2) * 30,
    );
    if (burst) burst.oncancel = burst.onfinish = () => ray.remove();
    else ray.remove();
  }
}

// Treat an open stretch as a stop as well, so it can be used to start a booking.
const stops = [];
const appointments = appts.filter((b) => b[0] === 16).sort((a, b) => a[1] - b[1]);
appointments.forEach((b, i) => {
  const prev = appointments[i - 1];
  const start = prev && prev[1] + prev[2];
  if (prev && start < b[1]) stops.push({ start, end: b[1] });
  stops.push({ start: b[1], end: b[1] + b[2], booking: b });
});
const course = $('#course');
const boat = $('.vessel');
const progress = $('#traveled');
const playButton = $('#toggle-play');
const closeButton = $('#tour-close');
const action = $('#scene-action');
let current = 0,
  playing = false,
  turn;
const last = stops.length - 1;
const position = (i) => (last ? (100 * i) / last : 0);
function durationLabel(mins) {
  return [mins >= 60 ? Math.floor(mins / 60) + 'h' : '', mins % 60 ? (mins % 60) + 'm' : '']
    .filter(Boolean)
    .join(' ');
}
stops.forEach(({ start, end, booking }, i) => {
  const btn = document.createElement('button');
  btn.className = 'stop ' + (booking ? 'visit' : 'break');
  btn.style.left = position(i) + '%';
  btn.setAttribute(
    'aria-label',
    when(start) + ', ' + (booking ? booking[3] : durationLabel(end - start) + ' open'),
  );
  btn.innerHTML =
    '<span class="pin"></span><span class="label">' +
    (booking ? when(start) : durationLabel(end - start) + ' open') +
    '</span>';
  btn.addEventListener('click', () => goTo(i, false));
  course.append(btn);
});
const markers = Array.from(course.querySelectorAll('.stop'));
function playState(on) {
  clearTimeout(turn);
  playing = on;
  const atEnd = current === last;
  const text = playing ? 'Pause' : atEnd ? 'Replay' : 'Play';
  playButton.innerHTML = icon(playing ? 'pause' : atEnd ? 'replay' : 'play') + text;
  playButton.setAttribute('aria-label', text + ' day preview');
  tour.classList.toggle('playing', playing);
  if (playing) turn = setTimeout(() => goTo(current + 1, true), 3400);
}

function goTo(i, play = false, initial = false) {
  if (i < 0 || i > last) return;
  const old = current;
  current = i;
  const { start, end, booking } = stops[i];
  const story = $('#story');
  const caption = booking ? booking[4] : 'Time available for a booking';
  story.innerHTML =
    '<div class="story-time">' +
    icon('clock') +
    when(start) +
    ' – ' +
    when(end) +
    '</div>' +
    '<h3>' +
    (booking ? escapeText(booking[3]) : durationLabel(end - start) + ' open') +
    '</h3><p>' +
    escapeText(caption) +
    '</p>';
  action.dataset.do = booking ? 'view-' + appts.indexOf(booking) : 'gap-' + start + '-' + end;
  action.innerHTML = booking ? 'View booking ' + icon('arrow') : icon('plus') + 'New booking';
  for (const [j, marker] of markers.entries()) {
    marker.setAttribute('aria-pressed', String(j === i));
    marker.classList.toggle('past', j < i);
  }
  $('#position').textContent = i + 1 + ' of ' + stops.length;
  $('#rewind').disabled = i === 0;
  $('#forward').disabled = i === last;
  const percent = position(i);
  const scene = $('.scene');
  scene.style.setProperty('--warmth', String((percent / 100) ** 2 * 0.48));

  if (initial) tour.classList.add('initial');
  boat.style.left = percent + '%';
  progress.style.strokeDashoffset = 100 - percent;
  if (initial) {
    void boat.offsetWidth;
    tour.classList.remove('initial');
  } else if (i !== old) {
    const shift = i > old ? 12 : -12;
    move(
      story,
      [
        { opacity: 0.12, transform: 'translateX(' + shift + 'px)' },
        { opacity: 1, transform: 'none' },
      ],
      270,
    );
    move(
      boat.querySelector('svg'),
      [
        { transform: 'rotate(0)' },
        { transform: 'rotate(' + shift * 0.56 + 'deg) translateY(-5px)' },
        { transform: 'rotate(0)' },
      ],
      530,
    );
  }
  playState(play && i !== last && !calm());
}
function togglePlay() {
  if (playing) {
    playState(false);
    return;
  }
  if (calm()) {
    goTo(current === last ? 0 : current + 1);
    return;
  }
  if (current === last) goTo(0, true);
  else playState(true);
}
function syncMotion() {
  const still = calm();
  $('#play-day span').textContent = still ? 'Preview my day' : 'Play my day';
  playButton.hidden = still;
  if (still && tour.open) playState(false);
  if (still)
    document.querySelectorAll('#coast *').forEach((el) => el.getAnimations?.().forEach((a) => a.cancel()));
}
$('#play-day').onclick = () => {
  tour.querySelector('.day-stats').textContent = $('#summary').textContent;
  tour.showModal();
  goTo(0, true, true);
  shimmer(tour.querySelector('.glints'));
  (calm() ? closeButton : playButton).focus({ preventScroll: true });
};
playButton.onclick = togglePlay;
$('#rewind').onclick = () => goTo(current - 1);
$('#forward').onclick = () => goTo(current + 1);
action.onclick = () => playState(false);
closeButton.onclick = () => tour.close();
tour.addEventListener('close', () => playState(false));
tour.addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
    e.preventDefault();
    const next = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: last }[e.key];
    if (next < 0 || next > last) return;
    goTo(next);
    if (e.target.closest('.stop')) markers[next].focus({ preventScroll: true });
  }
});
tour.addEventListener('pointerdown', (e) => {
  if (e.target === tour) {
    const r = tour.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) tour.close();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && tour.open) playState(false);
});
systemMotion.addEventListener('change', syncMotion);
$('#reduce-motion').addEventListener('change', syncMotion);
syncMotion();

// A direct link to the optional day walkthrough leaves the normal dashboard idle.
if (stops.length && options.get('preview') === 'day') $('#play-day').click();
