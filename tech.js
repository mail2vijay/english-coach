'use strict';
// Screens of the Tech Tutor. They use the helpers from app.js.

const TECH_TABS = [
  ['techhome', 'Home'],
  ['learn', 'Courses'],
  ['design', 'Design a system'],
  ['ask', 'Ask tutor'],
  ['review', 'Check my work'],
  ['settings', 'Settings'],
];
const MAX_DESIGNS = 30;
const OFFICE_WARNING = 'Do not paste office code, designs or customer data. Free Google AI may use your text.';

const tech = {
  course: 0, topic: null, system: '', designId: null,
  reviewType: REVIEW_TYPES[0], reviewText: '', review: null, draft: '', waiting: false, subject: '',
};

// deep: use the stronger, slower model first.
async function techAI(task, prompt, schema, deep = false) {
  const { techLevel, techKnows } = data.settings;
  const system = `You are a patient, expert software architect, solution architect and Python mentor. ` +
    `You teach a working software developer whose first language is Hindi and whose English is basic.
Level: ${techLevel}.${techKnows ? ` The learner already knows ${techKnows}; compare with it when that helps.` : ''}
Use short, simple English sentences. Keep correct technical terms and explain each new term once.
Be accurate and practical, and name the trade-offs. Plain text only, no markdown. Write in English only.
${task}`;
  return (await api('/api/ai', { system, prompt, schema, deep })).reply;
}

// ---------- Shared pieces ----------

const titled = (title, items) => items?.length > 0 && [h('h3', {}, title), list(items)];

function codeBlock(code) {
  if (!code?.trim()) return null;
  return h('div', { class: 'code' },
    button('Copy', () => navigator.clipboard.writeText(code).then(() => toast('Copied.'), () => toast('Could not copy.')), 'small'),
    h('pre', {}, h('code', {}, code)));
}

const courseProgress = (c) => c.topics.filter((t) => data.done[`${c.id}|${t}`]).length;
const allCourses = () => [...COURSES, ...data.courses];

function explainAloud(topic) {
  startChat({
    title: `Explain: ${topic}`,
    role: `The learner practises speaking by explaining the technical topic "${topic}". Ask follow-up questions like an interviewer, and say gently if a technical idea is wrong.`,
    opener: `Please explain "${topic}" to me in your own words, as if I am a new team member.`,
  });
}

function askAbout(title, role, opener) {
  data.techChat = { title, role, messages: opener ? [{ who: 'teacher', text: opener }] : [] };
  save();
  go('ask');
}

// ---------- Home ----------

function viewTechHome() {
  const tile = (name, label, target) => h('button', { type: 'button', class: 'tile', onclick: () => go(target) }, icon(name), label);
  return [
    h('section', { class: 'hero' },
      h('h1', {}, 'Tech Tutor'),
      h('p', {}, 'Learn one topic, design one system, then explain it in English.'),
      h('div', { class: 'row' },
        button([icon('learn'), 'Open courses'], () => { tech.topic = null; go('learn'); }),
        button([icon('design'), 'Design a system'], () => go('design'), 'ghost'))),
    !hasKey && h('div', { class: 'card warn' }, h('b', {}, 'Lessons need your free AI key. '), button('Open Settings', () => go('settings'))),
    h('h2', {}, 'My courses'),
    h('div', { class: 'plan' }, allCourses().map((c, i) => h('button', {
      type: 'button', class: 'tile',
      onclick: () => { tech.course = i; tech.topic = null; go('learn'); },
    },
    h('span', { class: 'badge' }, c.icon), c.title,
    h('progress', { max: c.topics.length, value: courseProgress(c) }),
    h('span', { class: 'muted' }, `${courseProgress(c)} of ${c.topics.length} done`)))),
    h('div', { class: 'card' },
      h('h2', {}, 'How to design any system'),
      h('p', { class: 'muted' }, 'Use these steps in real work and in interviews.'),
      h('ol', {}, DESIGN_STEPS.map(([title, questions]) => h('li', {}, h('b', {}, title), h('div', {}, questions))))),
    h('div', { class: 'plan' }, tile('ask', 'Ask any technical question', 'ask'), tile('review', 'Check my code or design', 'review')),
  ];
}

