// Two bindings per pad, ordered left to right. Shorter charts use the first
// four columns. Use physical codes for play and the actual keycap for display.
const defaults = [...'ASDFGH'].map(label => ({ code: 'Key' + label, label }))
  .concat([...'123456'].map(label => ({ code: 'Digit' + label, label })));
const arrows = ['ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight'];
const symbols = {
  ArrowLeft: '←', ArrowDown: '↓', ArrowUp: '↑', ArrowRight: '→',
  Space: '␣', Enter: '↵', Backspace: '⌫', Delete: 'Del', Insert: 'Ins',
  PageUp: 'Pg↑', PageDown: 'Pg↓', Home: 'Home', End: 'End',
  NumpadEnter: 'N↵', NumpadDecimal: 'N.', NumpadAdd: 'N+', NumpadSubtract: 'N−',
  NumpadMultiply: 'N×', NumpadDivide: 'N÷', ShiftLeft: 'L⇧', ShiftRight: 'R⇧',
};

export function loadKeys(saved) {
  if (Array.isArray(saved) && saved.length === defaults.length &&
      saved.every(k => typeof k?.code === 'string' && k.code && !['Escape', 'Tab'].includes(k.code)
        && typeof k.label === 'string' && k.label.length > 0 && k.label.length <= 4) &&
      new Set(saved.map(k => k.code)).size === saved.length) return saved;
  return defaults.slice();
}

export function laneFor(keys, lanes, code) {
  const index = keys.findIndex(k => k.code === code);
  if (index < 0) return lanes === 4 ? arrows.indexOf(code) : -1;
  const lane = index % 6;
  return lane < lanes ? lane : -1;
}

function keyLabel(e) {
  if (Object.hasOwn(symbols, e.code)) return symbols[e.code];
  if (/^Numpad\d$/.test(e.code)) return 'N' + e.code.at(-1);
  if (e.key.length === 1 && e.code && e.code !== 'Unidentified') return e.key.toUpperCase();
  if (/^(Key[A-Z]|Digit\d)$/.test(e.code)) return e.code.at(-1);
  return '';
}

export function bindKeys(panel, keys, onChange) {
  const buttons = [...panel.querySelectorAll('[data-key]')];
  const reset = panel.querySelector('#reset-keys');
  const help = panel.querySelector('#key-help');
  const hint = help.textContent;
  let listening = -1;

  function show(index = -1, message = hint) {
    listening = index;
    help.textContent = message;
    reset.hidden = keys.every((k, i) => k.code === defaults[i].code && k.label === defaults[i].label);
    buttons.forEach((button, i) => {
      button.textContent = i === index ? '…' : keys[i].label;
      button.setAttribute('aria-pressed', String(i === index));
      button.setAttribute('aria-label', `Lane ${i % 6 + 1}, ${i < 6 ? 'primary' : 'alternate'} key ${keys[i].label}`);
    });
  }

  buttons.forEach((button, i) => {
    button.addEventListener('click', () => {
      if (listening === i) return show();
      button.focus({ preventScroll: true });
      show(i, `Lane ${i % 6 + 1} · Press a key or Esc to cancel.`);
    });
    button.addEventListener('blur', () => { if (listening === i) show(); });
    button.addEventListener('keydown', e => {
      if (listening !== i || e.code === 'Tab') return;
      e.stopPropagation();
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (e.repeat || e.isComposing) return;
      if (e.code === 'Escape') return show();
      const label = keyLabel(e);
      if (!label) return show(i, 'Try a letter, number, arrow or symbol. Esc cancels.');
      const other = keys.findIndex(k => k.code === e.code);
      if (other !== -1) keys[other] = keys[i];
      keys[i] = { code: e.code, label };
      show();
      onChange();
    });
  });
  reset.addEventListener('click', () => {
    keys.splice(0, keys.length, ...defaults);
    show();
    buttons[0].focus();
    onChange();
  });
  show();
}
