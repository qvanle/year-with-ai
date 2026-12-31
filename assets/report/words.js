// The fixed words of the page: data and small pure functions. What one person did comes from journey.json and story.json.
export const TABS = [
  { id: 'recap', name: 'Recap', day: 'One year. Every turn in the road.', night: 'Sit by the fire. This is how the year went.' },
  { id: 'journey', name: 'Journey', day: 'The road is open. Look how far the traveller came.', night: 'Count the lanterns. Each one is a day on the road.' },
  { id: 'achievements', name: 'Achievements', day: 'Open the bags. This is what the traveller carried home.', night: "By lantern light, the traveller lays out the year's treasures." },
  { id: 'glimmers', name: 'Glimmers', day: 'Some moments caught the sun.', night: 'Hold still. The fireflies are coming out.' },
  { id: 'stumbles', name: 'Stumbles', day: 'Not every step was a good one.', night: 'Mind the roots. The traveller fell here.' },
  { id: 'wisdom', name: 'Wisdom', day: 'What the road taught.', night: 'What the forest whispered.' },
  { id: 'character', name: 'Character', day: 'Who walked this road?', night: 'Look into the water. Who looks back?' },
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
  clear: { name: 'Clear requests', short: 'Clear', question: 'Do the messages give a result, a limit or a reason?' },
  proof: { name: 'Asking for proof', short: 'Proof', question: 'Do they ask for a test or a check?' },
  understand: { name: 'Asking to understand', short: 'Why', question: 'Do they ask why and how?' },
  plan: { name: 'Planning first', short: 'Plan', question: 'Is there a plan before the work starts?' },
  wrong: { name: 'Speaking up', short: 'Speak up', question: 'Do they say when something is wrong?' },
  control: { name: 'Staying in control', short: 'Control', question: 'Do they stop or correct the AI while it works?' },
  focus: { name: 'Focus', short: 'Focus', question: 'How many projects in one day?' },
}