// ---------- Courses ----------

const LESSON_TASK = `Teach this topic so well that someone who has never heard of it really understands it. Never give only a definition.
For every idea, say what problem it solves, how it works, and show a concrete example with names and real values.
summary: 2 or 3 sentences.
analogy: a short story from daily life in India that works like this topic, then say which part of the story matches which part of the topic.
why: a concrete situation that shows what goes wrong without it.
flow: 4 to 8 steps that show in order how it works. This is drawn as a diagram.
sections: 4 to 6 parts from basic to advanced. body: at least two short paragraphs that explain how and why.
example: a small scenario showing the input, what happens, and the result.
code: a small, correct, runnable example with comments when code or commands help, with real line breaks, followed by its output as a comment. Otherwise empty.
code_explained: point by point what the important lines do, empty if there is no code.
walkthrough: the steps of one realistic project example from start to finish.
comparison: a small table comparing "without and with", or against the closest alternative.
best_practices and mistakes: 4 to 6 points each, each with a short reason. interview: 4 common questions with good answers.
quiz: 5 questions about understanding, not memory, each with 3 options; answer is the number of the right option, starting at 0.
practice: one small task to do.`;

async function makeLesson(courseTitle, topic, key) {
  const lesson = await techAI(
    LESSON_TASK,
    `Course: ${courseTitle}. Topic: ${topic}.`,
    obj({
      summary: STR, analogy: STR, why: STR,
      flow: arr(obj({ step: STR, detail: STR })),
      sections: arr(obj({ heading: STR, body: STR, example: STR, code: STR, code_explained: arr(STR) })),
      walkthrough: arr(STR), comparison: obj({ title: STR, headers: arr(STR), rows: arr(arr(STR)) }),
      best_practices: arr(STR), mistakes: arr(STR), interview: arr(obj({ question: STR, answer: STR })),
      quiz: arr(obj({ question: STR, options: arr(STR), answer: INT, why: STR })), practice: STR,
    }),
    true,
  );
  data.lessons[key] = lesson;
  save();
}

// Asks for one more explanation and shows it under the section.
function helpButton(label, topic, section, request) {
  const output = h('div');
  return [
    button(label, (e) => busy(e, async () => {
      const reply = await techAI(request, `Topic: ${topic}. Part: ${section.heading}.\n${section.body}`, obj({ answer: STR, code: STR }));
      output.replaceChildren(h('div', { class: 'note' }, h('div', { class: 'pre' }, reply.answer), codeBlock(reply.code) || ''));
    }), 'small'),
    output,
  ];
}

const table = (head, rows) => h('div', { class: 'scroll' }, h('table', {},
  h('tr', {}, head.map((x) => h('th', {}, x))),
  rows.map((row) => h('tr', {}, row.map((x) => h('td', {}, x))))));

function viewSection(topic, s) {
  const [simpler, simplerText] = helpButton('🤔 Explain simpler', topic, s,
    'The learner did not understand. answer: explain again in very easy words with a new daily life comparison. code: empty.');
  const [another, anotherText] = helpButton('💡 Another example', topic, s,
    'answer: give a different, concrete example step by step. code: a small example if it helps, otherwise empty.');
  return h('div', { class: 'card' },
    h('h2', {}, s.heading),
    h('p', { class: 'pre' }, s.body),
    s.example && h('div', { class: 'note' }, h('b', {}, '📌 Example'), h('div', { class: 'pre' }, s.example)),
    codeBlock(s.code),
    titled('What the code does', s.code_explained),
    h('div', { class: 'row' }, simpler, another),
    simplerText, anotherText);
}

