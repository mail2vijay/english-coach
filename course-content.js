'use strict';
// Levels follow the CEFR scale (A1 to C2). Unit goals and questions are written for this app.

const unit = (title, goal, grammar) => ({ title, goal, grammar });

const LEVELS = [
  {
    id: 'A1', name: 'Beginner', goal: 'Use simple everyday words and short sentences.',
    units: [
      unit('Hello and introductions', 'I can say who I am and where I am from.', 'am, is, are'),
      unit('My family', 'I can talk about the people in my family.', 'possessive words: my, his, her'),
      unit('Numbers, time and dates', 'I can tell the time and give a date.', 'at, on, in with time'),
      unit('My day', 'I can describe what I do every day.', 'simple present'),
      unit('Food and drink', 'I can order food and say what I like.', 'like, would like, a and an'),
      unit('My home', 'I can describe the rooms and things at home.', 'there is, there are'),
      unit('Shopping', 'I can ask prices and buy things.', 'how much, how many'),
      unit('Directions', 'I can ask where a place is and follow simple directions.', 'imperatives and place words'),
    ],
  },
  {
    id: 'A2', name: 'Elementary', goal: 'Handle simple tasks and talk about the past and plans.',
    units: [
      unit('Yesterday and last week', 'I can describe what happened in the past.', 'simple past'),
      unit('Plans for the future', 'I can talk about my plans.', 'going to and will'),
      unit('At the doctor', 'I can explain a health problem.', 'should and have to'),
      unit('Travel and transport', 'I can buy tickets and ask about journeys.', 'question forms'),
      unit('Comparing things', 'I can compare places, prices and products.', 'comparatives and superlatives'),
      unit('Work and study', 'I can describe my job and daily tasks.', 'present continuous'),
      unit('Invitations', 'I can invite someone and accept or refuse politely.', 'would you like, can, could'),
      unit('Experiences', 'I can say what I have done in my life.', 'present perfect'),
    ],
  },
  {
    id: 'B1', name: 'Intermediate', goal: 'Manage most situations and give simple opinions.',
    units: [
      unit('Telling a story', 'I can tell a story with events in order.', 'past simple and past continuous'),
      unit('Opinions', 'I can give an opinion and a reason.', 'because, although, so that'),
      unit('Possibilities', 'I can talk about what may happen.', 'first conditional, may and might'),
      unit('Dreams and imagination', 'I can talk about unreal situations.', 'second conditional'),
      unit('Meetings at work', 'I can join a meeting and give a short update.', 'present perfect and past simple'),
      unit('News and events', 'I can report what happened.', 'passive voice'),
      unit('Passing on messages', 'I can report what someone said.', 'reported speech'),
      unit('Problems and complaints', 'I can explain a problem and ask for a solution.', 'polite requests and modals'),
    ],
  },
  {
    id: 'B2', name: 'Upper intermediate', goal: 'Speak fluently, argue a point and understand detail.',
    units: [
      unit('Debating', 'I can argue for and against an idea.', 'linking words for contrast and addition'),
      unit('Regrets and lessons', 'I can say what should have happened.', 'third conditional, should have'),
      unit('Presentations', 'I can give a clear, organised presentation.', 'signposting language'),
      unit('Negotiating', 'I can suggest, agree and disagree politely.', 'gerunds and infinitives'),
      unit('Technology and society', 'I can discuss effects and causes.', 'relative clauses'),
      unit('Professional email', 'I can write clear and polite work messages.', 'formal and informal register'),
      unit('Speculating', 'I can guess about the past and present.', 'modals of deduction'),
      unit('Phrasal verbs at work', 'I can understand and use common phrasal verbs.', 'phrasal verbs'),
    ],
  },
  {
    id: 'C1', name: 'Advanced', goal: 'Express complex ideas smoothly and understand implied meaning.',
    units: [
      unit('Nuance and hedging', 'I can soften or strengthen what I say.', 'hedging and boosting language'),
      unit('Emphasis', 'I can stress the most important idea.', 'cleft sentences and inversion'),
      unit('Leading a discussion', 'I can manage a meeting and handle interruptions.', 'discourse markers'),
      unit('Idioms in context', 'I can use idioms naturally.', 'common idioms and collocations'),
      unit('Reading between the lines', 'I can understand attitude and hints.', 'indirect language'),
      unit('Persuasive speaking', 'I can persuade an audience.', 'rhetorical devices'),
      unit('Reports and proposals', 'I can write a structured, formal report.', 'nominalisation'),
      unit('Difficult conversations', 'I can give critical feedback with tact.', 'diplomatic language'),
    ],
  },
  {
    id: 'C2', name: 'Proficient, near-native', goal: 'Understand almost everything and express fine shades of meaning.',
    units: [
      unit('Humour and irony', 'I can understand and use irony and wordplay.', 'irony, sarcasm and understatement'),
      unit('Culture and references', 'I can follow cultural references and sayings.', 'proverbs and allusions'),
      unit('Accents and fast speech', 'I can follow fast, informal speech.', 'connected speech and reductions'),
      unit('Precise word choice', 'I can choose between words with similar meanings.', 'connotation and register'),
      unit('Storytelling', 'I can tell a story that holds attention.', 'narrative tenses and style'),
      unit('Abstract topics', 'I can discuss ethics, science and ideas in depth.', 'complex sentence structure'),
      unit('Speaking without preparation', 'I can speak well on any topic without notice.', 'structuring spontaneous speech'),
      unit('Writing with style', 'I can write in different styles for different readers.', 'tone and rhythm'),
    ],
  },
];

