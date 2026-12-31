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
  notMeasured: 'This could not be measured.',
  warning: 'Do this today',
}
// Every chart has two lines that are always there: `say`, what it shows about this traveller (12 words at most), and
// `read`, how to read it (10 words at most). `n` holds the numbers, and `short` (less than 11 months) or `shared`.
// A shared page gets no exact count of days.
const n0 = v => v.toLocaleString('en-US')
const s_ = (v, one, more = one + 's') => `${n0(v)} ${v === 1 ? one : more}`
// A title in the middle of a sentence: a capital that starts an ordinary word goes down.
const inside = t => /^.\p{Ll}/u.test(t) ? t[0].toLowerCase() + t.slice(1) : t
const most = l => l.trim().split(/\s+/).length <= 12
const verdict = read => ({ say: n => n.text, read: n => n.explain || read[n.kind] })
export const CHARTS = {
  sun: { say: n => n.shared ? (n.short ? 'Each busy stretch of this road shows here.' : `${n.quiet} was the quietest month of the road.`) : n.short ? `Walked ${n0(n.on)} of ${n0(n.total)} days so far.` : `Walked ${n0(n.on)} of ${n0(n.total)} days. ${n.quiet} was quietest.`,
    read: () => 'Each ray is one day. Longer is busier.' },
  good: verdict({ change: 'Start at left, now at right. Higher is more.', share: 'A hundred dots. Filled ones went well.', count: 'Each dot is one good moment.' }),
  gap: verdict({ change: 'Before at left, now at right. Higher is more.', share: 'A hundred dots. Filled ones count.', count: 'Each dot is one miss.' }),
  next: verdict({ change: 'The walker is today. The flag is the goal.', share: 'A hundred dots. Filled ones show the goal.', count: 'Each dot is one step to the goal.' }),
  hours: { say: n => n.shared ? `Most messages came around ${n.peak}:00.` : `Busiest at ${n.peak}:00${n.short ? ' so far' : ''}, ${n.night}% between midnight and 6:00.`,
    read: () => 'Each spoke is an hour. Longer, more messages.' },
  week: { say: n => n.short ? `So far ${n.best} is the busiest weekday.` : `${n.best} was the busiest weekday, ${n.low} the quietest.`,
    read: () => 'Each column is a weekday. Taller is busier.' },
  months: { say: n => n.shared ? `${n.best} was the biggest month.` : n.short ? `${TEXT.count(n.what, n.value)} in ${n.best}, the most yet.` : `${n.best} was biggest, with ${TEXT.count(n.what, n.value)}.`,
    read: n => `Each column is a month. Taller, more ${n.what}.` },
  endings: { say: n => `${n0(n.done)} of ${n0(n.chats)} chats ended done, ${n0(n.waiting)} still wait.`,
    read: () => 'Each dot is a chat. Shape shows the ending.' },
  habits: { say: n => { if (!n.best) return 'No habit is lit yet.'; const weak = `${n.weak} has the most room to grow.`, both = `${n.best} reaches farthest. ${weak}`; return most(both) ? both : weak },
    read: n => n.start ? 'Farther out is stronger. Dashed is the start.' : 'Farther out is stronger.' },
  calendar: { say: n => !n.date ? 'Work and rest, day by day.' : n.short ? `${n.date} is the fullest day so far.` : `${n.date} was the fullest day of the year.`,
    read: () => 'One square a day. Bigger and darker is busier.' },
  weekhours: { say: n => n.day ? `${n.day} at ${n.hour}:00 was the fullest hour${n.short ? ' yet' : ''}.` : 'The messages of a week, hour by hour.',
    read: () => 'Each dot is a weekday hour. Bigger, more messages.' },
  walks: { say: n => n.shared ? 'Work and rest both had their long stretches.' : `Longest run: ${s_(n.walk, 'day')}${n.short ? ' so far' : ''}. Longest rest: ${s_(n.rest, 'day')}.`,
    read: () => 'Joined dots are work days. Open dots rest.' },
  turns: { say: n => `${s_(n.count, 'turning point')}${n.short ? ' so far' : ''}, the first in ${n.month}.`,
    read: () => 'Weekly messages. Flags mark turns; tap one.' },
  made: { say: n => !n.code ? `${s_(n.chats, 'chat')} across ${s_(n.months, 'month')}${n.short ? ' so far' : ''}.` : n.shared ? 'This is what was built, month by month.' : `${s_(n.features, 'feature')} added across ${s_(n.commits, 'saved change')}.`,
    read: n => n.code ? 'Taller added more. Tap a month for its story.' : 'Taller is fuller. Tap a month for its story.' },
  ends: { say: n => `${n.pct} of 100 chats ended done or mostly done.`,
    read: () => 'The bar is all chats. Wider means more.' },
  craft: { say: n => n.to == null ? 'How the way of making changes moved.' : `Changes with tests went from ${n.from} to ${n.to} of 100.`,
    read: () => 'Each line runs from first quarter to latest.' },
  kind: { say: n => n.family ? `One of 16 types. ${n.family} ${n.about}.` : n.first ? 'A type appears after 14 days on the road.' : 'No type yet. Some sides still need an answer.',
    read: () => 'The emblem and letters stand for the type.' },
  sides: { say: n => n.close ? `${4 - n.close} of 4 sides are clear, ${n.name} is close.` : 'All 4 sides stand clear of the middle line.',
    read: () => 'A dot farther from the middle leans harder.' },
  habitlines: { say: n => !n.lit ? 'No habit is lit yet.' : n.start ? `${n.grew} of ${n.lit} habits grew since the start.` : `${n.lit} of 7 habits are lit${n.short ? ' so far' : ''}.`,
    read: n => n.start ? 'Ring is start, dot is now. Right is stronger.' : 'Farther right is stronger.' },
  mate: { say: n => n.say, read: () => 'For fun, not measured.' },
  strengths: { say: n => !n.own ? `These ${n.count} strengths come with the type.` : n.value == null ? `${n.title} stands first of ${n.count}.` : `${n.title} stands first, at ${n.value}${n.of ? ` of ${n.of}` : ` ${n.unit}`}.`,
    read: n => n.own ? 'Each picture comes from its number.' : 'They are not counted from this year.' },
  shadows: { say: n => n.own ? `${s_(n.count, 'way')} to work better, each with one step.` : `${s_(n.count, 'shadow')} of this type, each with advice.`,
    read: () => 'A line joins each shadow to its advice.' },
  lights: { say: n => `${s_(n.count, 'good moment')}. The brightest: ${inside(n.title)}.`,
    read: () => 'The largest matters most. Each spark counts one.' },
  stones: { say: n => `${s_(n.count, 'hard place')}. The hardest: ${/^Same /.test(n.title) ? 'the ' : ''}${inside(n.title)}.`,
    read: () => 'The largest matters most. Each pebble counts one.' },
  lessons: { say: n => `${s_(n.count, 'lesson')} came out of this ${n.short ? 'road' : 'year'}.`,
    read: () => 'Grey is before, blue is now. Tap to read.' },
  goals: { say: n => `${s_(n.count, 'goal')}, each starting from today's number.`,
    read: () => 'The dot is today. The flag is the goal.' },
  type: { say: n => n.ways ? `${n.name} works by ${n.ways.slice(0, 3).join(', ')} and ${n.ways[3]}.` : n.first ? 'A type appears after 14 days on the road.' : 'No type yet. Some sides still need an answer.',
    read: n => n.ways ? 'Four letters, four ways of working. Neither is better.' : 'A type shows how someone works with AI.' },
}
// The companion begins differently: say where one jumps in and the other plans.
export const fits = (mate, name) => `${mate[0] === 'P' ? 'Jumps in' : 'Plans'} where ${name.replace(/^The /, 'the ')} ${mate[0] === 'P' ? 'plans' : 'jumps in'}.`

