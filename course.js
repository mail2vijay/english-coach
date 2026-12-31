'use strict';
// CEFR course, level test, listening practice and progress. Uses the helpers from app.js.

const study = { level: null, answers: {}, drafts: {}, sample: '', result: null, listening: null, kind: LISTENING_KINDS[0], topic: '' };
const SKILLS = ['listening', 'reading', 'grammar', 'speaking', 'writing'];

const myLevel = () => data.cefr || 'A1';
const levelInfo = (id) => LEVELS.find((level) => level.id === id);
const unitKey = (level, index) => `${level}|${index}`;
const unitsDone = (level) => levelInfo(level).units.filter((_, i) => data.unitDone[unitKey(level, i)]).length;

function nextUnit() {
  const level = levelInfo(myLevel());
  const index = level.units.findIndex((_, i) => !data.unitDone[unitKey(level.id, i)]);
  return index < 0 ? null : { level: level.id, index, title: level.units[index].title };
}

function openUnit(level, index) {
  ui.unit = unitKey(level, index);
  go('unit');
}

const questionSchema = () => obj({ question: STR, options: arr(STR), answer: INT, why: STR });
const dialogueSchema = () => arr(obj({ speaker: STR, text: STR }));

// ---------- Listening ----------

// Reads a dialogue aloud, with a different voice for each speaker when possible.
function playLines(lines, speed) {
  const synth = window.speechSynthesis;
  if (!synth) return toast('This browser cannot speak. Please use Chrome.');
  stopVoice();
  const voices = synth.getVoices().filter((v) => v.lang.startsWith('en'));
  const first = voices.find((v) => v.name === data.settings.voice) || voices.find((v) => v.lang.replace('_', '-') === data.settings.accent);
  const ordered = first ? [first, ...voices.filter((v) => v !== first)] : voices;
  const speakers = [...new Set(lines.map((line) => line.speaker))];
  for (const line of lines) {
    const speaker = speakers.indexOf(line.speaker);
    const words = new SpeechSynthesisUtterance(line.text);
    if (ordered.length) words.voice = ordered[speaker % ordered.length];
    words.lang = words.voice ? words.voice.lang : data.settings.accent;
    words.pitch = speaker % 2 ? 1.15 : 1;
    words.rate = Number(data.settings.rate) * speed;
    synth.speak(words);
  }
}

function dictation(line, number) {
  const result = h('div');
  const input = h('input', { placeholder: 'Write what you hear' });
  return h('div', { class: 'item' },
    h('b', {}, `${number}. `),
    button('▶ Play', () => playLines([line], 0.9), 'small'),
    h('div', { class: 'row' }, input, button('Check', () => {
      if (!input.value.trim()) return toast('Write what you heard first.');
      const { words, score } = compareWords(line.text, input.value);
      addScore('listening', score);
      result.replaceChildren(h('div', { class: 'score' }, `${score}%`),
        h('div', {}, words.map((w) => h('span', { class: w.ok ? 'ok' : 'bad' }, `${w.word} `))),
        h('div', { class: 'muted' }, line.text));
    }, 'small')),
    result);
}

function listeningBlock({ dialogue, listening }) {
  const transcript = h('div');
  // Short lines are best for dictation.
  const lines = dialogue.filter((line) => line.text.split(' ').length >= 4).sort((a, b) => a.text.length - b.text.length).slice(0, 3);
  return [
    h('p', { class: 'muted' }, 'Listen two times before you look at the text.'),
    h('div', { class: 'row' },
      button('▶ Play', () => playLines(dialogue, 1), 'primary'),
      button('🐢 Slower', () => playLines(dialogue, 0.75)),
      button('⏹ Stop', stopVoice),
      button('Show the text', () => {
        transcript.replaceChildren(...dialogue.map((line) => h('p', {}, h('b', {}, `${line.speaker}: `), line.text)));
      })),
    transcript,
    h('h3', {}, 'Did you understand?'),
    quizList(listening, (score) => addScore('listening', score)),
    h('h3', {}, 'Dictation'),
    lines.map((line, i) => dictation(line, i + 1)),
  ];
}

