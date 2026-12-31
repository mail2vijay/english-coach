'use strict';

const STORE = 'englishCoach';
const DEFAULTS = {
  settings: { level: 'Beginner', accent: 'en-IN', voice: '', rate: 0.9, hindi: true, autoSpeak: true, autoSend: true, handsFree: false, techLevel: 'Intermediate', techKnows: '' },
  mode: 'english',
  words: [],
  mistakes: [],
  chats: [],
  routines: [],
  stats: {},
  lessons: {},
  done: {},
  designs: [],
  courses: [],
  techChat: { title: 'Ask the tutor', role: 'Answer any technical question.', messages: [] },
  cefr: '',
  units: {},
  unitDone: {},
  scores: {},
};
const MAX_CHATS = 100;
const TABS = [
  ['home', 'Home', 'घर'],
  ['path', 'My course', 'मेरा कोर्स'],
  ['talk', 'Talk', 'बात करें'],
  ['listen', 'Listening', 'सुनना'],
  ['history', 'History', 'पुरानी बातें'],
  ['situations', 'Situations', 'परिस्थितियाँ'],
  ['routines', 'Routines', 'रोज़ के काम'],
  ['book', 'My book', 'मेरी किताब'],
  ['words', 'Words', 'शब्द'],
  ['speak', 'Repeat', 'दोहराएँ'],
  ['grammar', 'Grammar', 'व्याकरण'],
  ['writing', 'Writing', 'लिखना'],
  ['mistakes', 'My mistakes', 'गलतियाँ'],
  ['progress', 'Progress', 'प्रगति'],
  ['settings', 'Settings', 'सेटिंग'],
];

let data = loadData();
let tab = data.mode === 'tech' ? 'techhome' : 'home';
let hasKey = false;
let bookUrl = '';
let chat = newChat(FREE_TALK);
let mic = null;

// What each screen is showing now, so it stays when the learner changes tabs.
const ui = {
  draft: '', word: '', wordCard: null, pack: [], packCategory: 0, packType: WORD_TYPES[0], review: null,
  speakCategory: 0, speakIndex: 0, speakExtra: {}, lesson: null, writing: '', writingResult: null, routine: 0, bookLine: '', newTitle: '', newSteps: '', unit: null,
};

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE)) || {};
    // A reply that was still loading when the app closed will never arrive.
    saved.chats?.forEach((c) => { c.waiting = false; });
    return { ...structuredClone(DEFAULTS), ...saved, settings: { ...DEFAULTS.settings, ...saved.settings } };
  } catch {
    return structuredClone(DEFAULTS);
  }
}

function save() {
  localStorage.setItem(STORE, JSON.stringify(data));
}

function count(kind) {
  const day = (data.stats[dayKey()] ||= { sentences: 0, repeats: 0, words: 0 });
  day[kind]++;
  save();
}

function addScore(skill, value) {
  data.scores[skill] = keepLast(data.scores[skill], value);
  save();
}

// ---------- Screen helpers ----------

function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else if (value === true) node.setAttribute(name, '');
    else if (value !== false && value != null) node.setAttribute(name, value);
  }
  node.append(...children.flat(Infinity).filter((c) => c != null && c !== false));
  return node;
}

const button = (label, onclick, cls = '') => h('button', { type: 'button', class: cls, onclick }, label);
const speakerButton = (text) => h('button', { type: 'button', class: 'small', title: 'Listen', onclick: () => speak(text) }, '🔊');
// The Tech area is English only.
const hindi = (text) => (data.settings.hindi && data.mode !== 'tech' && text ? h('div', { class: 'hindi', lang: 'hi' }, text) : null);
const list = (items) => h('ul', {}, items.map((item) => h('li', {}, item)));
const select = (options, selected, onchange) =>
  h('select', { onchange: (e) => onchange(e.target.value) },
    options.map(([value, label]) => h('option', { value, selected: String(value) === String(selected) }, label)));

function toast(message) {
  const box = document.getElementById('toast');
  box.textContent = message;
  box.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => box.classList.remove('show'), 5000);
}

// Disables the button while working and shows problems as a message.
async function busy(event, work) {
  const target = event?.currentTarget;
  const label = target?.textContent;
  if (target) {
    target.disabled = true;
    target.textContent = '⏳ Please wait…';
  }
  try {
    await work();
  } catch (error) {
    toast(error.message);
  } finally {
    if (target) {
      target.disabled = false;
      target.textContent = label;
    }
  }
}

// ---------- AI ----------

async function api(path, body) {
  if (HOSTED) return phoneApi(path, body);
  let response;
  try {
    response = await fetch(path, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new Error('The app is not running. Open start.bat again.');
  }
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Something went wrong.');
  return result;
}

const STR = { type: 'string' };
const BOOL = { type: 'boolean' };
const INT = { type: 'integer' };
const arr = (items) => ({ type: 'array', items });
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties) });

function teacher() {
  const level = data.cefr ? ` (CEFR ${data.cefr})` : '';
  return `You are Asha, a kind and patient English teacher for an adult whose first language is Hindi. ` +
    `The learner's level is ${data.settings.level}${level}. Use simple, clear English suited to this level. ` +
    `Write Hindi only in fields named hindi or ending in _hindi, using Devanagari script.`;
}

async function ai(task, prompt, schema) {
  return (await api('/api/ai', { system: `${teacher()}\n${task}`, prompt, schema })).reply;
}

// ---------- Voice ----------

function stopVoice() {
  if (mic) mic.cancel();
  window.speechSynthesis?.cancel();
}