// One small line at the end of a tab (20 words at most).
export const ENDS = {
  recap: () => 'A busier day has more messages and saved changes. This is no test.',
  journey: () => 'Why something changed is a reading, not a fact. Rest is part of the road.',
  achievements: n => n.code ? 'More code is not more value, and time saved cannot be measured here.' : 'A busy month is not always a better one.',
  glimmers: () => 'These say how the traveller worked, not what was made.',
  stumbles: () => 'A stumble is about a way of working, never about worth.',
  wisdom: () => 'Why something changed is a reading, not a fact.',
  character: n => n.guess ? 'A first guess until 200 messages. This is not a personality test.' : n.unlit ? 'Not a personality test. The full reading lights the other habits.'
    : 'Not a personality test. The habit lines were chosen for this review.',
}
export const OUTCOMES = { done: 'Done', mostly: 'Mostly', notDone: 'Unfinished', talk: 'Talk', waiting: 'Waiting' }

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

// Numbers, dates and every sentence the page puts together. charts.js holds no words of its own, so that another
// language can give the same keys, with its own word order.
export const LOCALE = 'en-US'
export const num = n => n.toLocaleString(LOCALE)
export const compact = n => n >= 10000 ? Math.round(n / 1000) + 'k' : n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n)
export const MONTHS = 'January February March April May June July August September October November December'.split(' ')
export const MONTHS_SHORT = MONTHS.map(m => m.slice(0, 3))
export const MONTHS_LETTER = MONTHS.map(m => m[0])
export const WEEK = 'Monday Tuesday Wednesday Thursday Friday Saturday Sunday'.split(' ')
export const WEEK_SHORT = WEEK.map(d => d.slice(0, 3))
export const WEEK_LETTER = WEEK.map(d => d[0])
export const OF100 = /\bof 100\b/                       // how a unit or a goal of the story says it is a share

