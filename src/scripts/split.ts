/** Parte un elemento en palabras y letras (spans). Devuelve las letras. */
export function splitChars(el: HTMLElement): HTMLElement[] {
  const text = (el.textContent ?? '').trim();
  el.setAttribute('aria-label', text);
  el.textContent = '';
  const chars: HTMLElement[] = [];
  const words = text.split(/\s+/);
  words.forEach((w, i) => {
    const word = document.createElement('span');
    word.className = 'word';
    word.setAttribute('aria-hidden', 'true');
    for (const c of w) {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      word.append(s);
      chars.push(s);
    }
    el.append(word);
    if (i < words.length - 1) el.append(' ');
  });
  return chars;
}

/** Igual que `splitChars` pero sin máscara: sirve para el efecto de tipeo. */
export function splitTyping(el: HTMLElement): HTMLElement[] {
  const text = el.textContent ?? '';
  const lead = text.match(/^\s*/)![0];
  const body = text.trim();
  el.setAttribute('aria-label', body);
  el.textContent = lead;
  el.classList.add('typing');
  const chars: HTMLElement[] = [];
  // Conserva un prefijo tipo "$ " si el elemento ya trae un <b>.
  body.split(/(\s+)/).forEach((tok) => {
    if (/^\s+$/.test(tok)) return void el.append(tok);
    const word = document.createElement('span');
    word.style.display = 'inline-block';
    word.setAttribute('aria-hidden', 'true');
    for (const c of tok) {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      word.append(s);
      chars.push(s);
    }
    el.append(word);
  });
  return chars;
}
