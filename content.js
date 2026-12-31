'use strict';
// Built-in topics. The AI can create more, so these are only the starting point.

const FREE_TALK = {
  title: 'Free talk',
  role: 'A friendly talk about anything the learner likes.',
  opener: 'Hello! I am Asha, your English teacher. How was your day?',
};

const scene = (title, role, opener) => ({ title, role, opener });

const CATEGORIES = [
  {
    name: 'Daily life', hindi: 'रोज़ की ज़िंदगी', icon: '🏠',
    scenes: [
      scene('Morning routine', 'You are a friend asking about the learner\'s morning.', 'Good morning! What time did you wake up today?'),
      scene('Food and cooking', 'You are a neighbour who loves food.', 'Something smells nice! What are you cooking today?'),
      scene('Family and home', 'You are a new friend asking about family.', 'Tell me about your family. Who lives with you?'),
      scene('Weekend plans', 'You are a colleague chatting about the weekend.', 'The weekend is near! Do you have any plans?'),
    ],
    sentences: [
      'I usually wake up at six in the morning.',
      'Could you please pass me the salt?',
      'I am going to the market to buy some vegetables.',
      'What would you like to have for dinner?',
      'I had a very busy day, so I am a little tired.',
      'Can you remind me to pay the electricity bill?',
    ],
  },
  {
    name: 'Friends and small talk', hindi: 'बातचीत', icon: '💬',
    scenes: [
      scene('Meeting someone new', 'You are meeting the learner for the first time at a party.', 'Hi there! I don\'t think we have met. I am Sam. What is your name?'),
      scene('Movies and hobbies', 'You are a friend talking about films and hobbies.', 'I watched a great film last night. What kind of films do you like?'),
      scene('Sharing opinions', 'You are a friend who asks for opinions and politely disagrees sometimes.', 'Some people say working from home is better. What do you think?'),
    ],
    sentences: [
      'It is nice to meet you.',
      'I have not seen you for a long time.',
      'What do you do in your free time?',
      'I agree with you, but I see it a little differently.',
      'Sorry, could you say that again, please?',
      'That sounds like a great idea.',
    ],
  },
  {
    name: 'Travel around the world', hindi: 'यात्रा', icon: '✈️',
    scenes: [
      scene('Airport check-in', 'You are an airline check-in officer.', 'Good afternoon. May I see your passport and ticket, please?'),
      scene('Immigration', 'You are a polite immigration officer in another country.', 'Hello. What is the purpose of your visit?'),
      scene('Hotel', 'You are a hotel receptionist in London.', 'Welcome to our hotel. Do you have a booking?'),
      scene('Asking directions', 'You are a local person on a street in New York.', 'You look a little lost. Can I help you?'),
      scene('Restaurant', 'You are a waiter in a restaurant in Sydney.', 'Good evening! Are you ready to order?'),
    ],
    sentences: [
      'Where is the nearest railway station?',
      'I would like a window seat, please.',
      'How much does a ticket to the city centre cost?',
      'I have booked a room for three nights.',
      'My luggage has not arrived yet.',
      'Could we have the bill, please?',
    ],
  },
  {
    name: 'Practical life', hindi: 'काम की बातें', icon: '🛒',
    scenes: [
      scene('At the bank', 'You are a bank officer.', 'Good morning. How may I help you today?'),
      scene('Visiting a doctor', 'You are a doctor. This is only English practice, not medical advice.', 'Please sit down. What problem are you having?'),
      scene('Phone complaint', 'You are a customer care agent for an internet company.', 'Thank you for calling. What seems to be the problem?'),
      scene('Shopping and returns', 'You are a shop assistant.', 'Hello! Are you looking for something special?'),
      scene('School meeting', 'You are a teacher at a parent meeting.', 'Thank you for coming. Do you have any questions about your child?'),
    ],
    sentences: [
      'I would like to open a savings account.',
      'I have had a headache since yesterday.',
      'My internet connection is not working.',
      'Can I exchange this for a bigger size?',
      'Could you explain the charges to me?',
      'I would like to make an appointment for Monday.',
    ],
  },
  {
    name: 'Job interview', hindi: 'इंटरव्यू', icon: '🎯',
    scenes: [
      scene('HR interview', 'You are an HR interviewer. Ask one common HR question at a time and give short feedback on each answer.', 'Welcome. To begin, please tell me about yourself.'),
      scene('Technical interview', 'You are a senior engineer interviewing a Java developer. Ask one technical question at a time.', 'Let us start. Can you describe a project you worked on recently?'),
      scene('Manager round', 'You are a hiring manager asking about teamwork, problems and deadlines.', 'Tell me about a difficult problem you solved at work.'),
      scene('Salary discussion', 'You are a recruiter discussing salary and notice period.', 'We are happy with your interviews. What salary do you expect?'),
    ],
    sentences: [
      'I have more than five years of experience in this field.',
      'My main strength is solving problems calmly.',
      'I am looking for a role where I can learn and grow.',
      'In my current job, I am responsible for several services.',
      'We finished the project before the deadline.',
      'Do you have any questions about my experience?',
    ],
  },
  {
    name: 'Business and office', hindi: 'ऑफ़िस', icon: '💼',
    scenes: [
      scene('Team meeting', 'You are a manager leading a team meeting.', 'Let us begin. Can you give us an update on your work?'),
      scene('Client call', 'You are a client who wants to know the project status.', 'Hi, thanks for joining. Are we on track for the release date?'),
      scene('Negotiation', 'You are a supplier negotiating price and timeline.', 'We can deliver in eight weeks. Does that work for you?'),
      scene('Presentation practice', 'You are the audience of the learner\'s presentation and ask questions.', 'We are ready. What is your presentation about?'),
      scene('Asking for leave', 'You are the learner\'s manager.', 'Hi, you wanted to talk to me?'),
    ],
    sentences: [
      'Let me share my screen with everyone.',
      'I will send you the details by the end of the day.',
      'Could we move the meeting to tomorrow afternoon?',
      'Just to confirm, the release is planned for Friday.',
      'I am afraid we need two more days to finish testing.',
      'Thank you for your time, and have a great day.',
    ],
  },
  {
    name: 'Software and IT', hindi: 'सॉफ़्टवेयर', icon: '💻',
    scenes: [
      scene('Daily standup', 'You are a scrum master in a daily standup.', 'Good morning. What did you do yesterday, and what will you do today?'),
      scene('Production problem', 'You are an incident manager asking about a billing system failure.', 'Customers are seeing billing errors. What do we know so far?'),
      scene('Code review', 'You are a teammate reviewing the learner\'s code change.', 'I looked at your pull request. Can you explain why you made this change?'),
      scene('Explain a design', 'You are an architect asking about an API design.', 'Please walk me through your design. What does the service do?'),
    ],
    sentences: [
      'I am working on a bug in the billing service.',
      'The issue happens only in the production environment.',
      'I have raised a pull request, so please review it.',
      'We need to roll back the last deployment.',
      'The root cause was a missing null check.',
      'I will update the ticket after testing the fix.',
    ],
  },
  {
    name: 'Engineering', hindi: 'इंजीनियरिंग', icon: '⚙️',
    scenes: [
      scene('Project site review', 'You are a chief engineer reviewing a project.', 'Show me the progress. What has been completed this week?'),
      scene('Explain how it works', 'You are a curious engineer asking how a machine or system works.', 'Choose any machine you know. Can you explain how it works?'),
      scene('Safety discussion', 'You are a safety officer.', 'Before we start, what risks do you see in this work?'),
    ],
    sentences: [
      'The design must meet all safety requirements.',
      'We measured the temperature several times.',
      'This component is under too much pressure.',
      'The prototype performed better than expected.',
      'We should inspect the equipment regularly.',
      'Efficiency improved after we changed the material.',
    ],
  },
  {
    name: 'Science and research', hindi: 'विज्ञान', icon: '🔬',
    scenes: [
      scene('Explain your research', 'You are a professor asking about a research topic.', 'Which science topic interests you, and why?'),
      scene('Discuss artificial intelligence', 'You are a scientist discussing artificial intelligence.', 'AI is changing many jobs. How do you think it will change yours?'),
      scene('Space and nature', 'You are a science teacher talking about space and the environment.', 'Would you like to travel to space? Why or why not?'),
    ],
    sentences: [
      'Our hypothesis was supported by the data.',
      'The experiment was repeated under the same conditions.',
      'Climate change affects people all over the world.',
      'The results suggest that further research is needed.',
      'Water boils at one hundred degrees Celsius at sea level.',
      'Artificial intelligence learns patterns from data.',
    ],
  },
];