function speak(text, onEnd) {
  const synth = window.speechSynthesis;
  if (!synth) return toast('This browser cannot speak. Please use Chrome.');
  synth.cancel();
  const voices = synth.getVoices();
  // Android writes "en_IN" instead of "en-IN".
  const voice = voices.find((v) => v.name === data.settings.voice) || voices.find((v) => v.lang.replace('_', '-') === data.settings.accent);
  // Chrome stops long speech, so speak one sentence at a time.
  const parts = text.match(/[^.!?]+[.!?]*/g) || [text];
  parts.forEach((part, i) => {
    const line = new SpeechSynthesisUtterance(part.trim());
    if (voice) line.voice = voice;
    line.lang = voice ? voice.lang : data.settings.accent;
    line.rate = Number(data.settings.rate);
    if (i === parts.length - 1 && onEnd) line.onend = onEnd;
    synth.speak(line);
  });
}

// Starts the microphone. A second click on the same button stops it.
function listen(target, lang, onDone, onText) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return toast('Voice input needs Google Chrome. You can still type.');
  if (mic) {
    const same = mic.target === target;
    mic.stop();
    if (same) return;
    mic.cancel();
  }
  window.speechSynthesis?.cancel();
  const recognition = new Recognition();
  recognition.lang = lang;
  recognition.continuous = true;
  recognition.interimResults = true;
  let heard = '';
  let cancelled = false;
  const label = target.textContent;
  const session = {
    target,
    stop: () => recognition.stop(),
    cancel: () => {
      cancelled = true;
      recognition.abort();
      finish();
    },
  };
  function finish() {
    target.textContent = label;
    target.classList.remove('recording');
    if (mic === session) mic = null;
  }
  recognition.onresult = (event) => {
    const parts = Array.from(event.results, (r) => r[0].transcript.trim());
    heard = /Android/i.test(navigator.userAgent) ? joinHeard(parts) : parts.join(' ');
    onText?.(heard);
  };
  recognition.onerror = (event) => {
    const messages = {
      'not-allowed': 'Please allow the microphone (icon near the address bar).',
      'no-speech': 'I did not hear you. Please try again.',
      'audio-capture': 'No microphone found.',
      network: 'The voice service is not reachable. Use Chrome, or type instead.',
    };
    if (event.error !== 'aborted') toast(messages[event.error] || `Microphone problem: ${event.error}`);
  };
  recognition.onend = () => {
    finish();
    if (!cancelled && heard) onDone(heard);
  };
  mic = session;
  target.textContent = '⏹ Stop';
  target.classList.add('recording');
  recognition.start();
}

// A "say this sentence" exercise with a score.
function sayIt(sentence) {
  const result = h('div', { class: 'result' });
  const mine = button('🎤 Say it', () => listen(mine, data.settings.accent, (said) => {
    const { words, score } = compareWords(sentence, said);
    count('repeats');
    addScore('speaking', score);
    result.replaceChildren(
      h('div', { class: 'score' }, `${score}% — ${score >= 90 ? 'Excellent! 🎉' : score >= 60 ? 'Good. Try the red words again.' : 'Listen and try again.'}`),
      h('div', {}, words.map((w) => h('span', { class: w.ok ? 'ok' : 'bad' }, `${w.word} `))),
      h('div', { class: 'muted' }, `I heard: ${said}`),
    );
  }), 'small');
  return h('div', {}, speakerButton(sentence), ' ', mine, result);
}

// ---------- Home ----------

function viewHome() {
  const today = data.stats[dayKey()] || { sentences: 0, repeats: 0, words: 0 };
  const due = dueWords().length;
  const stat = (number, label) => h('div', { class: 'stat' }, h('b', {}, String(number)), label);
  const upcoming = data.cefr && nextUnit();
  const step = (name, label, target) => h('button', { type: 'button', class: 'tile', onclick: () => go(target) }, icon(name), label);
  return [
    h('section', { class: 'hero' },
      h('h1', {}, 'Welcome!'),
      hindi('आपका स्वागत है'),
      h('p', {}, 'Making mistakes is how you learn. Speak without fear.'),
      hindi('गलती करना सीखने का हिस्सा है। बिना डरे बोलिए।'),
      h('div', { class: 'row' },
        button([icon('talk'), 'Start talking'], () => go('talk')),
        button([icon('situations'), 'Choose a situation'], () => go('situations'), 'ghost'))),
    !hasKey && h('div', { class: 'card warn' },
      h('b', {}, 'One step first: add your free AI key. '),
      button('Open Settings', () => go('settings')),
      hindi('पहले Settings में अपनी मुफ़्त AI key डालें। Repeat वाला अभ्यास बिना key के भी चलता है।')),
    h('div', { class: 'card row' },
      h('div', { class: 'grow' },
        h('h2', {}, data.cefr ? `Your level: ${data.cefr}` : 'Start your course'),
        h('div', {}, upcoming ? `Next unit: ${upcoming.title}` : data.cefr ? 'All units of this level are done.' : 'Take a short test to find your level.')),
      upcoming
        ? button('Continue ➤', () => openUnit(upcoming.level, upcoming.index), 'primary')
        : button('My course ➤', () => go('path'), 'primary')),
    h('div', { class: 'stats' },
      stat(streak(data.stats), '🔥 days in a row'),
      stat(today.sentences, 'sentences today'),
      stat(today.repeats, 'repeats today'),
      stat(data.words.length, 'saved words'),
      stat(data.mistakes.length, 'mistakes to practise')),
    h('h2', {}, 'Today\'s 20-minute plan'),
    h('div', { class: 'plan' },
      step('talk', 'Talk with Asha for 10 minutes', 'talk'),
      step('speak', 'Repeat 5 sentences aloud', 'speak'),
      step('words', due ? `Review ${due} words` : 'Learn 5 new words', 'words'),
      step('mistakes', 'Practise your old mistakes', 'mistakes')),
  ];
}

// ---------- Talk ----------

function newChat(scenario) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return { id, scenario, messages: [{ who: 'teacher', text: scenario.opener }], waiting: false, report: null };
}