function viewLesson(c, topic) {
  const key = `${c.id}|${topic}`;
  const lesson = data.lessons[key];
  const next = c.topics[c.topics.indexOf(topic) + 1];
  const create = (label, cls) => button(label, (e) => busy(e, async () => {
    await makeLesson(c.title, topic, key);
    refresh('learn');
  }), cls);
  if (!lesson) return [h('h1', {}, topic), h('p', {}, 'This lesson is not created yet. It can take up to two minutes.'), create('✨ Create lesson', 'primary')];
  return [
    h('h1', {}, topic),
    h('div', { class: 'card' }, h('p', {}, lesson.summary, ' ', speakerButton(lesson.summary))),
    lesson.analogy && h('div', { class: 'card' }, h('h2', {}, '🧠 Think of it like this'), h('p', { class: 'pre' }, lesson.analogy)),
    lesson.why && h('div', { class: 'card' }, h('h2', {}, '❓ Why do we need it'), h('p', { class: 'pre' }, lesson.why)),
    lesson.flow?.length > 0 && h('div', { class: 'card' }, h('h2', {}, '🔄 How it works'),
      h('ol', { class: 'flow' }, lesson.flow.map((f) => h('li', {}, h('b', {}, f.step), h('div', {}, f.detail))))),
    lesson.sections.map((s) => viewSection(topic, s)),
    // Lessons saved before this change have one example and one code block.
    lesson.example && h('div', { class: 'card' }, h('h2', {}, '📌 Real example'), h('p', { class: 'pre' }, lesson.example), codeBlock(lesson.code)),
    lesson.walkthrough?.length > 0 && h('div', { class: 'card' }, h('h2', {}, '🛠️ A real project, step by step'),
      h('ol', {}, lesson.walkthrough.map((x) => h('li', { class: 'pre' }, x.replace(/^(step\s*)?\d+[.):]\s*/i, ''))))),
    lesson.comparison?.rows?.length > 0 && h('div', { class: 'card' }, h('h2', {}, `⚖️ ${lesson.comparison.title}`),
      table(lesson.comparison.headers, lesson.comparison.rows)),
    h('div', { class: 'card' }, titled('✅ Best practices', lesson.best_practices), titled('⚠️ Common mistakes', lesson.mistakes)),
    h('div', { class: 'card' },
      h('h2', {}, 'Interview questions'),
      lesson.interview.map((q) => h('details', { class: 'item' }, h('summary', {}, q.question), h('p', { class: 'pre' }, q.answer)))),
    h('div', { class: 'card' }, h('h2', {}, 'Quiz'), quizList(lesson.quiz)),
    h('div', { class: 'card' },
      h('h2', {}, 'Your task'), h('p', { class: 'pre' }, lesson.practice),
      h('div', { class: 'row' },
        button('🔎 Check my answer', () => {
          tech.reviewType = c.review || 'Other code';
          tech.reviewText = `Task: ${lesson.practice}\n\nMy answer:\n`;
          tech.review = null;
          go('review');
        }),
        button('🗣️ Explain it in English', () => explainAloud(topic)),
        button('💬 Ask a doubt', () => askAbout(topic, `Answer doubts about "${topic}".`, `What is not clear about "${topic}"?`)))),
    h('div', { class: 'row' },
      button(data.done[key] ? '✔ Done' : 'Mark as done', () => {
        data.done[key] = !data.done[key];
        save();
        refresh('learn');
      }, data.done[key] ? '' : 'primary'),
      next && button(`Next: ${next} ➤`, () => { tech.topic = next; go('learn'); }),
      button(`All ${c.title} topics`, () => { tech.topic = null; go('learn'); }),
      create('↻ Write again', '')),
    h('p', { class: 'muted' }, 'AI can make mistakes. Check important facts in official documents.'),
  ];
}

// A course for any subject that is not in the list.
async function makeCourse(subject) {
  const plan = await techAI(
    'Plan a course on this subject. title: a short course name. topics: 12 to 18 lesson titles, from basic to advanced.',
    subject,
    obj({ title: STR, topics: arr(STR) }),
  );
  data.courses.push({ id: `my-${Date.now()}`, icon: '⭐', title: plan.title, topics: [...new Set(plan.topics)] });
  tech.course = allCourses().length - 1;
  tech.subject = '';
  save();
}