// "3 messages": `kind` is a key of LABELS.
const count = (kind, n) => `${num(n)} ${unit(n, LABELS[kind])}`
const counts = (m, c) => [m && count('messages', m), c && count('changes', c)].filter(Boolean).join(', ') || LABELS.rest
const both = (m, c) => c == null ? count('messages', m) : `${count('messages', m)}, ${count('changes', c)}`
export const TEXT = {
  count,
  tip: (name, what) => `${name}: ${what}`,
  sentence: (name, what) => `${name}: ${what}.`,
  lead: name => `${name}: `,
  list: (name, pairs) => `${name}: ${pairs.map(([a, b]) => `${a} ${b}`).join(', ')}.`,
  all: (name, sentences) => `${name} ${sentences.join(' ')}`,
  date: (day, month) => `${day} ${MONTHS[month]}`,
  span: (a, b) => `${a} to ${b}`,
  onTo: name => `On to ${name}`,
  backToStart: 'Back to the start',
  shareFriend: 'Share with a friend',
  linkCopied: 'Link copied',
  makeYours: 'Make your own journey',
  inMirror: name => `In the mirror: ${name}`,
  period: p => p,
  openTab: id => `Open ${TABS.find(t => t.id === id).name}`,
  dayWord: n => unit(n, LABELS.days),
  dayCounts: counts,
  plainDay: (m, c) => `${m} ${unit(m, LABELS.messages)}${c == null ? '' : `, ${c} ${unit(c, LABELS.changes)}`}`,
  weekday: both,
  weekLabel: days => `Days of the week: ${days.map(([d, what]) => `${d} ${what}`).join(', ')}.`,
  sunLabel: (on, total) => `One ray for each day. ${num(on)} ${unit(on, 'days on the road')}, of ${total}.`,
  walked: (on, total) => `${on} ${unit(on, 'days on the road')}, of ${total}.`,
  turnMark: (i, date, title, text) => `Turning point ${i}, ${date}: ${title}. ${text}`,
  turnShown: (date, title, text) => `${date}: ${title}. ${text}`,
  flag: (i, title, date, text) => `${i}. ${title}, ${date}. ${text}`,
  change: (from, to, what) => `${from} to ${to} ${what}.`,
  value: (v, of, what) => `${v} ${of ? `of ${of} ` : ''}${what}.`,
  hundred: n => `${num(n)} of 100`,
  outOf: (n, max) => `${n} of ${max}`,
  hourSpan: h => `${h}:00 to ${h + 1}:00`,
  hourRange: h => `${h}:00 to ${h + 1}:00`,
  weekHour: (day, h) => `${day}, ${h}:00 to ${h + 1}:00`,
  clockLabel: night => `${CAPTIONS.clock} ${night}% from 0:00 to 6:00.`,
  stretch: (name, days, when) => `${name}: ${days} ${days === 1 ? 'day' : 'days'}${when ? `, ${when}` : ''}.`,
  aWeek: n => `${n} messages a week`,
  ended: (kind, n) => `${count('chats', n)}: ${OUTCOMES[kind].toLowerCase()}.`,
  waiting: n => `${num(n)} ${OUTCOMES.waiting.toLowerCase()}`,
  stillWaiting: n => `${count('chats', n)} waiting for you.`,
  month: (name, what, story) => `${name}: ${what}.${story ? ` ${story}` : ''}`,
  craft: (name, share, values) => `${name}${share ? ', of 100' : ''}: ${values.map(([p, v]) => `${p} ${v}`).join(', ') || SENTENCES.notMeasured}.`,
  habit: (name, id, first, value, points, max) => `${name}: ${first == null ? value : `${first} to ${value}`} ${unit(value, UNITS[id])}. ${points} of ${max} points.`,
  habitNow: (id, first, value) => first == null ? `${value} ${unit(value, UNITS[id])}` : `at the start ${first}, now ${value} ${unit(value, UNITS[id])}`,
  habitRow: (name, points, said) => `${name}: ${points ? `${points}. ` : ''}${said}.`,
  side: (measure, v, percent) => `${measure}: ${v}${percent ? '%' : ''}`,
  sideSaid: (question, way, value, line, close) => `${question} ${way}. ${value}. ${line}.${close ? ' Close call.' : ''}`,
  goal: (title, today, goal) => `${title}: today ${today}, goal ${goal}.`,
}