// Adds the talk to History, newest first.
function keepChat(current) {
  if (current.deleted) return;
  current.updated = new Date().toISOString();
  data.chats = [current, ...data.chats.filter((c) => c.id !== current.id)].slice(0, MAX_CHATS);
  save();
}

function openChat(saved) {
  chat = saved;
  go('talk');
}

function deleteChat(saved) {
  saved.deleted = true;
  data.chats = data.chats.filter((c) => c.id !== saved.id);
  if (chat.id === saved.id) chat = newChat(FREE_TALK);
  save();
}

function startChat(scenario) {
  chat = newChat(scenario);
  go('talk');
  if (data.settings.autoSpeak) speak(scenario.opener);
}

function transcript(messages, limit) {
  return messages.slice(-limit).map((m) => `${m.who === 'me' ? 'Learner' : 'Teacher'}: ${m.text}`).join('\n');
}

const CATEGORY = { type: 'string', enum: ['tenses', 'articles', 'prepositions', 'word choice', 'word order', 'plural or singular', 'subject-verb agreement', 'other', 'none'] };
const TALK_SCHEMA = obj({ reply: STR, is_correct: BOOL, corrected: STR, category: CATEGORY, explanation: STR, explanation_hindi: STR, better_way: STR });

function addMistakes(entries) {
  data.mistakes = [...entries, ...data.mistakes].slice(0, 200);
  save();
}

async function sendMessage(text) {
  const current = chat;
  text = text.trim();
  if (!text || current.waiting) return;
  const message = { who: 'me', text };
  current.messages.push(message);
  current.waiting = true;
  ui.draft = '';
  refresh('talk');
  try {
    const answer = await ai(
      `Role-play this situation: ${current.scenario.role}
reply: stay in your role, 1 to 3 short sentences, and end with one question so the learner keeps talking. If the learner asks about English, answer it.
Check only the learner's LAST message.
is_correct: true if it is grammatical and natural. Ignore capital letters and punctuation, because the text may come from voice typing.
corrected: the full corrected sentence with the same meaning.
category: the main kind of mistake, or none if correct.
If the message is in Hindi or mixed Hindi, set is_correct to false and put the English way to say it in corrected.
explanation and explanation_hindi: a short reason for the correction, empty if correct.
better_way: how a fluent speaker would say it, empty if already natural.`,
      `${transcript(current.messages, 16)}\n\nAnswer the learner's last message.`,
      TALK_SCHEMA,
    );
    message.check = answer;
    current.messages.push({ who: 'teacher', text: answer.reply });
    keepChat(current);
    count('sentences');
    if (!answer.is_correct && answer.corrected) {
      addMistakes([{ wrong: text, right: answer.corrected, why: answer.explanation, why_hindi: answer.explanation_hindi, category: answer.category }]);
    }
    if (chat === current && tab === 'talk' && data.settings.autoSpeak) {
      speak(answer.reply, () => {
        const micButton = document.getElementById('mic');
        if (data.settings.handsFree && chat === current && tab === 'talk' && micButton && !mic) micButton.click();
      });
    }
  } catch (error) {
    // Put the text back so the learner can send it again.
    current.messages.splice(current.messages.indexOf(message), 1);
    save();
    if (chat === current) ui.draft = text;
    toast(error.message);
  } finally {
    current.waiting = false;
    if (chat === current) refresh('talk');
  }
}

function correction(check) {
  if (check.is_correct && !check.better_way) return h('div', { class: 'fix good' }, '✅ Perfect sentence!');
  return h('div', { class: check.is_correct ? 'fix good' : 'fix' },
    !check.is_correct && h('div', {}, '✏️ Say: ', h('b', {}, check.corrected)),
    check.explanation && h('div', {}, check.explanation),
    hindi(check.explanation_hindi),
    check.better_way && h('div', {}, '⭐ More natural: ', h('b', {}, check.better_way)),
    sayIt(check.is_correct ? check.better_way : check.corrected));
}

function viewTalk() {
  const input = h('textarea', {
    rows: 2,
    placeholder: 'Type here, or press the microphone and speak…',
    oninput: (e) => { ui.draft = e.target.value; },
    onkeydown: (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage(input.value);
      }
    },
  });
  input.value = ui.draft;
  const voice = (target, lang) => listen(target, lang,
    (said) => (data.settings.autoSend ? sendMessage(said) : (ui.draft = input.value = said)),
    (partial) => { input.value = partial; });
  const micButton = button('🎤 Speak English', () => voice(micButton, data.settings.accent), 'primary');
  micButton.id = 'mic';
  const hindiButton = button('🎤 हिंदी में बोलें', () => voice(hindiButton, 'hi-IN'));

  return [
    h('div', { class: 'row' },
      h('h1', {}, chat.scenario.title),
      h('span', { class: 'grow' }),
      button('New talk', () => startChat(chat.scenario)),
      button('📋 My report', (e) => busy(e, makeReport))),
    h('div', { class: 'chat' },
      chat.messages.map((m) => h('div', { class: `bubble ${m.who}` },
        h('div', { class: 'text' }, m.text, ' ', m.who === 'teacher' && speakerButton(m.text)),
        m.check && correction(m.check))),
      chat.waiting && h('div', { class: 'bubble teacher typing', role: 'status', 'aria-label': 'Asha is thinking' },
        h('span'), h('span'), h('span'))),
    chat.report && h('div', { class: 'card' },
      h('h2', {}, `Your report: ${chat.report.score}/10`),
      h('h3', {}, 'You did well'), list(chat.report.good),
      h('h3', {}, 'Practise next'), list(chat.report.improve),
      hindi(chat.report.tip_hindi)),
    h('div', { class: 'composer' }, input,
      h('div', { class: 'row' }, micButton, hindiButton, button('Send ➤', () => sendMessage(input.value), 'primary'))),
  ];
}