// What a drawing says to a screen reader.
export const CAPTIONS = {
  clock: 'When the messages were sent, hour by hour.',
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
// Every chart: one line that says how to read it (12 words at most), and at most two sentences that open on a tap:
// what it says about this traveller, with their numbers, and why it matters. No count of one single day:
// these words are used on a shared page too.
const n0 = v => v.toLocaleString('en-US')
export const CHARTS = {
  sun: { line: () => 'Each ray is one day. A longer ray is busier.',
    more: n => [`Work happened on ${n0(n.on)} of ${n0(n.total)} days, ${n0(n.walk)} in a row at best.`, 'The gaps are rest, and rest is part of the road.'] },
  good: { line: n => ({ change: 'Left is the start, right is now. Higher means more.', share: 'A hundred dots, and the filled ones are what went well.', count: 'Each dot is one good moment. More dots mean more.' })[n.kind],
    more: n => [n.text, 'This one is worth keeping.'] },
  gap: { line: n => ({ change: 'The line runs from before to now. Higher means more.', share: 'Each dot is one in a hundred. Filled ones count.', count: 'Each dot is one miss. More dots mean more.' })[n.kind],
    more: n => [n.text, 'A small change helps most here.'] },
  next: { line: n => ({ change: 'The walker is today. The flag is the goal.', share: 'A hundred dots, and the filled ones show the goal.', count: 'Each dot is one step toward the goal.' })[n.kind],
    more: n => [n.text, 'One clear step is easier than many.'] },
  hours: { line: () => 'Each spoke is one hour. Longer means more messages.',
    more: n => [`Most messages came from ${n.peak}:00, and ${n.night}% from midnight to 6:00.`, 'Hard work is easier to check in a fresh hour.'] },
  week: { line: () => 'Each column is a weekday. Taller means busier.',
    more: n => [`${n.best} was the busiest day of the week, and ${n.low} the quietest.`, 'A quiet day is a good place for rest.'] },
  months: { line: n => `Each column is a month. Taller means more ${n.what}.`,
    more: n => [`${n.best} was the biggest month, with ${n0(n.value)} ${n.unit}.`, n.code ? 'More changes are not the same as more value.' : 'A busy month is not always a better one.'] },
  endings: { line: () => 'Each dot is one chat. Its shape shows the ending.',
    more: n => [`${n0(n.done)} of ${n0(n.chats)} chats ended done, and ${n0(n.waiting)} still wait for an answer.`, 'A waiting chat is a loose end to close.'] },
  habits: { line: n => n.start ? 'Farther out is stronger. The dashed line is the start.' : 'Each point is a habit. Farther out means stronger.',
    more: n => n.best ? [`${n.best} reaches farthest, and ${n.weak} has the most room.`, 'The weakest habit is the easiest one to grow.'] : ['No habit is lit yet.', 'The full reading lights them.'] },
  calendar: { line: () => 'Each square is one day. Bigger and darker means busier.',
    more: n => [`Work happened on ${n0(n.on)} of ${n0(n.total)} days${n.date ? `, the fullest on ${n.date}` : ''}.`, 'The small dots are rest days.'] },
  weekhours: { line: () => 'Each dot is one weekday hour. Bigger means more messages.',
    more: n => [`The fullest hour of the week was ${n.day} at ${n.hour}:00.`, 'The shaded columns are the night, from 0:00 to 6:00.'] },
  walks: { line: () => 'Joined dots are days worked in a row. Open dots rest.',
    more: n => [`The longest walk was ${n0(n.walk)} days and the longest rest ${n0(n.rest)}.`, 'A rest is not a gap to fill.'] },
  turns: { line: () => 'The curve is messages each week. Flags mark turning points.',
    more: n => [n.count ? `There are ${n.count} flags, and each opens what changed then.` : 'No turning point yet. A longer road will show one.', 'Why it changed is a reading, not a fact.'] },
  made: { line: n => n.code ? 'Taller columns added more. Tap a month for its story.' : 'Taller columns are fuller months. Tap one for its story.',
    more: n => [n.code ? 'Switch between lines of code and features added.' : 'No saved code was found, so this counts the chats.', n.code ? 'More changes are not the same as more value.' : 'A busy month is not always a better one.'] },
  ends: { line: () => 'The bar is all chats. A wider part ended that way.',
    more: n => [n.found, `${n0(n.waiting)} of ${n0(n.chats)} chats still wait for an answer.`] },
  craft: { line: () => 'Each line runs from the first quarter to the latest.',
    more: n => [n.found, 'A change in a line is something to ask why about.'] },
  kind: { line: () => 'The emblem and four letters show how this traveller works.',
    more: n => n.gift ? [`The gift: ${n.gift.toLowerCase()}.`, `The shadow: ${n.shadow.toLowerCase()}.`] : [n.first ? FIRST_STEPS.why : EMPTY.type] },
  sides: { line: () => 'A dot farther from the middle leans harder that way.',
    more: n => ['The mark in the middle is the line between two ways.', n.close ? 'A ringed dot is near the line, so it may change.' : 'Neither way is better than the other.'] },
  habitlines: { line: n => n.start ? 'Ring at the start, dot now. Farther right is stronger.' : 'A dot farther right is a stronger habit.',
    more: n => n.best ? [`${n.best} is farthest right, and ${n.weak} has the most room.`, 'Grow one habit at a time.'] : ['No habit is lit yet.', 'The full reading lights them.'] },
  mate: { line: () => 'This type fills the gaps of the traveller.',
    more: n => [`${n.name}: ${n.line}`, 'This is for fun. Nothing here is measured.'] },
  strengths: { line: n => n.own ? 'Each picture is one strength, drawn from its number.' : 'Three strengths that come with this type.',
    more: n => [n.own ? 'Each one comes with a number from this year.' : 'This one comes with the type, not from this year.', 'Keep doing what already works.'] },
  shadows: { line: () => 'Each shadow is a way of working. Its line leads to advice.',
    more: n => [n.own ? 'Each one comes with a number from this year.' : 'This shadow comes with the type, not from this year.', 'Try one piece of advice in the next chat.'] },
  lights: { line: () => 'The largest matters most. Each spark counts one.',
    more: n => [n.found || 'Each light is something the traveller did well.', 'Tap a light to read what happened.'] },
  stones: { line: () => 'The largest matters most. Each pebble counts one.',
    more: n => [n.found || 'Each stone is a place where the road was hard.', 'Under each stone is the lesson to take along.'] },
  lessons: { line: () => 'Grey dots show before, blue dots show now.',
    more: n => [n.found || 'Each lesson comes from something that happened this year.', 'Tap one to read all of it.'] },
  goals: { line: () => 'The dot is today. The flag is the goal.',
    more: n => [`${n.count} goals, each a step from today's number.`, 'A longer dotted line is a longer way to go.'] },
  type: { line: n => n.ways ? 'Four letters, four ways of working. Neither side is better.' : 'A type shows how someone works with AI.',
    more: n => n.ways ? [`This traveller's ${n.ways.length} letters stand for ${n.ways.join(', ')}.`, 'Trying the other side now and then can help.'] : [n.first ? FIRST_STEPS.why : EMPTY.type] },
}

// Behind "How to read this", at the bottom of a tab.
export const READ = {
  ray: 'A busier day is one with more messages and saved changes, in five steps.',
  tap: 'Tap a picture or its line to read more.',
}
export const OUTCOMES = { done: 'Done', mostly: 'Mostly', notDone: 'Unfinished', talk: 'Talk', waiting: 'Waiting' }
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
  kept: 'The traveller kept the stumbles at home.',
  lessons: 'No lessons yet. They appear when the story is written.',
  goals: 'No goals yet. Ask your AI to set some with you.',
}

