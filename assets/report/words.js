// The fixed words of the page: data and small pure functions. What one person did comes from journey.json and story.json.
export const TABS = [
  { id: 'recap', name: 'Recap', day: 'One year. Every turn in the road.', night: 'Sit by the fire. This is how the year went.' },
  { id: 'journey', name: 'Journey', day: 'The road is open. Look how far the traveller came.', night: 'Count the lanterns. Each one is a day on the road.' },
  { id: 'achievements', name: 'Achievements', day: 'Open the bags. This is what the traveller carried home.', night: "By lantern light, the traveller lays out the year's treasures." },
  { id: 'character', name: 'Character', day: 'Who walked this road?', night: 'Look into the water. Who looks back?' },
  { id: 'glimmers', name: 'Glimmers', day: 'Some moments caught the sun.', night: 'Hold still. The fireflies are coming out.' },
  { id: 'stumbles', name: 'Stumbles', day: 'Not every step was a good one.', night: 'Mind the roots. The traveller fell here.' },
  { id: 'wisdom', name: 'Wisdom', day: 'What the road taught.', night: 'What the forest whispered.' },
]

// Less than 11 months is not called a year.
export const short = months => months < 11
export const title = months => short(months) ? 'One road' : 'One year'
export function opening(id, world, months = 12) {
  const line = TABS.find(t => t.id === id)[world]
  return short(months) ? line.replace('One year', 'One road').replace('the year went', 'the road went').replace("the year's", "the road's") : line
}

export const FAMILIES = {
  skywatchers: { name: 'Skywatchers', about: 'plan and wonder' },
  roadmakers: { name: 'Roadmakers', about: 'plan and deliver' },
  wanderers: { name: 'Wanderers', about: 'start and wonder' },
  riders: { name: 'Riders', about: 'start and deliver' },
}

const type = (family, name, line, gift, shadow) => ({ family, name, line, gift, shadow })
export const TYPES = {
  MCWR: type('skywatchers', 'The Lorekeeper', 'Knows the route, and the story behind every stone on it.', 'Understands one thing deeply', 'May study when it is time to walk'),
  MCWB: type('skywatchers', 'The Mapmaker', 'Draws every land they pass, and asks how it got its shape.', 'Connects distant places', 'The maps pile up while the roads wait'),
  MFWR: type('skywatchers', 'The Star Reader', 'Sets the course, lets the ship sail and reads the sky.', 'Stays calm and sees far', 'Notices late that the ship has turned'),
  MFWB: type('skywatchers', 'The Navigator', 'Guides many ships by one sky.', 'Sees patterns others miss', 'Stands far from every deck'),
  MCHR: type('roadmakers', 'The Pathfinder', 'Draws the route and walks it, step by step, to the end.', 'Arrives where they meant to', 'Trusts the map more than the ground'),
  MCHB: type('roadmakers', 'The Quartermaster', 'Keeps every camp supplied and every list in order.', 'Moves many things without losing one', 'Every camp waits for the same person'),
  MFHR: type('roadmakers', 'The Bridge Builder', 'Makes one good plan, then lets the work reach the other side.', 'Big results from few words', 'Finds the crack only at the end'),
  MFHB: type('roadmakers', 'The Caravan Leader', 'Sends out many wagons, each with its own map.', 'Reaches many places at once', 'Some wagons wait at the gate'),
  PCWR: type('wanderers', 'The Riddle Solver', 'Starts walking, and asks a question at every turn.', 'Learns on the road', 'The road grows longer than it was'),
  PCWB: type('wanderers', 'The Herbalist', 'Picks something useful from every field.', 'Brings home surprising ideas', 'A full basket, few finished meals'),
  PFWR: type('wanderers', 'The Deep Diver', 'Jumps into one lake and lets the water show the way.', 'Finds what nobody looked for', 'Loses track of time below'),
  PFWB: type('wanderers', 'The Cloud Chaser', 'Follows every interesting cloud and lets it drift.', 'Open to everything', 'Few places become home'),
  PCHR: type('riders', 'The Trailblazer', 'Cuts a road by walking it, one hand on the axe.', 'Fast, and first to see a problem', 'Some paths must be cut twice'),
  PCHB: type('riders', 'The Firestarter', 'Lights a fire at every camp and keeps them all burning.', 'Gets anything going', 'Too many fires for one person'),
  PFHR: type('riders', 'The Sailor', 'Lifts the sail and lets the wind do the work.', 'Goes far with little effort', 'The wind may choose the harbour'),
  PFHB: type('riders', 'The Storm Rider', 'Rides many winds and sees which one carries.', 'Speed nobody matches', 'Some landings are hard'),
}