async function makeReport() {
  const current = chat;
  if (!current.messages.some((m) => m.who === 'me')) throw new Error('Talk a little first, then ask for the report.');
  current.report = await ai(
    'Review how the learner spoke in this conversation. score is from 1 to 10. good and improve: 2 or 3 short points each. tip_hindi: one helpful tip.',
    transcript(current.messages, 40),
    obj({ score: INT, good: arr(STR), improve: arr(STR), tip_hindi: STR }),
  );
  keepChat(current);
  if (chat === current) refresh('talk');
}

// ---------- History ----------

function viewHistory() {
  return [
    h('h1', {}, 'My old talks'),
    !data.chats.length && h('p', {}, 'No talks yet. Each talk is saved here after Asha replies.'),
    data.chats.map((c) => {
      const mine = c.messages.filter((m) => m.who === 'me');
      return h('div', { class: 'card' },
        h('h2', {}, c.scenario.title),
        h('div', { class: 'muted' },
          `${new Date(c.updated).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })} · you said ${mine.length} ${mine.length === 1 ? 'sentence' : 'sentences'}${c.report ? ` · report ${c.report.score}/10` : ''}`),
        mine.length > 0 && h('p', {}, `“${mine[0].text.slice(0, 120)}”`),
        h('div', { class: 'row' },
          button('Open and continue', () => openChat(c), 'primary'),
          button('Delete', () => {
            if (!confirm('Delete this talk?')) return;
            deleteChat(c);
            refresh('history');
          })));
    }),
  ];
}

// ---------- Situations ----------

function viewSituations() {
  const custom = h('input', { placeholder: 'Any topic, for example: buying a car, a wedding, cloud computing' });
  return [
    h('h1', {}, 'Choose a situation'),
    h('div', { class: 'card row' }, custom, button('Start my topic', () => {
      const topic = custom.value.trim();
      if (!topic) return toast('Write a topic first.');
      startChat({ title: topic, role: `A realistic conversation about: ${topic}`, opener: `Let us talk about ${topic}. What would you like to say first?` });
    }, 'primary')),
    h('div', { class: 'grid' }, CATEGORIES.map((c) => h('div', { class: 'card' },
      h('h2', {}, `${c.icon} ${c.name}`), hindi(c.hindi),
      c.scenes.map((s) => button(s.title, () => startChat(s), 'choice'))))),
  ];
}

// ---------- Routines ----------

function viewRoutines() {
  const all = [...ROUTINES, ...data.routines];
  const current = all[ui.routine] || all[0];
  const words = ROUTINE_WORDS[current.title] || [];
  const mine = data.routines.includes(current);
  return [
    h('h1', {}, 'Daily routines'),
    hindi('हर कदम सुनें और बोलें। फिर अपने शब्दों में पूरा काम बताएँ।'),
    h('div', { class: 'card' }, all.map((r, i) => button(`${r.icon} ${r.title}`, () => {
      ui.routine = i;
      stopVoice();
      refresh('routines');
    }, r === current ? 'choice primary' : 'choice'))),
    h('div', { class: 'card' },
      h('h2', {}, `${current.icon} ${current.title}`), hindi(current.hindi),
      words.length > 0 && h('div', {},
        h('h3', {}, 'Key words'),
        words.map((pair) => {
          const [word, meaning] = pair.split(':');
          return h('div', { class: 'item' }, h('b', {}, word), ' ', speakerButton(word), ' ', hindi(meaning),
            saveWordButton({ word, meaning, hindi: '', example: '' }));
        }),
        h('h3', {}, 'Steps')),
      current.steps.map((step, i) => h('div', { class: 'item' }, h('div', {}, h('b', {}, `${i + 1}. `), step), sayIt(step))),
      h('div', { class: 'row' }, button('💬 Tell it in my own words', () => startChat({
        title: current.title,
        role: `The learner explains step by step how they do this: ${current.title}. Encourage words like first, next, then, after that and finally, and ask about missing steps.`,
        opener: `Tell me, step by step, about ${current.title.toLowerCase()}. What do you do first?`,
      }), 'primary'),
      mine && button('🗑 Delete this routine', () => {
        if (!confirm('Delete this routine?')) return;
        data.routines.splice(data.routines.indexOf(current), 1);
        save();
        ui.routine = 0;
        refresh('routines');
      }))),
    addRoutineCard(),
  ];
}

// The learner's own routines stay only in this browser.
function addRoutineCard() {
  const title = h('input', { placeholder: 'Name, for example: Watering the plants', maxlength: 60, oninput: (e) => { ui.newTitle = e.target.value; } });
  const steps = h('textarea', { rows: 5, placeholder: 'Write one sentence on each line', maxlength: 3000, oninput: (e) => { ui.newSteps = e.target.value; } });
  title.value = ui.newTitle;
  steps.value = ui.newSteps;
  return h('details', { class: 'card', open: Boolean(ui.newTitle || ui.newSteps) },
    h('summary', {}, '➕ Add my own routine'),
    hindi('अपने वाक्य लिखें, हर लाइन में एक वाक्य।'),
    h('div', { class: 'row' }, title),
    h('div', { class: 'row' }, steps),
    button('Save routine', () => {
      const lines = ui.newSteps.split('\n').map((line) => line.trim()).filter(Boolean);
      if (!ui.newTitle.trim() || !lines.length) return toast('Write a name and at least one sentence.');
      data.routines.push({ icon: '⭐', title: ui.newTitle.trim(), hindi: '', steps: lines });
      save();
      ui.newTitle = ui.newSteps = '';
      ui.routine = ROUTINES.length + data.routines.length - 1;
      refresh('routines');
    }, 'primary'));
}

// ---------- My book ----------