function viewListen() {
  const topic = h('input', { placeholder: 'Topic (optional), for example: cricket, travel, office', maxlength: 100,   oninput: (e) => { study.topic = e.target.value; } });
    topic.value = study.topic;
    const item = study.listening;
  return [
    h('h1', {}, 'Listening'),
    h('div', { class: 'card' },
      h('div', { class: 'row' }, `Level ${myLevel()}`, select(LISTENING_KINDS.map((k) => [k, k]), study.kind, (v) => { study.kind = v; }), topic),
      button('🎧 New listening', (e) => busy(e, async () => {
        study.listening = await ai(
          `Write a listening exercise at CEFR level ${myLevel()} with natural spoken English. dialogue: 8 to 14 lines; for a story, news or lecture use one speaker. ` +
          'listening: 5 questions about meaning and detail, each with 3 options; answer is the position of the right option, starting at 0.',
          `Type: ${study.kind}. Topic: ${study.topic.trim() || 'any interesting everyday topic'}.`,
          obj({ title: STR, dialogue: dialogueSchema(), listening: arr(questionSchema()) }),
        );
        refresh('listen');
      }), 'primary')),
    item && h('div', { class: 'card' }, h('h2', {}, item.title), listeningBlock(item)),
  ];
}

// ---------- Units ----------

async function makeUnit(level, info, key) {
  data.units[key] = await ai(
    `Create a complete lesson at CEFR level ${level}. Keep every part suitable for this level.
dialogue: 8 to 12 natural spoken lines between two people.
listening: 4 questions about the dialogue. reading: a text of 100 to 250 words, longer for higher levels. reading_questions: 4 questions about the text.
grammar: clear explanation with the sentence pattern, and 5 examples. grammar_quiz: 5 questions.
words: 8 useful words or phrases for this topic. speak: 4 sentences to say aloud.
writing_task: one writing task. speaking_role: who the teacher plays in a conversation about this topic. speaking_opener: the teacher's first question.
Every question has 3 options; answer is the position of the right option, starting at 0. why: a short reason.`,
    `Unit: ${info.title}. Goal: ${info.goal} Grammar focus: ${info.grammar}.`,
    obj({
      dialogue: dialogueSchema(), listening: arr(questionSchema()), reading: obj({ title: STR, text: STR }), reading_questions: arr(questionSchema()),
      grammar: obj({ explanation: STR, explanation_hindi: STR, examples: arr(STR) }), grammar_quiz: arr(questionSchema()),
      words: arr(obj({ word: STR, meaning: STR, hindi: STR, example: STR })), speak: arr(STR),
      writing_task: STR, speaking_role: STR, speaking_opener: STR,
    }),
    true,
  );
  save();
}