// The summary on top of Recap, from `conclusion` in story.json.
export const CONCLUSION = { good: 'Better', gap: 'Weaker', next: 'Next' }

// The main finding of a tab in one plain sentence. `n` holds the counts.
const many = (n, one, more = one + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? one : more}`
export const FINDINGS = {
  journey: n => `The traveller walked ${n.on} of ${many(n.total, 'day')}.`,
  changes: n => `The traveller saved ${many(n.changes, 'change')} and added ${many(n.features, 'feature')}.`,
  chats: n => `The traveller worked through ${many(n.chats, 'chat')}.`,
}

// The label for exactly one.
export const ONE = { messages: 'message', 'saved changes': 'saved change', chats: 'chat', 'days on the road': 'day on the road', 'lines added': 'line added', 'features added': 'feature added',
  'projects a day': 'project a day', 'stops or corrections per 100 messages': 'stop or correction per 100 messages' }
export const unit = (n, label) => Number(n) === 1 ? ONE[label] || label : label

// Short labels on the pictures.
export const LABELS = {
  walked: 'days on the road', messages: 'messages', changes: 'saved changes', chats: 'chats',
  turn: 'Turning point', busyDay: 'a busy day', quietDay: 'a quiet day', busyWeekday: 'busier weekday', quietWeekday: 'quieter weekday', waiting: 'waiting for you', how: 'How to read this', more: 'Open', to: 'to', points: 'points',
  sun: 'One ray for each day.', week: 'Days of the week:', saved: 'Changes', chatsName: 'Chats', habits: 'Habits', type: 'Type',
  calendar: 'Every day', rest: 'rest', quiet: 'quieter', busy: 'busier',
  busyHours: 'Busy hours', walkRest: 'Walk and rest', aWeek: 'messages a week',
  clock: 'The hours', night: 'night', atNight: 'from 0:00 to 6:00',
  walks: 'Longest walk', rests: 'Longest rest', days: 'days', day: 'day', turns: 'Turning points', previous: 'Previous', next: 'Next',
  months: 'What was made', year: 'The year', hours: 'Hours', weekName: 'Week', who: 'Who', code: 'Code', features: 'Features', lines: 'lines added', added: 'features added',
  outcomes: 'How chats ended', done: 'Done', mostly: 'Mostly done', notDone: 'Not done', talk: 'Talk only',
  craft: 'Craft', per_active_day: 'Changes a day', with_tests_pct: 'With tests', fix_pct: 'Fixes', undo_pct: 'Undone',
  sides: 'Four sides', closeCall: 'Close call', told: 'You told us', line: 'Line', companion: 'Companion', gift: 'Gift', shadow: 'Shadow',
  then: 'Seven habits', proof: 'The proof', lights: 'Bright moments', stones: 'Hard places', wasThen: 'before', strengths: 'Strengths', shadows: 'Weaknesses and advice', strength: 'Strength', weakness: 'Weakness', advice: 'Advice', weak: 'weak', strong: 'strong', before: 'at the start', now: 'now', start: 'start', unlit: 'not lit', of: 'of', questions: 'Three questions', ask: 'To find the type, answer these',
  lesson: 'Lesson', lessons: 'Lessons', goals: 'Goals', today: 'Today', goal: 'Goal', carry: 'Take with you', copy: 'Copy', copied: 'Copied', byHand: 'Select the text and copy it by hand',
}
export const UNITS = { clear: 'of 100 messages', proof: 'of 100 messages', understand: 'of 100 messages', plan: 'of 100 messages', wrong: 'of 100 messages', control: 'stops or corrections per 100 messages', focus: 'projects a day' }