// Shows the learner's own PDF. The app does not copy anything out of it.
function showBook(file) {
  if (bookUrl) URL.revokeObjectURL(bookUrl);
  bookUrl = file ? URL.createObjectURL(file) : '';
  refresh('book');
}

function chooseBook() {
  return h('input', { type: 'file', accept: '.pdf,application/pdf', 'aria-label': 'Choose your PDF book', onchange: (e) => {
    const [file] = e.target.files;
    if (file) busy(null, async () => showBook(await saveBook(file)));
  } });
}

function viewBook() {
  if (!bookUrl) {
    return [
      h('h1', {}, 'My book'),
      HOSTED
        ? h('div', { class: 'card' },
          h('p', {}, 'Choose your PDF book. You do this once on each device.'),
          hindi('अपनी PDF किताब चुनें। हर डिवाइस पर यह एक बार करना है।'),
          chooseBook(),
          h('p', { class: 'muted' }, 'The book is saved only in this browser. It is not uploaded.'))
        : h('p', {}, 'Put your PDF file in the english-coach folder on your laptop, then open the app again.'),
    ];
  }
  const practice = h('div');
  const input = h('input', { placeholder: 'Type one sentence that you read', oninput: (e) => { ui.bookLine = e.target.value; } });
  input.value = ui.bookLine;
  const line = () => {
    if (!ui.bookLine.trim()) toast('Type a sentence first.');
    return ui.bookLine.trim();
  };
  return [
    h('h1', {}, 'My book'),
    h('iframe', { class: 'book', src: bookUrl, title: 'My book' }),
    h('p', {}, h('a', { href: bookUrl, target: '_blank' }, 'Open the book in a full window')),
    HOSTED && button('🗑 Remove this book', () => {
      if (confirm('Remove the book from this browser? Your PDF file is not deleted.')) busy(null, async () => { await removeBook(); showBook(null); });
    }, 'small'),
    h('div', { class: 'card' },
      h('h2', {}, 'Practise what you read'),
      h('div', { class: 'row' }, input),
      h('div', { class: 'row' },
        button('🎤 Listen and say it', () => { if (line()) practice.replaceChildren(sayIt(line())); }, 'primary'),
        button('💬 Talk about it', () => {
          if (!line()) return;
          startChat({ title: 'From my book', role: `Talk about the everyday activity in this sentence: ${line()}`, opener: `You read: "${line()}" Do you do this too? Tell me about it.` });
        })),
      practice),
  ];
}

// ---------- Words ----------

const dueWords = () => data.words.filter((w) => w.due <= dayKey());
const isSaved = (word) => data.words.some((w) => w.word.toLowerCase() === word.toLowerCase());

function saveWordButton({ word, meaning, hindi: inHindi, example }) {
  if (isSaved(word)) return h('span', { class: 'muted' }, '✔ saved');
  return button('➕ Save', (e) => {
    if (!isSaved(word)) {
      data.words.unshift({ word, meaning, hindi: inHindi, example, box: 0, due: dayKey() });
      count('words');
    }
    // Only the Words screen needs a redraw. Elsewhere a redraw would lose quiz answers.
    if (tab === 'words') refresh(tab);
    else e.currentTarget.replaceWith(h('span', { class: 'muted' }, '✔ saved'));
  }, 'small');
}

async function lookUp(word) {
  ui.wordCard = await ai(
    'Explain the English word or phrase like a learner dictionary. pronunciation: easy syllables with the stressed part in capitals. ' +
    'Give 3 examples from different situations. usage_tip: how to use it and a common mistake. hindi: the meaning in Hindi. ' +
    'If the input is Hindi, explain the best English word for it. If it is not a real word, set found to false and put the closest correct spelling in word.',
    word,
    obj({ found: BOOL, word: STR, pronunciation: STR, part_of_speech: STR, meaning: STR, hindi: STR, examples: arr(STR), usage_tip: STR, synonyms: arr(STR), opposites: arr(STR) }),
  );
  refresh('words');
}

async function makePack() {
  const category = CATEGORIES[ui.packCategory].name;
  const known = data.words.slice(0, 150).map((w) => w.word).join(', ');
  const result = await ai(
    'Teach vocabulary. Give exactly 10 items that are common and really useful. hindi: the meaning in Hindi. example: one natural sentence.',
    `Topic: ${category}. Type: ${ui.packType}. Do not repeat these: ${known || 'none'}.`,
    obj({ words: arr(obj({ word: STR, meaning: STR, hindi: STR, example: STR })) }),
  );
  ui.pack = result.words;
  refresh('words');
}

function reviewCard() {
  const current = ui.review && data.words.find((w) => w.word === ui.review.word);
  if (!current) {
    const due = dueWords();
    if (!due.length) return h('p', { class: 'muted' }, 'No words to review now. 👍');
    return button(`Start review (${due.length})`, () => { ui.review = { word: due[0].word, shown: false }; refresh('words'); }, 'primary');
  }
  const answer = (remembered) => {
    data.words[data.words.indexOf(current)] = nextReview(current, remembered);
    save();
    const next = dueWords().find((w) => w.word !== current.word);
    ui.review = next ? { word: next.word, shown: false } : null;
    refresh('words');
  };
  return h('div', {},
    h('div', { class: 'big' }, current.word, ' ', speakerButton(current.word)),
    h('p', {}, 'Say the meaning, and make your own sentence.'),
    ui.review.shown
      ? h('div', {},
        h('div', {}, current.meaning), hindi(current.hindi), h('i', {}, current.example),
        h('div', { class: 'row' }, button('✅ I knew it', () => answer(true)), button('❌ I forgot', () => answer(false))))
      : button('Show answer', () => { ui.review.shown = true; refresh('words'); }));
}