// The companion begins, leads and looks differently, and moves the same way.
const OTHER = { M: 'P', P: 'M', C: 'F', F: 'C', W: 'H', H: 'W' }
export const companion = code => [...code.slice(0, 3)].map(l => OTHER[l]).join('') + code[3]

// Each side is a style. Neither way is better. `ask` is put to the person when the history cannot answer.
export const SIDES = {
  begin: { question: 'How do you begin?', measure: 'Messages that plan first', line: 'Map from 8%', ask: 'Before you start, do you plan the route or just start walking?',
    ways: { M: { name: 'Map', means: 'Plans the route first' }, P: { name: 'Path', means: 'Starts walking' } } },
  lead: { question: 'How do you lead?', measure: 'Steps the AI takes per message, in the middle chat', line: 'Free from 8', ask: 'Do you guide the AI every few steps, or let it run far?',
    ways: { C: { name: 'Close', means: 'Guides every few steps' }, F: { name: 'Free', means: 'Lets the AI run far' } } },
  look: { question: 'What do you look for?', measure: 'Messages that ask to understand', line: 'Wonder from 20%', ask: 'Do you more often ask why and how, or go straight for the result?',
    ways: { W: { name: 'Wonder', means: 'Asks why and how' }, H: { name: 'Harvest', means: 'Goes for the result' } } },
  move: { question: 'How do you move?', measure: 'Projects per day', line: 'River up to 2', ask: 'On a normal day, do you work on one project or many?',
    ways: { R: { name: 'River', means: 'One project at a time' }, B: { name: 'Breeze', means: 'Many at once' } } },
}

export const SKY = {
  sun: { name: 'Sun', under: 'under the Sun', means: 'Most messages come from 6:00 to 18:00.' },
  moon: { name: 'Moon', under: 'under the Moon', means: 'At least half of the messages come from 18:00 to 6:00.' },
}
export const typeName = (code, sky) => `${TYPES[code].name}, ${SKY[sky].under}`

export const FIRST_STEPS = { name: 'The First Steps', line: 'Has just left the village.', why: 'A type appears after 14 days on the road.' }

export const HABITS = {
  clear: { name: 'Clear requests', question: 'Do the messages give a result, a limit or a reason?' },
  proof: { name: 'Asking for proof', question: 'Do they ask for a test or a check?' },
  understand: { name: 'Asking to understand', question: 'Do they ask why and how?' },
  plan: { name: 'Planning first', question: 'Is there a plan before the work starts?' },
  wrong: { name: 'Speaking up', question: 'Do they say when something is wrong?' },
  control: { name: 'Staying in control', question: 'Do they stop or correct the AI while it works?' },
  focus: { name: 'Focus', question: 'How many projects in one day?' },
}

// One sentence for each picture.
export const CAPTIONS = {
  trail: 'Each step on the trail is one week.',
  hills: 'Each hill is one month, and a higher hill means more messages.',
  quests: 'Each dot is one chat, and orange dots are still waiting.',
  habits: 'Seven habits, and a habit that reaches further is stronger.',
  numbers: 'Three numbers from the road.',
  calendar: 'Every day is one square, and a bigger square means a busier day.',
  clock: 'When the messages were sent, hour by hour.',
  turns: 'The moments when the road changed.',
  months: 'What was made each month: switch between code and features.',
  chats: 'How each chat ended.',
  craft: 'How the way of making code changed.',
  sides: 'Each dot shows where the traveller stands, and the mark in the middle is the line.',
  companion: 'The type that walks well with this one.',
  then: 'Each habit at the start and now.',
  glimmers: 'One light for each good moment.',
  stumbles: 'One mark for each fall.',
  lessons: 'Lessons to keep.',
  goals: 'Each trail goes from today to the goal.',
  carry: 'Two sentences to copy into your next chat.',
}

