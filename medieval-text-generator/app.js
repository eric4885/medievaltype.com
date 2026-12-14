const root = document.querySelector('[data-gf-tool="medieval-text-generator"]') || document;
function mtRange(start, len) {
  let s = '';
  for (let i = 0; i < len; i++) s += String.fromCodePoint(start + i);
  return s;
}
function mtMap(cps) {
  return cps.map(c => String.fromCodePoint(c)).join('');
}

const FRAKTUR_UP = mtMap([
  0x1D504,0x1D505,0x212D,0x1D507,0x1D508,0x1D509,0x1D50A,0x210C,
  0x2111,0x1D50D,0x1D50E,0x1D50F,0x1D510,0x1D511,0x1D512,0x1D513,
  0x1D514,0x211C,0x1D516,0x1D517,0x1D518,0x1D519,0x1D51A,0x1D51B,
  0x1D51C,0x2128
]);
const FRAKTUR_LO = mtRange(0x1D51E, 26);
const BOLD_FRAKTUR_UP = mtRange(0x1D56C, 26);
const BOLD_FRAKTUR_LO = mtRange(0x1D586, 26);
const SCRIPT_UP = mtMap([
  0x1D49C,0x212C,0x1D49E,0x1D49F,0x2130,0x2131,0x1D4A2,0x210B,
  0x2110,0x1D4A5,0x1D4A6,0x2112,0x2133,0x1D4A9,0x1D4AA,0x1D4AB,
  0x1D4AC,0x211B,0x1D4AE,0x1D4AF,0x1D4B0,0x1D4B1,0x1D4B2,0x1D4B3,
  0x1D4B4,0x1D4B5
]);
const SCRIPT_LO = mtMap([
  0x1D4B6,0x1D4B7,0x1D4B8,0x1D4B9,0x212F,0x1D4BB,0x210A,
  0x1D4BD,0x1D4BE,0x1D4BF,0x1D4C0,0x1D4C1,0x1D4C2,0x1D4C3,
  0x2134,0x1D4C5,0x1D4C6,0x1D4C7,0x1D4C8,0x1D4C9,0x1D4CA,
  0x1D4CB,0x1D4CC,0x1D4CD,0x1D4CE,0x1D4CF
]);
const BSCRIPT_UP = mtRange(0x1D4D0, 26);
const BSCRIPT_LO = mtRange(0x1D4EA, 26);
const DOUBLE_UP = mtMap([
  0x1D538,0x1D539,0x2102,0x1D53B,0x1D53C,0x1D53D,0x1D53E,0x210D,
  0x1D540,0x1D541,0x1D542,0x1D543,0x1D544,0x2115,0x1D546,0x2119,
  0x211A,0x211D,0x1D54A,0x1D54B,0x1D54C,0x1D54D,0x1D54E,0x1D54F,
  0x1D550,0x2124
]);
const DOUBLE_LO = mtRange(0x1D552, 26);
const BOLD_SANS_UP = mtRange(0x1D5D4, 26);
const BOLD_SANS_LO = mtRange(0x1D5EE, 26);
const BOLD_SANS_DIGITS = mtRange(0x1D7EC, 10);

const STYLES = [
  { id:'textura', name:'Textura', note:'Angular blackletter (Fraktur Unicode)', compat:'med', up:FRAKTUR_UP, lo:FRAKTUR_LO },
  { id:'rotunda', name:'Rotunda', note:'Rounder blackletter feel', compat:'med', up:BOLD_FRAKTUR_UP, lo:BOLD_FRAKTUR_LO },
  { id:'uncial', name:'Uncial', note:'Rounded script (Unicode approx)', compat:'med', up:SCRIPT_UP, lo:SCRIPT_LO },
  { id:'insular', name:'Insular', note:'Bold insular-style script', compat:'med', up:BSCRIPT_UP, lo:BSCRIPT_LO },
  { id:'display', name:'Display', note:'Outlined titling letters', compat:'med', up:DOUBLE_UP, lo:DOUBLE_LO },
  { id:'safe', name:'Safe', note:'Broad support + digits', compat:'hi', up:BOLD_SANS_UP, lo:BOLD_SANS_LO, digits:BOLD_SANS_DIGITS },
];
const ORNAMENTS = ['\u269C', '\u271D', '\u2721', '\u2694', '\u2726', '\u2767'];
const COMPAT_LABEL = { hi:['high','t-hi'], med:['medium','t-md'], lo:['low','t-lo'] };

const _A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const _a = 'abcdefghijklmnopqrstuvwxyz'.split('');
const _D = '0123456789'.split('');

function mapChar(ch, style) {
  let i = _A.indexOf(ch);
  if (i > -1) return [...style.up][i] || ch;
  i = _a.indexOf(ch);
  if (i > -1) return [...style.lo][i] || ch;
  if (style.digits) {
    i = _D.indexOf(ch);
    if (i > -1) return [...style.digits][i] || ch;
  }
  return ch;
}