// The label for exactly one.
export const ONE = { messages: 'message', 'saved changes': 'saved change', chats: 'chat', 'days on the road': 'day on the road', 'lines added': 'line added', 'features added': 'feature added',
  'projects a day': 'project a day', 'stops or corrections per 100 messages': 'stop or correction per 100 messages' }
export const unit = (n, label) => Number(n) === 1 ? ONE[label] || label : label

// Short labels on the pictures.
export const LABELS = {
  of100: 'of 100', walked: 'days on the road', messages: 'messages', changes: 'saved changes', chats: 'chats',
  turn: 'Turning point', busyDay: 'a busy day', quietDay: 'a quiet day', busyWeekday: 'busier weekday', quietWeekday: 'quieter weekday', waiting: 'waiting for you', more: 'Open', to: 'to', points: 'points',
  sun: 'One ray for each day.', week: 'Days of the week:', saved: 'Changes', chatsName: 'Chats', habits: 'Habits', type: 'Type',
  calendar: 'Every day', rest: 'rest', quiet: 'quieter', busy: 'busier',
  busyHours: 'Busy hours', walkRest: 'Walk and rest', aWeek: 'messages a week',
  clock: 'The hours', night: 'night', atNight: 'from 0:00 to 6:00',
  walks: 'Longest walk', rests: 'Longest rest', days: 'days', day: 'day', turns: 'Turning points', previous: 'Previous', next: 'Next',
  months: 'What was made', year: 'The year', hours: 'Hours', weekName: 'Week', who: 'Who', code: 'Code', features: 'Features', lines: 'lines added', added: 'features added',
  outcomes: 'How chats ended', done: 'Done', mostly: 'Mostly done', notDone: 'Not done', talk: 'Talk only',
  craft: 'Craft', per_active_day: 'Changes a day', with_tests_pct: 'With tests', fix_pct: 'Fixes', undo_pct: 'Undone',
  sides: 'Four sides', closeCall: 'Close call', told: 'You told us', line: 'Line', companion: 'Companion', gift: 'Gift', shadow: 'Shadow',
  you: 'You, on this road', then: 'Seven habits', proof: 'The proof', lights: 'Bright moments', stones: 'Hard places', wasThen: 'before', strengths: 'Strengths', shadows: 'Weaknesses and advice', strength: 'Strength', weakness: 'Weakness', advice: 'Advice', weak: 'weak', strong: 'strong', before: 'at the start', now: 'now', start: 'start', unlit: 'not lit', of: 'of', questions: 'Three questions', ask: 'To find the type, answer these',
  lesson: 'Lesson', lessons: 'Lessons', goals: 'Goals', today: 'Today', goal: 'Goal', carry: 'Take with you', copy: 'Copy', copied: 'Copied', byHand: 'Select the text and copy it by hand',
}
export const UNITS = { clear: 'of 100 messages', proof: 'of 100 messages', understand: 'of 100 messages', plan: 'of 100 messages', wrong: 'of 100 messages', control: 'stops or corrections per 100 messages', focus: 'projects a day' }