const GRAMMAR_TOPICS = [
  'Am, is, are', 'Simple present', 'Present continuous', 'Simple past', 'Present perfect',
  'Future with will and going to', 'A, an, the', 'In, on, at', 'Asking questions',
  'Can, could, may, should', 'Singular and plural', 'If sentences', 'Passive voice',
  'Reported speech', 'Polite English', 'Common mistakes of Hindi speakers',
];

const WORD_TYPES = ['useful words', 'phrases', 'phrasal verbs', 'idioms', 'action verbs', 'describing words'];

// Daily activities told step by step.
const routine = (icon, title, hindi, steps) => ({ icon, title, hindi, steps });

const ROUTINES = [
  routine('🫖', 'Making masala tea', 'मसाला चाय बनाना', [
    'First, I boil some water in a small pan.',
    'Next, I crush ginger and cardamom and add them to the water.',
    'Then I put in two spoons of tea leaves.',
    'After that, I pour in milk and sugar.',
    'I let the tea boil until it turns dark brown.',
    'Finally, I strain it into cups and serve it hot.',
  ]),
  routine('👔', 'Getting ready for work', 'काम के लिए तैयार होना', [
    'My alarm rings at half past six, and I switch it off.',
    'I drink a glass of water and stretch for a few minutes.',
    'Then I have a bath and put on fresh clothes.',
    'While eating breakfast, I check my calendar for meetings.',
    'I pack my laptop, charger and identity card.',
    'Before leaving, I make sure the gas and lights are off.',
  ]),
  routine('🚇', 'Travelling by metro', 'मेट्रो से सफ़र', [
    'I walk to the nearest metro station.',
    'I tap my card at the entry gate.',
    'Then I check the board to find the right platform.',
    'I wait behind the yellow line until the doors open.',
    'I change trains at the interchange station.',
    'At my stop, I tap out and take the exit near my office.',
  ]),
  routine('📱', 'Paying with your phone', 'फ़ोन से भुगतान करना', [
    'First, I open the payment app on my phone.',
    'I scan the code at the shop counter.',
    'I check that the shop name is correct.',
    'Then I type the amount and enter my secret number.',
    'I never share that number with anyone.',
    'Finally, I show the success message to the shopkeeper.',
  ]),
  routine('🛵', 'Ordering food online', 'ऑनलाइन खाना मँगाना', [
    'I open the food app and search for a restaurant.',
    'I read a few reviews before choosing a dish.',
    'Next, I add the items to my cart.',
    'I confirm my address and apply a discount offer.',
    'After paying, I follow the delivery on the map.',
    'When the rider arrives, I collect the packet and thank him.',
  ]),
  routine('🧺', 'Washing clothes', 'कपड़े धोना', [
    'First, I separate the white clothes from the coloured ones.',
    'I empty all the pockets.',
    'Then I load the washing machine and add detergent.',
    'I choose a gentle programme and press start.',
    'When it beeps, I hang the clothes in the sun.',
    'Once they are dry, I fold them and put them away.',
  ]),
  routine('🎧', 'Joining an online meeting', 'ऑनलाइन मीटिंग', [
    'I open the invitation a few minutes early.',
    'I check that my microphone and camera are working.',
    'Then I join the call and greet everyone.',
    'I stay on mute while others are speaking.',
    'When it is my turn, I give a short update.',
    'At the end, I note my action items and say goodbye.',
  ]),
  routine('🛒', 'Buying vegetables', 'सब्ज़ी खरीदना', [
    'I take a cloth bag and go to the evening market.',
    'I ask the seller for the price of tomatoes.',
    'Then I pick the firm and fresh ones.',
    'I ask him to weigh one kilo of onions.',
    'I politely ask if he can reduce the price a little.',
    'I pay, count my change and walk home.',
  ]),
  routine('🪥', 'Brushing my teeth', 'दाँत साफ़ करना', [
    'I squeeze a little toothpaste onto my brush.',
    'I brush in small circles for about two minutes.',
    'I clean the back teeth carefully.',
    'Then I rinse my mouth with water.',
    'Last, I wash the brush and put it back in the holder.',
  ]),
  routine('🚿', 'Having a bath', 'नहाना', [
    'I fill a bucket with warm water.',
    'First, I wet my hair and apply shampoo.',
    'Then I scrub my arms and legs with soap.',
    'I rinse off all the foam.',
    'Finally, I dry myself and hang the towel up.',
  ]),
  routine('🍳', 'Making an omelette', 'ऑमलेट बनाना', [
    'I crack two eggs into a bowl.',
    'I add chopped onion, green chilli and a pinch of salt.',
    'Then I beat the mixture with a fork.',
    'I heat a little oil in the pan and pour the eggs in.',
    'When one side turns golden, I flip it over.',
    'I slide it onto a plate and eat it with bread.',
  ]),
  routine('🚌', 'Catching a bus', 'बस पकड़ना', [
    'I wait at the bus stop near my house.',
    'I check the route number before getting on.',
    'I ask the conductor for one ticket to the station.',
    'I find an empty seat by the window.',
    'Before my stop, I move towards the door.',
    'I get down only after the bus stops completely.',
  ]),
  routine('🍽️', 'Washing the dishes', 'बर्तन धोना', [
    'First, I throw the leftover food into the bin.',
    'I soak the greasy pans in hot water.',
    'Then I scrub each plate with a sponge.',
    'I rinse everything under the tap.',
    'I leave them on the rack to dry.',
  ]),
  routine('🏦', 'Visiting a bank', 'बैंक जाना', [
    'I take a token and wait for my number.',
    'I tell the officer that I want to update my address.',
    'I fill in the form in capital letters.',
    'I attach a copy of my identity proof.',
    'The officer checks my documents and stamps the slip.',
    'I keep the receipt safe.',
  ]),
  routine('📞', 'Calling a friend', 'दोस्त को फ़ोन करना', [
    'I find my friend\'s name in my contacts.',
    'I press the call button and wait while it rings.',
    'When she picks up, I say hello and ask how she is.',
    'We talk about our plans for the weekend.',
    'If the network is weak, I offer to call back.',
    'Before hanging up, I say that we will meet soon.',
  ]),
  routine('🛏️', 'Going to bed', 'सोने जाना', [
    'I finish dinner at least an hour before sleeping.',
    'I lock the front door and switch off the lights.',
    'I plug in my phone away from the bed.',
    'I set an alarm for the morning.',
    'Then I read a few pages of a book.',
    'Soon I feel sleepy and close my eyes.',
  ]),
];

