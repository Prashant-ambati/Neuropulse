const $ = (s) => document.querySelector(s),
  panel = $('#controls'),
  out = $('#out')
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
function field(key, label, value, options) {
  let elem = Array.isArray(options)
    ? '<select>' +
      options
        .map(
          (x) =>
            '<option ' +
            (value === x ? 'selected' : '') +
            '>' +
            esc(x) +
            '</option>',
        )
        .join('') +
      '</select>'
    : options === 'area'
      ? '<textarea maxlength="12000">' + esc(value) + '</textarea>'
      : '<input ' +
        (options
          ? 'type="range" min="' +
            options.min +
            '" max="' +
            options.max +
            '" step="' +
            (options.step || 1) +
            '"'
          : 'maxlength="90"') +
        ' value="' +
        esc(value) +
        '">'
  const el = document.createElement('label')
  el.innerHTML =
    label + (options?.min != null ? '<output></output>' : '') + elem
  panel.append(el)
  const input = el.lastElementChild
  input.id = key
  input.oninput = () => {
    if (el.querySelector('output'))
      el.querySelector('output').value = input.value
    render()
  }
  if (el.querySelector('output')) el.querySelector('output').value = input.value
}
const slider = (key, label, v, min, max, step = 1) =>
  field(key, label, v, { min, max, step })
const val = (k) => $('#' + k).value,
  num = (k) => +val(k)
const hero = (t, v) =>
  '<small>' + esc(t) + '</small><strong>' + esc(v) + '</strong>'
const bar = (label, x, max = 100, display = x) =>
  '<div class="line"><span>' +
  esc(label) +
  '</span><span>' +
  esc(display) +
  '</span></div><i><b style="width:' +
  Math.min(100, Math.max(0, (100 * x) / (max || 1))) +
  '%"></b></i>'
const button = (label, fn, host = panel) => {
  let b = document.createElement('button')
  b.textContent = label
  b.onclick = fn
  host.append(b)
  return b
}
const sum = (a) => a.reduce((x, y) => x + y, 0)
function rng(seed) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function graph(arrays) {
  const lo = Math.min(...arrays.flat()),
    hi = Math.max(...arrays.flat())
  return (
    '<svg viewBox="0 0 500 170" role="img" aria-label="Series from first to last observation">' +
    [20, 85, 150]
      .map((y) => '<path stroke="#39505e" d="M0 ' + y + 'h500"/>')
      .join('') +
    arrays
      .map(
        (a, i) =>
          '<polyline fill="none" stroke="' +
          ['#96efd1', '#ffb684', '#9db5ff'][i] +
          '" stroke-width="3" points="' +
          a
            .map((x, j) =>
              [
                5 + (490 * j) / Math.max(1, a.length - 1),
                150 - (130 * (x - lo)) / (hi - lo || 1),
              ].join(','),
            )
            .join(' ') +
          '"/>',
      )
      .join('') +
    '</svg>'
  )
}
$('#reset').onclick = () => location.reload()

slider('time', 'Available minutes', 120, 30, 240, 5)
slider('energy', 'Self-rated energy', 6, 1, 10)
slider('pause', 'Break minutes', 5, 1, 20)
let blocks = [],
  elapsed = 0,
  start = 0,
  timer
const clock = document.createElement('p')
clock.setAttribute('role', 'timer')
panel.append(clock)
const toggle = button('Start focus', () => {
  if (timer) {
    elapsed += Date.now() - start
    stop('Resume')
  } else {
    start = Date.now()
    timer = setInterval(tick, 250)
    toggle.textContent = 'Pause'
    tick()
  }
})
function stop(label) {
  clearInterval(timer)
  timer = null
  toggle.textContent = label
}
function tick() {
  const sec = Math.floor((elapsed + Date.now() - start) / 1000),
    b = blocks.find(([, n, t]) => (t + n) * 60 > sec)
  if (!b) {
    clock.textContent = 'Session complete'
    elapsed = 0
    stop('Restart')
    return
  }
  const left = (b[1] + b[2]) * 60 - sec
  clock.textContent =
    (b[0] ? 'Focus' : 'Break') +
    ' · ' +
    Math.floor(left / 60) +
    'm ' +
    (left % 60) +
    's'
}
button('Clear timer', () => render())
function render() {
  let focus = 10 + num('energy') * 3,
    t = 0,
    work = 0,
    plan = []
  while (t < num('time')) {
    let active = plan.length % 2 === 0,
      n = Math.min(num('time') - t, active ? focus : num('pause'))
    plan.push([active, n, t])
    if (active) work += n
    t += n
  }
  out.innerHTML =
    hero('Planned focus', work + ' min') +
    '<small>Work block = 10 + 3 × energy · breaks fill remaining time</small>' +
    plan
      .map(([a, n, t]) =>
        bar('Minute ' + t + ' · ' + (a ? 'Focus' : 'Break'), n, 40, n + ' min'),
      )
      .join('')
  blocks = plan
  stop('Start focus')
  elapsed = 0
  clock.textContent = 'Ready · editing the plan resets the timer'
}

render()