// The fixed words of the frame: the head of the page and its buttons.
export const PAGE = {
  title: 'My year with AI', skip: 'Skip to the report', brand: 'RotexAI, back to Recap', trail: 'Sections of your story',
  day: 'Show the day world', night: 'Show the night world', other: 'VI / EN: show the page in Vietnamese', loading: 'No report data for this year. Run journey.py first.',
}

// "Prepare to share": the dialog and the cover picture.
const things = (n, one, more) => `${num(n)} ${n === 1 ? one : more}`
export const SHARE = {
  facts: { days_on: 'days on the road', longest_walk: 'days longest walk', longest_rest: 'days longest rest', chats: 'chats', messages: 'messages', talk_hours: 'hours of talk', features: 'features added', commits: 'saved changes' },
  made: 'Made with RotexAI', myYear: 'My year with AI', myRoad: 'My road with AI', drawFailed: 'The picture could not be drawn.',
  open: 'Share', heading: 'Prepare to share', close: 'Close', back: 'Back', next: 'Next', others: 'What others will see', private: 'Your messages, project names and keys are never on it.',
  stumbles: 'Show your stumbles to others?', yes: 'Yes', no: 'No',
  prepare: 'Prepare', cover: 'Your cover', coverPicture: 'Your cover picture', titleField: 'Title', pick: 'Pick three numbers',
  checking: 'Checking your words', moment: 'One moment.', silent: 'The report program does not answer. Start it again.', failed: text => text,
  named: { turns: 'Turning point', glimmers: 'Glimmer', stumbles: 'Stumble', lessons: 'Lesson', goals: 'Goal', questions: 'Question', carry: 'Sentence to copy', strengths: 'Strength', weaknesses: 'Weakness', advice: 'Advice' },
  coverTitle: 'Your cover title', headline: 'The headline', verdict: kind => `Recap, ${{ good: 'Better', gap: 'Weaker', next: 'Next' }[kind]}`,
  finding: tab => `The finding about ${tab}`, month: i => `The month ${MONTHS[i] || ''}`.trim(), ownStory: 'Your story', ownSummary: 'Your summary', somePart: 'A part of your story',
  hit: (name, what, isTitle) => `${name} ${what === 'words that are too long' ? 'is too long' : what.startsWith('it repeats') ? 'repeats something you are not showing' : `holds ${what}`}. ${isTitle ? 'Change the title.' : 'Ask your AI to change it.'}`,
  nothing: 'Nothing was made', again: 'Try again', go: 'Continue', changeFirst: 'Ask your AI to change it, then prepare again.', left: n => `${num(n)} to answer`,
  out: 'Leave out', change: 'Change it', keep: 'Keep', keepRest: 'Keep all the others',
  stillTells: 'Does this still tell a stumble?', names: 'Are these names private?', namesHow: 'If one is private, ask your AI to take it out. Continue if none is.',
  more: n => `${things(n, 'more part shares', 'more parts share')} a word or number. Look for ${n === 1 ? 'it' : 'them'} in the preview.`,
  ready: 'Ready', day: 'Day', night: 'Night', world: 'World', sharedPage: 'The shared page', sizeCover: size => `The ${size} cover picture`,
  save: 'Save the cover picture', wide: 'Wide', square: 'Square', zip: 'Save the page as one file', notYet: 'Nothing is on the internet yet.', done: 'Done',
}