// A text where every word can be tapped to see its meaning.
function readingText(text) {
  const box = h('div');
  const explain = async (word) => {
    box.replaceChildren(h('div', { class: 'note' }, `Looking up "${word}"…`));
    try {
      const found = await ai('Explain the word as it is used in this text. meaning: simple English. hindi: the meaning in Hindi. example: one new sentence.',
        `Word: ${word}\nText: ${text}`, obj({ meaning: STR, hindi: STR, example: STR }));
      box.replaceChildren(h('div', { class: 'note' },
        h('b', {}, word), ' ', speakerButton(word), ' — ', found.meaning, hindi(found.hindi), h('i', {}, found.example), ' ',
        saveWordButton({ word, ...found })));
    } catch (error) {
      box.replaceChildren();
      toast(error.message);
    }
  };
  return [
    h('p', { class: 'muted' }, 'Tap any word to see its meaning.'),
    h('p', { class: 'reading' }, text.split(/(\p{L}[\p{L}'’-]*)/u).map((part, i) => (i % 2
      ? h('button', { type: 'button', class: 'word', onclick: () => explain(part) }, part)
      : part))),
    box,
  ];
}

function viewUnit() {
  const [level, number] = (ui.unit || unitKey(myLevel(), 0)).split('|');
  const index = Number(number);
  const info = levelInfo(level).units[index];
  const key = unitKey(level, index);
  const content = data.units[key];
  const head = [h('div', { class: 'muted' }, `${level} · Unit ${index + 1}`), h('h1', {}, info.title), h('p', {}, `🎯 ${info.goal}`)];
  const create = (label, cls) => button(label, (e) => busy(e, async () => {
    await makeUnit(level, info, key);
    refresh('unit');
  }), cls);
  if (!content) return [head, h('p', {}, 'This unit is not created yet. It can take up to two minutes.'), create('✨ Create unit', 'primary')];
  const step = (title, ...body) => h('div', { class: 'card' }, h('h2', {}, title), body);
  return [
    head,
    step('1. Listen', listeningBlock(content)),
    step('2. Read', h('h3', {}, content.reading.title), readingText(content.reading.text),
      quizList(content.reading_questions, (score) => addScore('reading', score))),
    step(`3. Grammar: ${info.grammar}`, h('p', { class: 'pre' }, content.grammar.explanation), hindi(content.grammar.explanation_hindi),
      h('ul', {}, content.grammar.examples.map((x) => h('li', {}, x, ' ', speakerButton(x)))),
      quizList(content.grammar_quiz, (score) => addScore('grammar', score))),
    step('4. Words', content.words.map((w) => h('div', { class: 'item' },
      h('b', {}, w.word), ' ', speakerButton(w.word), ' — ', w.meaning, hindi(w.hindi), h('i', {}, w.example), ' ', saveWordButton(w)))),
    step('5. Speak', content.speak.map((s) => h('div', { class: 'item' }, h('div', {}, s), sayIt(s))),
      button('🗣️ Talk about this with Asha', () => startChat({ title: info.title, role: `${content.speaking_role} Use CEFR ${level} English.`, opener: content.speaking_opener }), 'primary')),
    step('6. Write', writingExercise(key, content.writing_task)),
    h('div', { class: 'row' },
      button(data.unitDone[key] ? '✔ Unit done' : 'Mark unit as done', () => {
        data.unitDone[key] = !data.unitDone[key];
        save();
        refresh('unit');
      }, data.unitDone[key] ? '' : 'primary'),
      index + 1 < levelInfo(level).units.length && button('Next unit ➤', () => openUnit(level, index + 1)),
      create('↻ Write again', '')),
  ];
}

function writingExercise(key, task) {
  const output = h('div');
  const input = h('textarea', { rows: 6, maxlength: 4000, placeholder: 'Write your answer here…',   oninput: (e) => { study.drafts[key] = e.target.value; } });
    input.value = study.drafts[key] || '';
  return [
    h('p', {}, task),
    h('p', { class: 'muted' }, 'Do not write private or office information.'),
    input,
    button('Check my writing', (e) => busy(e, async () => {
      if (!input.value.trim()) throw new Error('Write something first.');
      output.replaceChildren(writingReport(await checkWriting(input.value, task)));
    }), 'primary'),
    output,
  ];
}

// ---------- My course ----------

function viewPath() {
  study.level ||= myLevel();
  const level = levelInfo(study.level);
  const done = unitsDone(level.id);
  const result = study.result;
  return [
    h('h1', {}, 'My course'),
    h('div', { class: 'card' },
      h('h2', {}, data.cefr ? `Your level: ${data.cefr} · ${levelInfo(data.cefr).name}` : 'Find your level first'),
      h('p', {}, 'The levels follow the international CEFR scale, from A1 (beginner) to C2 (near-native).'),
      button(data.cefr ? 'Take the level test again' : 'Take the level test (10 minutes)', () => {
        study.answers = {};
        study.sample = '';
        study.result = null;
        go('test');
      }, 'primary'),
      result && h('div', { class: 'note' },
        h('div', {}, result.scores.map((score, i) => `${LEVELS[i].id}: ${score}/4`).join(' · ')),
        result.writing && h('div', {}, `Writing sample: about ${result.writing.level}. ${result.writing.feedback}`),
        result.writing && hindi(result.writing.feedback_hindi),
        h('div', { class: 'muted' }, 'This is an estimate, not an official certificate such as IELTS or Cambridge.'))),
    h('div', { class: 'card' },
      LEVELS.map((item) => button(`${item.id} ${item.name}`, () => {
        study.level = item.id;
        refresh('path');
      }, item === level ? 'choice primary' : 'choice'))),
    h('div', { class: 'card' },
      h('h2', {}, `${level.id} · ${level.name}`), h('p', {}, level.goal),
      h('progress', { max: level.units.length, value: done }),
      h('div', { class: 'muted' }, `${done} of ${level.units.length} units done`),
      level.units.map((u, i) => h('button', { type: 'button', class: 'topic', onclick: () => openUnit(level.id, i) },
        h('span', {}, `${i + 1}. ${u.title}`),
        h('span', {}, data.unitDone[unitKey(level.id, i)] ? '✅' : data.units[unitKey(level.id, i)] ? '📄' : '›'))),
      done === level.units.length && h('p', { class: 'note' }, 'All units are done. 🎉 Take the level test again to move up.')),
  ];
}

// ---------- Level test ----------

async function finishTest() {
  const scores = PLACEMENT.map((questions, l) => questions.filter((item, i) => study.answers[`${l}-${i}`] === item.answer).length);
  let writing = null;
  if (study.sample.trim()) {
    writing = await ai(
      'Judge the CEFR level (A1 to C2) of this writing sample. feedback: one or two sentences on what to improve.',
      study.sample,
      obj({ level: STR, feedback: STR, feedback_hindi: STR }),
    );
  }
  data.cefr = placementLevel(scores);
  data.settings.level = { A: 'Beginner', B: 'Intermediate', C: 'Advanced' }[data.cefr[0]];
  save();
  study.level = data.cefr;
  study.result = { scores, writing };
  go('path');
}

function viewTest() {
  const sample = h('textarea', { rows: 5, maxlength: 2000, placeholder: 'Optional: write 3 to 8 sentences about your work or your day.',   oninput: (e) => { study.sample = e.target.value; } });
    sample.value = study.sample;
  return [
    h('h1', {}, 'Level test'),
    h('p', {}, 'Answer what you can. If you do not know, leave it empty. Do not use help.'),
    hindi('जो आता है वही उत्तर दें। न आए तो खाली छोड़ दें।'),
    PLACEMENT.map((questions, l) => h('div', { class: 'card' }, questions.map((item, i) => {
      const name = `${l}-${i}`;
      return h('fieldset', {},
        h('legend', {}, `${l * 4 + i + 1}. ${item.question}`),
        item.say && button('▶ Listen', () => playLines([{ speaker: 'A', text: item.say }], 1), 'small'),
        item.options.map((option, n) => h('label', {},
          h('input', { type: 'radio', name, checked: study.answers[name] === n, onchange: () => { study.answers[name] = n; } }), ` ${option}`)));
    }))),
    h('div', { class: 'card' }, h('h2', {}, 'Writing sample'), sample),
    button('Show my level', (e) => busy(e, async () => {
      if (!Object.keys(study.answers).length) throw new Error('Answer some questions first.');
      await finishTest();
    }), 'primary'),
  ];
}

// ---------- Progress ----------

function downloadBackup() {
  const link = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' })), download: `english-coach-backup-${dayKey()}.json` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

async function restoreBackup(file) {
  let saved;
  try {
    saved = JSON.parse(await file.text());
  } catch {
    saved = null;
  }
  if (!saved?.settings) return toast('This is not an English Coach backup file.');
  if (!confirm('Replace your current progress with this backup?')) return;
  localStorage.setItem(STORE, JSON.stringify(saved));
  location.reload();
}

function viewProgress() {
  const weak = weakAreas(data.mistakes);
  const days = Array.from({ length: 14 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (13 - i));
    const day = data.stats[dayKey(date)] || {};
    return { date, total: (day.sentences || 0) + (day.repeats || 0) };
  });
  const most = Math.max(1, ...days.map((d) => d.total));
  const bar = (label, max, value, text) => h('div', { class: 'bar' }, h('span', {}, label), h('progress', { max, value }), h('span', { class: 'muted' }, text));
  const file = h('input', { type: 'file', accept: '.json', onchange: (e) => e.target.files[0] && restoreBackup(e.target.files[0]) });
  return [
    h('h1', {}, 'My progress'),
    h('div', { class: 'card' }, h('h2', {}, 'Course'),
      LEVELS.map((level) => bar(level.id, level.units.length, unitsDone(level.id), `${unitsDone(level.id)}/${level.units.length}`))),
    h('div', { class: 'card' }, h('h2', {}, 'Skills'),
      SKILLS.map((skill) => {
        const scores = data.scores[skill] || [];
        return bar(skill[0].toUpperCase() + skill.slice(1), 100, average(scores), scores.length ? `${average(scores)}%` : 'no score yet');
      }),
      h('p', { class: 'muted' }, 'Average of your last 20 results in each skill.')),
    h('div', { class: 'card' }, h('h2', {}, 'Weak areas'),
      !weak.length && h('p', { class: 'muted' }, 'Talk or write more, and your weak areas will appear here.'),
      weak.map(([category, total]) => h('div', { class: 'item row' },
        h('b', {}, category), h('span', { class: 'muted' }, `${total} mistakes`), h('span', { class: 'grow' }),
        button('Practise', (e) => busy(e, async () => {
          await makeGrammar(MISTAKE_TOPICS[category]);
          go('grammar');
        }), 'small')))),
    h('div', { class: 'card' }, h('h2', {}, 'Last 14 days'),
      days.map((d) => bar(d.date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), most, d.total, String(d.total)))),
    h('div', { class: 'card' }, h('h2', {}, 'Backup'),
      h('p', {}, 'Your progress is saved only in this browser. Download a backup every week. Your key is not included.'),
      h('div', { class: 'row' }, button('⬇ Download backup', downloadBackup, 'primary')),
      h('label', {}, 'Restore from a backup file ', file)),
  ];
}