function newCourseCard() {
  const input = h('input', { placeholder: 'Any subject, for example: Kotlin, Rust, Ansible, telecom billing', maxlength: 100, oninput: (e) => { tech.subject = e.target.value; } });
  input.value = tech.subject;
  return h('div', { class: 'card' },
    h('h2', {}, '➕ Learn anything else'),
    h('div', { class: 'row' }, input, button('Create course', (e) => busy(e, async () => {
      if (!tech.subject.trim()) throw new Error('Type a subject first.');
      await makeCourse(tech.subject.trim());
      refresh('learn');
    }), 'primary')));
}

function viewLearn() {
  const courses = allCourses();
  const c = courses[tech.course] || courses[0];
  if (tech.topic) return viewLesson(c, tech.topic);
  return [
    h('h1', {}, 'Courses'),
    h('div', { class: 'card' }, courses.map((item, i) => button(`${item.icon} ${item.title}`, () => {
      tech.course = i;
      refresh('learn');
    }, item === c ? 'choice primary' : 'choice'))),
    newCourseCard(),
    h('div', { class: 'card' },
      h('h2', {}, `${c.icon} ${c.title}`),
      h('progress', { max: c.topics.length, value: courseProgress(c) }),
      c.topics.map((topic, i) => {
        const key = `${c.id}|${topic}`;
        return h('button', { type: 'button', class: 'topic', onclick: () => { tech.topic = topic; go('learn'); } },
          h('span', {}, `${i + 1}. ${topic}`),
          h('span', {}, data.done[key] ? '✅' : data.lessons[key] ? '📄' : '›'));
      }),
      data.courses.includes(c) && h('div', { class: 'row' }, button('🗑 Delete this course', () => {
        if (!confirm('Delete this course?')) return;
        data.courses.splice(data.courses.indexOf(c), 1);
        tech.course = 0;
        save();
        refresh('learn');
      }, 'small'))),
    h('p', { class: 'muted' }, '📄 lesson saved in this browser · ✅ done'),
  ];
}

// ---------- Design studio ----------

async function makeDesign(name) {
  const design = await techAI(
    `Design the system completely, like a senior architect.
layers: from the client at the top to the data at the bottom, each with its components and a suggested technology.
flow: numbered steps of the most important request. data_model: main tables or collections with fields and the store used.
estimates: state your assumptions and show simple calculations. trade_offs: the key decisions.
checklist: best practices to verify before go-live.`,
    `System: ${name}`,
    obj({
      overview: STR, functional: arr(STR), non_functional: arr(STR), estimates: arr(STR),
      layers: arr(obj({ name: STR, components: arr(obj({ name: STR, purpose: STR, technology: STR })) })),
      flow: arr(STR), data_model: arr(obj({ table: STR, fields: arr(STR), store: STR })),
      apis: arr(obj({ method: STR, path: STR, purpose: STR })), scaling: arr(STR), reliability: arr(STR), security: arr(STR),
      trade_offs: arr(obj({ decision: STR, choice: STR, why: STR, alternative: STR })), checklist: arr(STR),
    }),
    true,
  );
  const saved = { id: Date.now(), name, design };
  data.designs = [saved, ...data.designs].slice(0, MAX_DESIGNS);
  tech.designId = saved.id;
  save();
}