function viewWords() {
  const search = h('input', { placeholder: 'Any English word, phrase, or Hindi word' });
  search.value = ui.word;
  const find = (e) => busy(e, async () => {
    ui.word = search.value.trim();
    if (ui.word) await lookUp(ui.word);
  });
  const searchButton = button('🔍 Meaning', find, 'primary');
  search.addEventListener('keydown', (e) => { if (e.key === 'Enter') searchButton.click(); });
  const card = ui.wordCard;
  return [
    h('h1', {}, 'Words'),
    h('div', { class: 'card' },
      h('div', { class: 'row' }, search, searchButton),
      card && h('div', {},
        !card.found && h('p', { class: 'bad' }, 'Did you mean this?'),
        h('div', { class: 'big' }, card.word, ' ', speakerButton(card.word)),
        h('div', { class: 'muted' }, `${card.pronunciation} · ${card.part_of_speech}`),
        h('p', {}, card.meaning), hindi(card.hindi),
        h('ul', {}, card.examples.map((x) => h('li', {}, x, ' ', speakerButton(x)))),
        h('p', {}, '💡 ', card.usage_tip),
        card.synonyms.length > 0 && h('p', {}, 'Same meaning: ', card.synonyms.join(', ')),
        card.opposites.length > 0 && h('p', {}, 'Opposite: ', card.opposites.join(', ')),
        saveWordButton({ word: card.word, meaning: card.meaning, hindi: card.hindi, example: card.examples[0] || '' }))),
    h('div', { class: 'card' },
      h('h2', {}, 'Learn new words'),
      h('div', { class: 'row' },
        select(CATEGORIES.map((c, i) => [i, c.name]), ui.packCategory, (v) => { ui.packCategory = Number(v); }),
        select(WORD_TYPES.map((t) => [t, t]), ui.packType, (v) => { ui.packType = v; }),
        button('Give me 10', (e) => busy(e, makePack), 'primary')),
      ui.pack.map((w) => h('div', { class: 'item' },
        h('b', {}, w.word), ' ', speakerButton(w.word), ' — ', w.meaning, hindi(w.hindi),
        h('i', {}, w.example), ' ', saveWordButton(w)))),
    h('div', { class: 'card' }, h('h2', {}, 'Review my words'), reviewCard()),
    data.words.length > 0 && h('details', { class: 'card' },
      h('summary', {}, `All my words (${data.words.length})`),
      data.words.map((w) => h('div', { class: 'item' },
        h('b', {}, w.word), ' — ', w.meaning, ' ', speakerButton(w.word), ' ',
        button('✖', () => { data.words.splice(data.words.indexOf(w), 1); save(); refresh('words'); }, 'small')))),
  ];
}

// ---------- Repeat ----------

function viewSpeak() {
  const category = CATEGORIES[ui.speakCategory];
  const sentences = [...category.sentences, ...(ui.speakExtra[ui.speakCategory] || [])];
  const index = ui.speakIndex % sentences.length;
  const sentence = sentences[index];
  return [
    h('h1', {}, 'Listen and repeat'),
    hindi('पहले 🔊 सुनें, फिर 🎤 दबाकर बोलें, और रुकने के लिए Stop दबाएँ।'),
    select(CATEGORIES.map((c, i) => [i, `${c.icon} ${c.name}`]), ui.speakCategory, (v) => {
      ui.speakCategory = Number(v);
      ui.speakIndex = 0;
      refresh('speak');
    }),
    h('div', { class: 'card' },
      h('div', { class: 'muted' }, `Sentence ${index + 1} of ${sentences.length}`),
      h('div', { class: 'big' }, sentence),
      sayIt(sentence),
      h('div', { class: 'row' },
        button('Next ➤', () => { ui.speakIndex = index + 1; stopVoice(); refresh('speak'); }, 'primary'),
        button('✨ New sentences', (e) => busy(e, async () => {
          const position = ui.speakCategory;
          const result = await ai('Give 10 new, natural, useful spoken sentences. Write numbers as words.',
            `Topic: ${category.name}`, obj({ sentences: arr(STR) }));
          ui.speakExtra[position] = [...(ui.speakExtra[position] || []), ...result.sentences];
          if (position === ui.speakCategory) ui.speakIndex = sentences.length;
          refresh('speak');
        })))),
    h('p', { class: 'muted' }, 'The score shows if the computer understood your words. It is a helpful guide, not a perfect accent test.'),
  ];
}

function quizList(quiz, onScore) {
  const firstTry = {};
  return quiz.map((q, n) => {
    const feedback = h('div');
    return h('div', { class: 'item' },
      h('b', {}, `${n + 1}. ${q.question}`),
      h('div', {}, q.options.map((option, i) => button(option, () => {
        feedback.replaceChildren(i === q.answer ? `✅ Correct! ${q.why}` : `❌ Try again. ${q.why}`);
        if (n in firstTry) return;
        firstTry[n] = i === q.answer;
        const results = Object.values(firstTry);
        if (onScore && results.length === quiz.length) onScore(Math.round((100 * results.filter(Boolean).length) / quiz.length));
      }, 'choice'))),
      feedback);
  });
}

// ---------- Grammar ----------

async function makeGrammar(topic) {
  const result = await ai(
    'Teach one grammar topic. explanation: short and simple, with the sentence pattern. Give 5 examples and 5 quiz questions. Each question has 3 options; answer is the number of the right option, starting at 0.',
    topic,
    obj({ explanation: STR, explanation_hindi: STR, examples: arr(STR), quiz: arr(obj({ question: STR, options: arr(STR), answer: INT, why: STR })) }),
  );
  ui.lesson = { topic, ...result };
}

