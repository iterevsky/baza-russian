// Во время показа адрес остаётся прежним. Колбэки строят обычные страницы
// поиска и урока 42 на временных данных. Доступ к журналу не требуется.
const steps = [
  ['origin', '[data-page-link="search"]', 'Найдите тему',
    'Откройте «Поиск» в меню или нажмите кнопку ниже. Посмотрим урок 42, сохранив вашу закладку и ответы.', 'Открыть поиск'],
  ['search', '#results [data-result]', 'Откройте урок',
    'В поиске можно указать тему, фразу или номер. Мы ввели «42». Нажмите на найденное название.', 'К уроку 42'],
  ['lesson', '#theory55 blockquote', 'Разберите пример',
    'Базыч предлагает проследить, что меняется вместе с главным словом. В уроке есть правило и разбор по шагам.', 'К заданию'],
  ['lesson', '#practice55', 'Перейдите к практике',
    'После правила и примеров эта кнопка перенесёт вас к условию. Нажмите её, чтобы найти поле для ответа.', 'Показать поле'],
  ['lesson', '#draft', 'Поле для ответа',
    'В уроке вы напишете свой вариант здесь. Во время показа поле закрыто для ввода.', 'Как сверить'],
  ['lesson', '#compare', 'Сравните с образцом',
    'После попытки откройте пример и критерии. Текст вы оцениваете сами. Базье поможет найти причину ошибки и проверить себя на новом примере.', 'Завершить']
];

export function installTour(views) {
  // Ставим обработчик до маршрутизатора. Иначе при переходе «Назад»
  // возврат старых узлов может затереть уже открывшуюся страницу.
  let active = null;
  window.addEventListener('hashchange', () => active?.());
  document.addEventListener('click', event => {
    const trigger = event.target.closest?.('[data-tour]');
    if (!trigger || document.querySelector('.book-tour')) return;
    event.preventDefault();
    active = openTour(views, trigger, () => {active = null});
  });
}

