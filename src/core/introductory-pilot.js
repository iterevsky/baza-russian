// One editorial pilot for 07.08. Explicit semantic markup, no new score or saved state.
export function introductoryPilotView() {
 return `<section class="intro-pilot" aria-labelledby="intro-pilot-title">
 <h3 id="intro-pilot-title">Одинаковое слово, две роли</h3>
 <p>Где «кажется» можно заменить на «вероятно», не меняя смысла? В одном примере мы предполагаем, в другом описываем впечатление. В строках ниже запятые намеренно пропущены.</p>
 <ol class="intro-pilot-prompt">
  <li>Он кажется устал.</li>
  <li>Он кажется усталым.</li>
 </ol>
 <details class="intro-pilot-reveal">
  <summary>Показать, что меняется</summary>
  <div class="intro-pilot-grid">
   <section class="intro-pilot-card" aria-label="Первый пример: предположение">
    <h4>1. Предположение</h4>
    <p class="intro-pilot-sentence"><span class="intro-pilot-subject">Он</span><span class="intro-pilot-aside">, кажется,</span> <span class="intro-pilot-predicate">устал</span>.</p>
    <dl><dt>Основа</dt><dd>он устал</dd><dt>«Кажется»</dt><dd>вводное слово: показывает неуверенность.</dd><dt>Знак</dt><dd>две запятые вокруг вводного слова.</dd></dl>
   </section>
   <section class="intro-pilot-card" aria-label="Второй пример: впечатление">
    <h4>2. Впечатление</h4>
    <p class="intro-pilot-sentence"><span class="intro-pilot-subject">Он</span> <span class="intro-pilot-predicate">кажется усталым</span>.</p>
    <dl><dt>Основа</dt><dd>он кажется усталым</dd><dt>«Кажется»</dt><dd>часть сказуемого «кажется усталым».</dd><dt>Знак</dt><dd>запятых нет.</dd></dl>
   </section>
  </div>
  <p class="intro-pilot-key">Одна черта — подлежащее, две — сказуемое. Пунктиром отмечено вводное слово.</p>
  <p><strong>Почему не оба?</strong> «Он, вероятно, устал» сохраняет смысл. А «Он вероятно усталым» не складывается: «вероятно» не связывает «он» и «усталым». Эту работу во второй фразе выполняет «кажется».</p>
  <p>Возможность убрать слово — только подсказка. Из «Он устал вчера» тоже можно убрать «вчера», но оно отвечает на вопрос «когда?» и не является вводным.</p>
 </details>
 </section>`;
}