function viewGrammar() {
  const lesson = ui.lesson;
  const open = (e, topic) => busy(e, async () => {
    await makeGrammar(topic);
    refresh('grammar');
  });
  return [
    h('h1', {}, 'Grammar'),
    h('div', { class: 'card' }, GRAMMAR_TOPICS.map((t) => button(t, (e) => open(e, t), 'choice'))),
    lesson && h('div', { class: 'card' },
      h('h2', {}, lesson.topic),
      h('p', { class: 'pre' }, lesson.explanation), hindi(lesson.explanation_hindi),
      h('ul', {}, lesson.examples.map((x) => h('li', {}, x, ' ', speakerButton(x)))),
      h('h3', {}, 'Quiz'),
      quizList(lesson.quiz, (score) => addScore('grammar', score))),
  ];
}

// ---------- Writing ----------

async function checkWriting(text, task) {
  const result = await ai(
    `Correct the writing.${task ? ` The task was: ${task}` : ''} score is from 1 to 10. corrected: the same text with mistakes fixed. ` +
    'mistakes: each important mistake with its category. better_version: a polished, natural version.',
    text,
    obj({ score: INT, corrected: STR, mistakes: arr(obj({ wrong: STR, right: STR, category: CATEGORY, why: STR, why_hindi: STR })), better_version: STR }),
  );
  count('sentences');
  addScore('writing', Math.min(100, Math.max(0, result.score * 10)));
  addMistakes(result.mistakes);
  return result;
}

const writingReport = (result) => h('div', { class: 'card' },
  h('h2', {}, `Score: ${result.score}/10`),
  h('h3', {}, 'Corrected'), h('p', { class: 'pre' }, result.corrected),
  result.mistakes.map((m) => h('div', { class: 'item' },
    h('span', { class: 'bad' }, m.wrong), ' → ', h('span', { class: 'ok' }, m.right),
    h('div', {}, m.why), hindi(m.why_hindi))),
  h('h3', {}, 'Even better'), h('p', { class: 'pre' }, result.better_version));

function viewWriting() {
  const input = h('textarea', {
    rows: 7, maxlength: 4000,
    placeholder: 'Write an email, a message, or a few lines about your day…',
    oninput: (e) => { ui.writing = e.target.value; },
  });
  input.value = ui.writing;
  return [
    h('h1', {}, 'Writing check'),
    h('p', { class: 'muted' }, 'Do not paste private or office information. Free Google AI may use your text.'),
    input,
    button('Check my writing', (e) => busy(e, async () => {
      if (!ui.writing.trim()) throw new Error('Write something first.');
      ui.writingResult = await checkWriting(ui.writing);
      refresh('writing');
    }), 'primary'),
    ui.writingResult && writingReport(ui.writingResult),
  ];
}

// ---------- Mistakes ----------

function viewMistakes() {
  return [
    h('h1', {}, 'Practise my mistakes'),
    !data.mistakes.length && h('p', {}, 'No mistakes yet. Go and talk with Asha! 🙂'),
    data.mistakes.map((m) => h('div', { class: 'card' },
      h('div', { class: 'bad' }, m.wrong),
      h('div', { class: 'big' }, m.right),
      h('div', {}, m.why), hindi(m.why_hindi),
      sayIt(m.right),
      button('✔ I learned this', () => { data.mistakes.splice(data.mistakes.indexOf(m), 1); save(); refresh('mistakes'); }, 'small'))),
  ];
}

// ---------- Settings ----------