function openTour(views, trigger, release) {
  const main = document.getElementById('main');
  const origin = document.createDocumentFragment();
  const page = document.body.dataset.page;
  const [x, y] = [window.scrollX, window.scrollY];
  const nav = [...document.querySelectorAll('[data-page-link]')].map(el => [el, el.getAttribute('aria-current')]);
  const rail = document.querySelector('.rail54');
  const offset = rail.scrollTop;
  const dialog = document.createElement('dialog');
  dialog.className = 'book-tour';
  dialog.setAttribute('aria-labelledby', 'tour-title');
  dialog.setAttribute('aria-describedby', 'tour-step tour-text');
  dialog.innerHTML = `
    <div class="tour-ring" aria-hidden="true"></div>
    <div class="tour-panel">
      <div class="tour-head">
        <span id="tour-step"></span><button type="button" class="quiet" data-tour-skip>Пропустить</button>
      </div>
      <div class="tour-copy" aria-live="polite" aria-atomic="true">
        <h2 id="tour-title"></h2><p id="tour-text"></p><span class="tour-reader"></span>
      </div>
      <div class="tour-foot">
        <button type="button" class="quiet" data-tour-back>Назад</button>
        <button type="button" class="primary" data-tour-next autofocus></button>
      </div>
    </div>`;
  const find = s => dialog.querySelector(s);
  const ring = find('.tour-ring'), panel = find('.tour-panel');
  const skip = find('[data-tour-skip]'), back = find('[data-tour-back]'), next = find('[data-tour-next]');
  const listeners = new AbortController();
  const options = {signal: listeners.signal, capture: true};
  let index = 0, current = 'origin', target;
  function display(name) {
    if (current === name) return;
    // Возвращаем именно прежние узлы вместе с полями и обработчиками.
    if (current === 'origin') origin.append(...main.childNodes);
    current = name;
    document.body.dataset.page = name === 'origin' ? page : name;
    for (const [link, saved] of nav) {
      const value = name === 'origin' ? saved : link.dataset.pageLink === (name === 'lesson' ? 'program' : name) ? 'page' : null;
      if (value) link.setAttribute('aria-current', value);
      else link.removeAttribute('aria-current');
    }
    if (name === 'origin') {
      main.replaceChildren(origin);
      window.scrollTo(x, y);
    } else views[name]();
  }
  function close() {
    release();
    listeners.abort();
    display('origin');
    dialog.close();
    dialog.remove();
    document.documentElement.classList.remove('tour-open');
    rail.scrollTop = offset;
    trigger.focus({preventScroll:true});
    window.scrollTo(x, y);
  }
  function place() {
    if (!dialog.open || !target) return;
    const h = dialog.clientHeight, w = dialog.clientWidth;
    const margin = 10, gap = 19;
    const rect = target.getBoundingClientRect();
    panel.style.maxHeight = Math.max(0, h - rect.height - 2 * margin - gap) + 'px';
    const card = panel.getBoundingClientRect();
    // На узком экране поиск закреплён у нижней кромки. Остальные
    // элементы подводим к окну вместе с контекстом и местом для подсказки.
    if (index === 0) {
      target.scrollIntoView({block:'nearest',inline:'nearest'});
    } else {
      const top = Math.max(margin, (h - card.height - rect.height - gap) * .45);
      window.scrollBy(0, Math.round(rect.top - top));
    }
    const r = target.getBoundingClientRect();
    const below = h - r.bottom - gap - margin;
    const above = r.top - gap - margin;
    const after = below >= card.height || below >= above;
    panel.style.maxHeight = Math.max(0, after ? below : above) + 'px';
    panel.style.top = (after ? r.bottom + gap : r.top - gap - panel.offsetHeight) + 'px';
    panel.style.left = Math.max(margin, Math.min(w - card.width - margin, r.left + (r.width - card.width) / 2)) + 'px';
    const left = Math.max(6, r.left), top = Math.max(6, r.top);
    ring.style.left = left + 'px';
    ring.style.top = top + 'px';
    ring.style.width = Math.min(w - 6, r.right) - left + 'px';
    ring.style.height = Math.min(h - 6, r.bottom) - top + 'px';
  }
  function show(n) {
    try { move(n) }
    catch (error) {
      close();
      document.getElementById('status').textContent = 'Не удалось открыть показ. Вы вернулись на свою страницу.';
      console.error(error);
    }
  }
  function move(n) {
    if (n >= steps.length) return close();
    index = Math.max(0, n);
    const [name, selector, title, text, action] = steps[index];
    display(name);
    target = [...document.querySelectorAll(selector)].find(el => el.getClientRects().length);
    if (!target) {
      close();
      document.getElementById('status').textContent = 'Не удалось показать этот шаг. Вы вернулись на свою страницу.';
      return;
    }
    dialog.dataset.step = index + 1;
    find('#tour-step').textContent = 'Шаг ' + (index + 1) + ' из ' + steps.length;
    find('#tour-title').textContent = title;
    find('#tour-text').textContent = text;
    // Фон модального диалога недоступен программе чтения с экрана.
    // Озвучиваем выделенный элемент, не заглядывая в поля ученика.
    find('.tour-reader').textContent = target.labels?.[0]?.textContent || target.innerText;
    find('.tour-copy').scrollTop = 0;
    back.hidden = index === 0;
    next.textContent = action;
    next.focus({preventScroll:true});
    place();
  }
  skip.onclick = close;
  back.onclick = () => show(index - 1);
  ring.onclick = next.onclick = () => show(index + 1);
  dialog.oncancel = e => {e.preventDefault();close()};
  dialog.onkeydown = e => {
    e.stopPropagation(); // В частности, не открывать обычный поиск по «/».
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Tab' && ((e.shiftKey && e.target === skip) || (!e.shiftKey && e.target === next))) {
      e.preventDefault();
      (e.shiftKey ? next : skip).focus();
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      show(index + (e.key === 'ArrowRight' ? 1 : -1));
    }
  };
  window.addEventListener('popstate', close, options);
  window.addEventListener('pagehide', close, options);
  window.addEventListener('resize', place, options);
  document.documentElement.classList.add('tour-open');
  document.body.append(dialog);
  dialog.showModal();
  show(0);
  document.fonts.ready.then(place);
  return dialog.open ? close : null;
}