// Key words for each routine, written as english:hindi.
const ROUTINE_WORDS = {
  'Making masala tea': ['boil:उबालना', 'crush:कूटना', 'pour:डालना', 'strain:छानना', 'serve:परोसना'],
  'Getting ready for work': ['stretch:अंगड़ाई लेना', 'fresh:ताज़ा', 'calendar:कैलेंडर', 'pack:सामान रखना', 'make sure:पक्का करना'],
  'Travelling by metro': ['platform:प्लेटफ़ॉर्म', 'entry gate:प्रवेश द्वार', 'interchange:लाइन बदलने का स्टेशन', 'exit:बाहर का रास्ता', 'wait:इंतज़ार करना'],
  'Paying with your phone': ['scan:स्कैन करना', 'counter:काउंटर', 'amount:रकम', 'secret:गुप्त', 'success:सफलता'],
  'Ordering food online': ['review:राय', 'cart:टोकरी', 'discount:छूट', 'delivery:पहुँचाना', 'collect:लेना'],
  'Washing clothes': ['separate:अलग करना', 'empty:खाली करना', 'detergent:कपड़े धोने का पाउडर', 'hang:टाँगना', 'fold:तह करना'],
  'Joining an online meeting': ['invitation:निमंत्रण', 'greet:अभिवादन करना', 'mute:आवाज़ बंद', 'turn:बारी', 'update:ताज़ा जानकारी'],
  'Buying vegetables': ['seller:बेचने वाला', 'firm:सख़्त', 'weigh:तौलना', 'reduce:कम करना', 'change:खुले पैसे'],
  'Brushing my teeth': ['squeeze:दबाना', 'toothpaste:टूथपेस्ट', 'circle:गोला', 'rinse:कुल्ला करना', 'holder:रखने का स्टैंड'],
  'Having a bath': ['bucket:बाल्टी', 'wet:गीला करना', 'scrub:रगड़ना', 'foam:झाग', 'towel:तौलिया'],
  'Making an omelette': ['crack:फोड़ना', 'chopped:कटा हुआ', 'pinch:चुटकी', 'beat:फेंटना', 'flip:पलटना'],
  'Catching a bus': ['route:रास्ता', 'conductor:कंडक्टर', 'empty seat:खाली सीट', 'towards:की ओर', 'completely:पूरी तरह'],
  'Washing the dishes': ['leftover:बचा हुआ', 'soak:भिगोना', 'greasy:चिकना', 'sponge:स्पंज', 'rack:बर्तन रखने का स्टैंड'],
  'Visiting a bank': ['token:टोकन', 'capital letters:बड़े अक्षर', 'attach:साथ लगाना', 'identity proof:पहचान पत्र', 'receipt:रसीद'],
  'Calling a friend': ['contacts:संपर्क सूची', 'ring:घंटी बजना', 'pick up:फ़ोन उठाना', 'call back:दोबारा फ़ोन करना', 'hang up:फ़ोन रखना'],
  'Going to bed': ['lock:ताला लगाना', 'switch off:बंद करना', 'plug in:चार्ज पर लगाना', 'set an alarm:अलार्म लगाना', 'sleepy:नींद आना'],
};
