const labels = {
 compare: ['Сравните примеры', 'Что меняет результат?'],
 sequence: ['Разберите по шагам', 'Что даёт каждый шаг?'],
 decision: ['Найдите развилку', 'По какому признаку выбирать?']
};

function markFocus(text, focus, esc) {
 const i = text.indexOf(focus);
 if (!focus || i < 0) return esc(text);
 return esc(text.slice(0, i)) + '<mark class="lesson-lens-focus">' + esc(focus) + '</mark>' + esc(text.slice(i + focus.length));
}

export function visualExampleView(example, esc) {
 if (!example) return '';
 const [title, detail] = labels[example.kind];
 const cases = example.variants.map(({text,focus,reason}) =>
  '<li class="lesson-lens-card"><p class="lesson-lens-sample">' + markFocus(text, focus, esc) + '</p><p>' + esc(reason) + '</p></li>'
 ).join('');
 return `<section class="lesson-lens" aria-labelledby="visual-example">
 <h2 id="visual-example">${title}</h2>
 <p>${esc(example.prompt)}</p>
 <details class="lesson-lens-explainer">
 <summary>${detail}</summary>
 <ol class="lesson-lens-cases lesson-lens-${example.kind}">${cases}</ol>
 </details>
 <section class="lesson-lens-transfer" aria-labelledby="visual-transfer">
 <h3 id="visual-transfer">Попробуйте на другом примере</h3>
 <p>${esc(example.check.question)}</p>
 <details><summary>Сверить ответ</summary><p>${esc(example.check.answer)}</p></details>
 </section>
 </section>`;
}