export const SENTENCES = {
  moreCode: 'More code is not more value, and time saved cannot be measured here.',
  notATest: 'This shows how someone works with AI. It is not a personality test.',
  forFun: 'This is for fun. Nothing here is measured.',
  firstGuess: 'This is a first guess. The full reading checks it with 200 messages or more.',
  noScore: 'There is no total score in a quick journey.',
  unlit: 'Ask for the full reading to light them.',
  notMeasured: 'This could not be measured.',
  estimate: 'Talk time is an estimate. Pauses longer than 15 minutes are left out.',
  reading: 'Why it changed is a reading, not a fact.',
  lines: 'The lines between weak and strong were chosen for this review. There is no official pass mark.',
  rest: 'Rest is part of the road.',
  warning: 'Do this today',
}
export const closeTo = code => `Close to ${TYPES[code].name}.`

// What a part says when it has nothing to show, and what would fill it.
export const EMPTY = {
  story: 'The story is not written yet. Ask your AI to write it.',
  code: 'No saved code was found. Run the code count in a folder with git to fill this.',
  craft: 'There is not enough code to compare yet. More saved changes will fill this.',
  quests: 'No chats have been read yet. The full reading fills this.',
  habits: 'The habits are not lit yet. Ask for the full reading to light them.',
  type: 'There is no type yet. Answer the questions about the missing sides to get one.',
  turns: 'No turning point yet. A longer road will show one.',
  months: 'No months to show yet. A longer history will fill this.',
  glimmers: 'No glimmers yet. They appear when the story is written.',
  stumbles: 'No stumbles were found in this history.',
  lessons: 'No lessons yet. They appear when the story is written.',
  goals: 'No goals yet. Ask your AI to set some with you.',
}

// The summary on top of Recap, from `conclusion` in story.json.
export const CONCLUSION = { good: 'What went well', gap: 'What did not', next: 'What to do next' }

// The main finding of a tab in one plain sentence. `n` holds the counts.
const many = (n, one, more = one + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? one : more}`
export const FINDINGS = {
  journey: n => `The traveller walked ${n.on} of ${many(n.total, 'day')}.`,
  changes: n => `The traveller saved ${many(n.changes, 'change')} and added ${many(n.features, 'feature')}.`,
  chats: n => `The traveller worked through ${many(n.chats, 'chat')}.`,
  character: n => `The traveller is ${n.name}.`,
  firstSteps: () => 'The traveller is still taking the first steps.',
  glimmers: n => `The story names ${many(n.count, 'thing')} the traveller did well.`,
  stumbles: n => `The story names ${many(n.count, 'fall')} or weak ${n.count === 1 ? 'habit' : 'habits'}, each with a lesson.`,
  wisdom: n => `The road leaves ${many(n.lessons, 'lesson')} and ${many(n.goals, 'goal')}.`,
}

// Short labels on the pictures.
export const LABELS = {
  walked: 'days on the road', messages: 'messages', changes: 'saved changes', chats: 'chats',
  busiestWeek: 'in the busiest week', weekOf: 'Week of', turn: 'Turning point', waiting: 'waiting for you', others: 'the others',
  calendar: 'The year', rest: 'rest', quiet: 'quieter', busy: 'busier',
  clock: 'The hours', night: 'night', atNight: 'from 0:00 to 6:00',
  walks: 'Longest walk', rests: 'Longest rest', days: 'days', day: 'day', turns: 'Turning points', previous: 'Previous', next: 'Next',
  months: 'What was made', code: 'Code', features: 'Features', lines: 'lines added', added: 'features added',
  outcomes: 'How chats ended', done: 'Done', mostly: 'Mostly done', notDone: 'Not done', talk: 'Talk only',
  craft: 'Craft', per_active_day: 'Saved changes in a working day', with_tests_pct: 'Changes with tests', fix_pct: 'Changes that fix something', undo_pct: 'Changes undone',
  sides: 'Four sides', closeCall: 'Close call', told: 'You told us', line: 'Line', also: 'Also close to', companion: 'Companion', gift: 'Gift', shadow: 'Shadow',
  then: 'Seven habits', before: 'at the start', now: 'now', unlit: 'not lit', of: 'of', questions: 'Three questions', ask: 'To find the type, answer these',
  lesson: 'Lesson', lessons: 'Lessons', goals: 'Goals', today: 'Today', goal: 'Goal', carry: 'Take with you', copy: 'Copy', copied: 'Copied', byHand: 'Select the text and copy it by hand',
}
export const UNITS = { clear: 'of 100 messages', proof: 'of 100 messages', understand: 'of 100 messages', plan: 'of 100 messages', wrong: 'of 100 messages', control: 'stops or corrections per 100 messages', focus: 'projects a day' }
