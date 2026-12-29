// Восемь непересекающихся серий длиной 3–5 уроков. В каждой достаточно
// поменять местами две кнопки среднего урока. Ответы в сохранённых работах
// и объяснения по-прежнему ссылаются на исходные индексы.
const swapWithFirst=new Map([
 ['ru.syntax.one-part-types.practice.01',3],
 ['ru.syntax.mixed-links.practice.03',1],
 ['ru.punctuation.homogeneous-double.practice.01',1],
 ['ru.punctuation.introductory-words.practice.choice.01',1],
 ['ru.punctuation.coordinate-marks.practice.r38.01',2],
 ['ru.lexicon.lexical-meaning.foundation.v4.exercise-1',1],
 ['ru.lexicon.register-connotation.foundation.practice.01',1],
 ['ru.speech-culture.numeral-norms.foundation.v4.exercise-1',2]
]);

// Позиция на экране → исходный индекс для answerOK, feedback и сохранения.
export function displayOrder(q){
 const order=q.options.map((_,i)=>i);
 const to=swapWithFirst.get(q.id);
 if(to!==undefined&&to<order.length)[order[0],order[to]]=[order[to],order[0]];
 return order;
}