function showDesign({ name, design }) {
  return [
    h('div', { class: 'card' }, h('h2', {}, name), h('p', { class: 'pre' }, design.overview),
      titled('What it must do', design.functional), titled('Quality goals', design.non_functional), titled('Size estimates', design.estimates)),
    h('div', { class: 'card' }, h('h2', {}, 'Architecture diagram'),
      h('div', { class: 'layers' }, design.layers.map((layer) => h('div', { class: 'layer' },
        h('div', { class: 'layer-name' }, layer.name),
        h('div', { class: 'parts' }, layer.components.map((part) => h('div', { class: 'part' },
          h('b', {}, part.name), h('div', {}, part.purpose), h('div', { class: 'muted' }, part.technology)))))))),
    h('div', { class: 'card' }, h('h2', {}, 'How one request flows'), h('ol', {}, design.flow.map((x) => h('li', {}, x.replace(/^\d+[.)]\s*/, ''))))),
    h('div', { class: 'card' }, h('h2', {}, 'Data model'),
      table(['Table', 'Fields', 'Store'], design.data_model.map((t) => [t.table, t.fields.join(', '), t.store])),
      h('h2', {}, 'APIs'), table(['Method', 'Path', 'Purpose'], design.apis.map((a) => [a.method, a.path, a.purpose]))),
    h('div', { class: 'card' }, titled('📈 Scaling', design.scaling), titled('🛡️ Reliability', design.reliability), titled('🔒 Security', design.security)),
    h('div', { class: 'card' }, h('h2', {}, 'Trade-offs'),
      design.trade_offs.map((t) => h('div', { class: 'item' },
        h('b', {}, t.decision), h('div', {}, `Choice: ${t.choice}`), h('div', {}, `Why: ${t.why}`),
        h('div', { class: 'muted' }, `Other option: ${t.alternative}`)))),
    h('div', { class: 'card' }, h('h2', {}, 'Before go-live'), titled('Checklist', design.checklist)),
  ];
}

function viewDesign() {
  const input = h('input', { placeholder: 'Any system, for example: hospital management system', maxlength: 200, oninput: (e) => { tech.system = e.target.value; } });
  input.value = tech.system;
  const name = () => {
    if (!tech.system.trim()) toast('Choose or type a system first.');
    return tech.system.trim();
  };
  const current = data.designs.find((d) => d.id === tech.designId);
  return [
    h('h1', {}, 'Design a system'),
    h('div', { class: 'card' },
      SYSTEMS.map(([icon, label]) => button(`${icon} ${label}`, () => { tech.system = label; refresh('design'); },
        label === tech.system ? 'choice primary' : 'choice')),
      h('div', { class: 'row' }, input),
      h('div', { class: 'row' },
        button('📐 Show the full design', (e) => busy(e, async () => {
          if (!name()) return;
          await makeDesign(name());
          refresh('design');
          document.getElementById('design-result')?.scrollIntoView({ behavior: 'smooth' });
        }), 'primary'),
        button('✍️ I will design, you check', () => {
          if (!name()) return;
          tech.reviewType = 'System design';
          tech.reviewText = `System: ${name()}\n\n${DESIGN_STEPS.map(([title]) => `${title}:\n`).join('\n')}`;
          tech.review = null;
          go('review');
        }),
        button('🎤 Practise as interview', () => {
          if (!name()) return;
          askAbout(`Design interview: ${name()}`,
            `You are interviewing the learner: design "${name()}". Ask one question at a time, following the normal design steps. Give short feedback on each answer.`,
            `Let us design a ${name()} together. First, which requirements would you ask me about?`);
        }))),
    data.designs.length > 0 && h('details', { class: 'card' },
      h('summary', {}, `My saved designs (${data.designs.length})`),
      data.designs.map((d) => h('div', { class: 'item row' },
        button(d.name, () => { tech.designId = d.id; refresh('design'); }, 'choice'),
        button('✖', () => {
          data.designs = data.designs.filter((x) => x.id !== d.id);
          save();
          refresh('design');
        }, 'small')))),
    h('div', { id: 'design-result' }, current && showDesign(current).flat().filter(Boolean)),
  ];
}

// ---------- Ask the tutor ----------

async function askTutor(text) {
  text = text.trim();
  if (!text || tech.waiting) return;
  const current = data.techChat;
  const message = { who: 'me', text };
  current.messages.push(message);
  tech.waiting = true;
  tech.draft = '';
  refresh('ask');
  try {
    const answer = await techAI(
      `${current.role} answer: clear and complete, in short paragraphs. code: an example only if it helps, otherwise empty. follow_ups: 3 short next questions the learner could ask.`,
      `${transcript(current.messages, 12)}\n\nReply to the learner's last message.`,
      obj({ answer: STR, code: STR, follow_ups: arr(STR) }),
    );
    current.messages.push({ who: 'teacher', text: answer.answer, code: answer.code, followUps: answer.follow_ups });
    current.messages = current.messages.slice(-60);
    save();
  } catch (error) {
    current.messages.splice(current.messages.indexOf(message), 1);
    if (data.techChat === current) tech.draft = text;
    toast(error.message);
  } finally {
    tech.waiting = false;
    refresh('ask');
  }
}