// answer is the position of the right option. say = a sentence that is played, not shown.
const q = (question, options, answer, say) => ({ question, options, answer, say });

// Four questions for each level, A1 first.
const PLACEMENT = [
  [
    q('I ___ from India.', ['am', 'is', 'are'], 0),
    q('She ___ two children.', ['have', 'has', 'having'], 1),
    q('When does the shop open?', ['At five', 'At nine', 'At seven'], 1, 'The shop opens at nine o\'clock.'),
    q('There is ___ apple on the table.', ['an', 'a', 'some'], 0),
  ],
  [
    q('Yesterday I ___ to the market.', ['go', 'went', 'gone'], 1),
    q('This bag is ___ than that one.', ['cheap', 'cheapest', 'cheaper'], 2),
    q('Why can\'t the speaker come?', ['They are travelling', 'They are working late', 'They have to see a doctor'], 2, 'I\'m sorry, I can\'t come on Friday, because I have to see the doctor.'),
    q('I have lived here ___ 2020.', ['since', 'for', 'from'], 0),
  ],
  [
    q('If it rains tomorrow, we ___ at home.', ['stayed', 'will stay', 'would stay'], 1),
    q('I am looking forward to ___ you.', ['see', 'seeing', 'have seen'], 1),
    q('What happened to the meeting?', ['It was cancelled', 'It started early', 'It was delayed'], 2, 'The meeting was supposed to start at ten, but it has been put off until after lunch.'),
    q('The report ___ by the team last week.', ['was written', 'has written', 'is writing'], 0),
  ],
  [
    q('If I ___ about the traffic, I would have left earlier.', ['knew', 'had known', 'have known'], 1),
    q('He suggested ___ the release until Monday.', ['to delay', 'delay to', 'delaying'], 2),
    q('What does the speaker mean?', ['The project was a great success', 'The project was disappointing but not a complete failure', 'The project was never finished'], 1, 'I wouldn\'t say the project failed, but it certainly didn\'t live up to our expectations.'),
    q('___ the heavy rain, the match continued.', ['Despite', 'Although', 'However'], 0),
  ],
  [
    q('Not only ___ the deadline, but they also went over budget.', ['they missed', 'did they miss', 'they did miss'], 1),
    q('Her argument was so ___ that nobody could disagree.', ['compulsory', 'complacent', 'compelling'], 2),
    q('What is the speaker\'s view?', ['Full support for the proposal', 'Complete rejection of it', 'It has value, but the timeline is a worry'], 2, 'To be fair, the proposal has its merits. That said, I have serious reservations about the timeline.'),
    q('It is high time the company ___ its security policy.', ['reviewed', 'reviews', 'will review'], 0),
  ],
  [
    q('___ had I sat down when the phone rang.', ['Hardly', 'Only', 'Rarely'], 0),
    q('The reply was deliberately ___, so nobody knew her position.', ['unequivocal', 'equivocal', 'equitable'], 1),
    q('What does the speaker suggest?', ['Someone should have phoned', 'It was good that nobody phoned', 'The speaker has no opinion'], 0, 'Far be it from me to criticise, but one might have thought a quick phone call wouldn\'t have gone amiss.'),
    q('"He is, to all intents and purposes, the head of the firm." What does this mean?', ['He is officially the head', 'In practice he is the head', 'He is the head for a short time'], 1),
  ],
];

const LISTENING_KINDS = ['Everyday conversation', 'Phone call', 'Office meeting', 'Job interview', 'News report', 'Short story', 'Announcement', 'Lecture', 'Debate'];

// Which grammar lesson helps with each kind of mistake.
const MISTAKE_TOPICS = {
  'tenses': 'Choosing the right tense',
  'articles': 'A, an, the',
  'prepositions': 'In, on, at and other prepositions',
  'word choice': 'Choosing the right word',
  'word order': 'Word order in sentences and questions',
  'plural or singular': 'Singular and plural',
  'subject-verb agreement': 'Subject and verb agreement',
  'other': 'Common mistakes of Hindi speakers',
};