function convert(text, style, ornIndex) {
  let out = [...text].map(c => mapChar(c, style)).join('');
  if (ornIndex != null && ornIndex >= 0) {
    const o = ORNAMENTS[ornIndex % ORNAMENTS.length];
    out = o + ' ' + out + ' ' + o;
  }
  if (style.pre) out = style.pre + out + style.post;
  return out;
}

async function copyText(str) {
  try {
    await navigator.clipboard.writeText(str);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = str;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

const src = root.querySelector('#src');
const mainOut = root.querySelector('#mainOut');
const list = root.querySelector('#list');
const chips = root.querySelector('#chips');
const copyMain = root.querySelector('#copyMain');
const ornBtn = root.querySelector('#ornToggle');
const ornHint = root.querySelector('#ornHint');
const toast = root.querySelector('#toast');

let ornIndex = -1;
let current = STYLES[0];
let toastTimer = null;

function shortCompat(c) {
  return c === 'hi' ? 'HIGH' : (c === 'med' ? 'MED' : 'LOW');
}

STYLES.forEach(style => {
  const [, cls] = COMPAT_LABEL[style.compat];

  const chip = document.createElement('button');
  chip.type = 'button';
  chip.textContent = style.name;
  chip.dataset.id = style.id;
  chip.setAttribute('role', 'tab');
  chip.addEventListener('click', () => selectStyle(style.id, true));
  chips.appendChild(chip);

  const row = document.createElement('div');
  row.className = 'item';
  row.setAttribute('role', 'option');
  row.dataset.id = style.id;
  row.innerHTML =
    '<div class="meta"><div class="nm">' + style.name + '</div>' +
    '<span class="tag ' + cls + '">' + shortCompat(style.compat) + '</span></div>' +
    '<div class="out" data-id="' + style.id + '"></div>' +
    '<button class="cp" type="button" data-id="' + style.id + '" aria-label="Copy ' + style.name + '">Copy</button>';
  list.appendChild(row);
});

function selectStyle(id, scrollChip) {
  current = STYLES.find(s => s.id === id) || current;
  render();
  if (scrollChip) {
    const chip = chips.querySelector('[data-id="' + current.id + '"]');
    if (chip && chip.scrollIntoView) chip.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }
}

function markActive() {
  list.querySelectorAll('.item').forEach(el => {
    el.classList.toggle('is-active', el.dataset.id === current.id);
  });
  chips.querySelectorAll('button').forEach(el => {
    el.setAttribute('aria-selected', String(el.dataset.id === current.id));
  });
}

function render() {
  const text = src.value || 'Vita Brevis';
  const orn = ornIndex >= 0 ? ornIndex : null;
  mainOut.textContent = convert(text, current, orn);
  STYLES.forEach(s => {
    const el = list.querySelector('.out[data-id="' + s.id + '"]');
    if (el) el.textContent = convert(text, s, orn);
  });
  markActive();
}

function showToast(msg) {
  toast.textContent = msg || 'Copied';
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1400);
}

async function copyNow(str) {
  await copyText(str);
  showToast('Copied');
}

src.addEventListener('input', render);
copyMain.addEventListener('click', () => copyNow(mainOut.textContent));

ornBtn.addEventListener('click', () => {
  ornIndex = ornIndex < 0 ? 0 : (ornIndex + 1);
  if (ornIndex >= ORNAMENTS.length) ornIndex = -1;
  const on = ornIndex >= 0;
  ornBtn.setAttribute('aria-pressed', String(on));
  ornBtn.classList.toggle('on', on);
  ornHint.textContent = on ? ORNAMENTS[ornIndex] : 'Off';
  render();
});

list.addEventListener('click', e => {
  const btn = e.target.closest('.cp');
  if (btn) {
    e.stopPropagation();
    const s = STYLES.find(x => x.id === btn.dataset.id);
    const el = list.querySelector('.out[data-id="' + s.id + '"]');
    copyNow(el.textContent);
    selectStyle(s.id, true);
    return;
  }
  const row = e.target.closest('.item');
  if (row) selectStyle(row.dataset.id, true);
});

const scope = root.closest('.wrap') || root;

function fillAlphabet(containerId, styleId) {
  const box = scope.querySelector('#' + containerId);
  const style = STYLES.find(s => s.id === styleId);
  if (!box || !style) return;
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const glyphs = [...style.up];
  for (let i = 0; i < 26; i++) {
    const plain = letters[i];
    const glyph = glyphs[i];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Copy ' + plain);
    btn.innerHTML = glyph + '<small>' + plain + '</small>';
    btn.addEventListener('click', () => copyNow(glyph));
    box.appendChild(btn);
  }
}

render();
fillAlphabet('alphaTextura', 'textura');
fillAlphabet('alphaUncial', 'uncial');