function viewAsk() {
  const { title, messages } = data.techChat;
  const input = h('textarea', {
    rows: 2, maxlength: 4000, placeholder: 'Ask anything, for example: When should I use Kafka?',
    oninput: (e) => { tech.draft = e.target.value; },
    onkeydown: (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        askTutor(input.value);
      }
    },
  });
  input.value = tech.draft;
  const mike = button('🎤 Speak', () => listen(mike, data.settings.accent,
    (said) => { tech.draft = input.value = said; },
    (partial) => { input.value = partial; }));
  const last = messages[messages.length - 1];
  return [
    h('div', { class: 'row' }, h('h1', {}, title), h('span', { class: 'grow' }),
      button('New chat', () => askAbout('Ask the tutor', 'Answer any technical question.'))),
    h('p', { class: 'muted' }, OFFICE_WARNING),
    h('div', { class: 'chat' },
      messages.map((m) => h('div', { class: `bubble ${m.who}` },
        h('div', { class: m.who === 'me' ? 'text pre' : 'text' },
          h('div', { class: 'pre' }, m.text), m.who === 'teacher' && speakerButton(m.text)),
        codeBlock(m.code))),
      tech.waiting && h('div', { class: 'bubble teacher typing', role: 'status', 'aria-label': 'The tutor is thinking' }, h('span'), h('span'), h('span'))),
    !tech.waiting && last?.followUps && h('div', {}, last.followUps.map((q) => button(q, () => askTutor(q), 'choice'))),
    h('div', { class: 'composer' }, input,
      h('div', { class: 'row' }, mike, button('Send ➤', () => askTutor(input.value), 'primary'))),
  ];
}

// ---------- Check my work ----------

function viewReview() {
  const input = h('textarea', {
    rows: 14, maxlength: 12000, class: 'mono', spellcheck: 'false', placeholder: 'Paste your code or write your design here…',
    oninput: (e) => { tech.reviewText = e.target.value; },
  });
  input.value = tech.reviewText;
  const result = tech.review;
  return [
    h('h1', {}, 'Check my work'),
    h('p', { class: 'muted' }, OFFICE_WARNING),
    h('div', { class: 'row' }, 'This is: ', select(REVIEW_TYPES.map((t) => [t, t]), tech.reviewType, (v) => { tech.reviewType = v; })),
    input,
    button('Check it', (e) => busy(e, async () => {
      if (!tech.reviewText.trim()) throw new Error('Write or paste something first.');
      tech.review = await techAI(
        `Review the learner's ${tech.reviewType} like a kind senior reviewer. For code, find bugs and say what it prints or does. score is from 1 to 10. problems: most important first. improved: a better full version.`,
        tech.reviewText,
        obj({ score: INT, explanation: STR, good: arr(STR), problems: arr(obj({ issue: STR, why: STR, fix: STR })), improved: STR, next_step: STR }),
        true,
      );
      refresh('review');
    }), 'primary'),
    result && h('div', { class: 'card' },
      h('h2', {}, `Score: ${result.score}/10`),
      h('p', { class: 'pre' }, result.explanation),
      titled('👍 Good', result.good),
      result.problems.length > 0 && h('h3', {}, '🔧 To fix'),
      result.problems.map((p) => h('div', { class: 'item' }, h('b', {}, p.issue), h('div', {}, p.why), h('div', { class: 'ok' }, p.fix))),
      h('h3', {}, 'Better version'), codeBlock(result.improved),
      h('p', {}, h('b', {}, 'Next step: '), result.next_step)),
  ];
}