function viewSettings() {
  const s = data.settings;
  const set = (name, value) => { s[name] = value; save(); };
  const key = h('input', { type: 'password', autocomplete: 'off', placeholder: hasKey ? 'A key is saved. Paste to replace it.' : 'Paste your Gemini API key' });
  const voices = (window.speechSynthesis?.getVoices() || []).filter((v) => v.lang.startsWith('en'));
  const check = (name, label) => h('label', { class: 'check' },
    h('input', { type: 'checkbox', checked: s[name], onchange: (e) => set(name, e.target.checked) }), ` ${label}`);
  return [
    h('h1', {}, 'Settings'),
    h('div', { class: 'card' },
      h('h2', {}, '1. Free AI key'),
      h('ol', {},
        h('li', {}, 'Open ', h('a', { href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener' }, 'aistudio.google.com/apikey'), ' with your personal Google account.'),
        h('li', {}, 'Click "Create API key" and copy it.'),
        h('li', {}, 'Paste it here and press Save.')),
      hindi('यह key पासवर्ड जैसी है। इसे किसी को न दें।'),
      HOSTED && h('p', { class: 'muted' }, 'The key is saved only in this browser.'),
      h('div', { class: 'row' }, key, button('Save and test', (e) => busy(e, async () => {
        if (!key.value.trim()) throw new Error('Paste the key first.');
        hasKey = (await api('/api/key', { key: key.value })).hasKey;
        await ai('Answer the greeting in one sentence.', 'Hello', obj({ reply: STR }));
        // Only a working key is offered to the password manager.
        if (HOSTED) await rememberKey(key.value).catch(() => {});
        key.value = '';
        toast('The key works. You are ready! 🎉');
      }), 'primary')),
      HOSTED && canRememberKey() && button('Use my saved key', (e) => busy(e, async () => {
        if (!(await recallKey('required'))) throw new Error('No saved key found. Paste it once and press Save.');
        hasKey = true;
        toast('Your saved key is ready. 🎉');
        refresh('settings');
      }))),
    h('div', { class: 'card' },
      h('h2', {}, '2. Learning'),
      h('label', {}, 'My level ', select([['Beginner', 'Beginner'], ['Intermediate', 'Intermediate'], ['Advanced', 'Advanced']], s.level, (v) => set('level', v))),
      h('label', {}, 'My microphone accent ', select([['en-IN', 'Indian English'], ['en-US', 'American English'], ['en-GB', 'British English'], ['en-AU', 'Australian English']], s.accent, (v) => set('accent', v))),
      h('label', {}, 'Teacher voice ', select([['', 'Automatic'], ...voices.map((v) => [v.name, `${v.name} (${v.lang})`])], s.voice, (v) => { set('voice', v); speak('Hello! This is my voice.'); })),
      h('label', {}, 'Speaking speed ', select([[0.7, 'Slow'], [0.9, 'Normal'], [1.1, 'Fast']], s.rate, (v) => set('rate', Number(v)))),
      check('hindi', 'Show Hindi help (English area)'),
      check('autoSpeak', 'Teacher speaks aloud'),
      check('autoSend', 'Send my voice as soon as I press Stop'),
      check('handsFree', 'Hands-free: open the microphone after the teacher speaks')),
    h('div', { class: 'card' },
      h('h2', {}, '3. Tech Tutor'),
      h('label', {}, 'My technical level ', select([['Beginner', 'Beginner'], ['Intermediate', 'Intermediate'], ['Advanced', 'Advanced']], s.techLevel, (v) => set('techLevel', v))),
      h('label', {}, 'What I already know',
        h('input', { value: s.techKnows, placeholder: 'for example: Java, SQL', maxlength: 200, oninput: (e) => set('techKnows', e.target.value) }))),
    button('Delete my progress', () => {
      if (!confirm('Delete all saved talks, words, mistakes, routines, lessons, designs, course progress and scores?')) return;
      for (const c of [chat, ...data.chats]) c.deleted = true;
      chat = newChat(FREE_TALK);
      data = { ...structuredClone(DEFAULTS), settings: data.settings };
      save();
      toast('Progress deleted.');
    }),
  ];
}

// ---------- Start ----------

const VIEWS = {
  home: viewHome, talk: viewTalk, history: viewHistory, situations: viewSituations, words: viewWords, speak: viewSpeak,
  grammar: viewGrammar, writing: viewWriting, mistakes: viewMistakes, settings: viewSettings,
  routines: viewRoutines, book: viewBook,
  techhome: viewTechHome, learn: viewLearn, design: viewDesign, ask: viewAsk, review: viewReview,
  path: viewPath, unit: viewUnit, test: viewTest, listen: viewListen, progress: viewProgress,
};

const isTechTab = (name) => TECH_TABS.some(([id]) => id === name);
const scrollsToEnd = (name) => name === 'talk' || name === 'ask';

function render() {
  const inTech = data.mode === 'tech';
  const mode = (label, active, target) => h('button', { type: 'button', class: active ? 'active' : '', onclick: () => go(target) }, label);
  document.getElementById('modes').replaceChildren(mode('English', !inTech, 'home'), mode('Tech', inTech, 'techhome'));
  document.getElementById('brand-name').textContent = inTech ? 'Tech Tutor' : 'English Coach';
  document.getElementById('brand-hindi').hidden = inTech;
  // Units and the level test belong to "My course".
  const menuTab = tab === 'unit' || tab === 'test' ? 'path' : tab;
  document.getElementById('nav').replaceChildren(...(inTech ? TECH_TABS : TABS).map(([id, name, inHindi]) =>
    h('button', { type: 'button', class: id === menuTab ? 'active' : '', onclick: () => go(id) },
      icon(id === 'techhome' ? 'home' : id),
      h('span', {}, name, hindi(inHindi)))));
  // On a phone the menu scrolls sideways, so keep the current screen's button in view.
  const nav = document.getElementById('nav');
  const active = nav.querySelector('.active');
  nav.scrollLeft = active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2;
  const back = history.state?.depth > 0 && button('← Back', () => history.back(), 'back');
  document.getElementById('view').replaceChildren(...[back, ...VIEWS[tab]().flat()].filter(Boolean));
}

// ---------- Screen history, for the Back button and the phone's back key ----------

const place = () => ({ tab, mode: data.mode, course: tech.course, topic: tech.topic, unit: ui.unit });
const samePlace = (a, b) => Object.keys(b).every((key) => a?.[key] === b[key]);
const remember = () => history.replaceState({ ...place(), depth: history.state?.depth || 0 }, '');

function show() {
  render();
  // Restart the short entrance animation.
  const view = document.getElementById('view');
  view.classList.remove('enter');
  void view.offsetWidth;
  view.classList.add('enter');
  window.scrollTo(0, scrollsToEnd(tab) ? document.body.scrollHeight : 0);
}

// Redraws only if the learner is still on that screen.
function refresh(name) {
  if (name !== tab) return;
  if (mic) mic.cancel();
  remember();
  render();
  if (scrollsToEnd(name)) window.scrollTo(0, document.body.scrollHeight);
}

function go(name) {
  stopVoice();
  tab = name;
  // Settings belongs to both areas, so it keeps the current one.
  if (name !== 'settings') {
    data.mode = isTechTab(name) ? 'tech' : 'english';
    save();
  }
  if (!samePlace(history.state, place())) history.pushState({ ...place(), depth: (history.state?.depth || 0) + 1 }, '');
  show();
}

window.addEventListener('popstate', ({ state }) => {
  if (!state) return;
  stopVoice();
  tab = state.tab;
  data.mode = state.mode;
  tech.course = state.course;
  tech.topic = state.topic;
  ui.unit = state.unit;
  save();
  show();
});

window.speechSynthesis?.getVoices();
window.speechSynthesis?.addEventListener('voiceschanged', () => refresh('settings'));
remember();
render();
if (HOSTED) loadBook().then((file) => { if (file) showBook(file); }).catch(() => {});
api('/api/status').then(async (status) => {
  if (status.hasBook) {
    bookUrl = 'book';
    refresh('book');
  }
  // On a new device, try to get the key from the password manager.
  hasKey = status.hasKey || (HOSTED && await recallKey('optional').catch(() => false));
  refresh('home');
  refresh('settings');
}).catch((error) => toast(error.message));
