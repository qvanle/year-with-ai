// The fixed words of the page: data and small pure functions. What one person did comes from journey.json and story.json.
export const TABS = [
  { id: 'recap', name: 'Recap', day: 'One year. Every turn in the road.', night: 'Sit by the fire. This is how the year went.', holds: 'The whole year in a few pictures.' },
  { id: 'journey', name: 'Journey', day: 'The road is open. Look how far the traveller came.', night: 'Count the lanterns. Each one is a day on the road.', holds: 'Which days and hours had work, and when the way of working changed.' },
  { id: 'achievements', name: 'Achievements', day: 'Open the bags. This is what the traveller carried home.', night: "By lantern light, the traveller lays out the year's treasures.", holds: 'What got made, and how the way of making it changed.' },
  { id: 'glimmers', name: 'Glimmers', day: 'Some moments caught the sun.', night: 'Hold still. The fireflies are coming out.', holds: 'Times the work went well, each told as a story.' },
  { id: 'stumbles', name: 'Stumbles', day: 'Not every step was a good one.', night: 'Mind the roots. The traveller fell here.', holds: 'Times it went wrong, what that cost and how to notice early.' },
  { id: 'wisdom', name: 'Wisdom', day: 'What the road taught.', night: 'What the forest whispered.', holds: 'Three lessons, each with steps to fix one problem.' },
  { id: 'character', name: 'Character', day: 'Who walked this road?', night: 'Look into the water. Who looks back?', holds: 'What kind of person works with the AI, with strong and weak points.' },
]

// Less than 11 months is not called a year.
export const short = months => months < 11
export const title = months => short(months) ? 'One road' : 'One year'
export function opening(id, world, months = 12) {
  const line = TABS.find(t => t.id === id)[world]
  return short(months) ? line.replace('One year', 'One road').replace('the year went', 'the road went').replace("the year's", "the road's") : line
}

export const FAMILIES = {
  skywatchers: { name: 'Skywatchers', about: 'plans the way first and often asks why' },
  roadmakers: { name: 'Roadmakers', about: 'plans the way first, then sees it through' },
  wanderers: { name: 'Wanderers', about: 'starts straight away and often asks why' },
  riders: { name: 'Riders', about: 'starts straight away, then sees it through' },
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
  begin: { question: 'How do you begin a task?', measure: 'Messages that plan first', line: 'From 8 of 100 messages it counts as “Plan first”', ask: 'Before you start, do you plan the way or start working straight away?',
    ways: { M: { name: 'Map', end: 'Plan first', means: 'Plans the way before working' }, P: { name: 'Path', end: 'Start right away', means: 'Starts working straight away' } } },
  lead: { question: 'How do you hand work to the AI?', measure: 'Steps the AI takes by itself after each message', line: 'From 8 steps by itself it counts as “Let the AI run”', ask: 'Do you guide the AI step by step, or let it work in one long run?',
    ways: { C: { name: 'Close', end: 'Step by step with the AI', means: 'Checks with the AI step by step' }, F: { name: 'Free', end: 'Let the AI run', means: 'Lets the AI work in one long run' } } },
  look: { question: 'What do you want from the work?', measure: 'Messages that ask to understand', line: 'From 20 of 100 messages it counts as “Ask to understand”', ask: 'Do you often ask why and how, or is the result enough?',
    ways: { W: { name: 'Wonder', end: 'Ask to understand', means: 'Asks why along the way' }, H: { name: 'Harvest', end: 'Just get the result', means: 'Goes straight for the result' } } },
  move: { question: 'How many things do you do in a day?', measure: 'Projects worked on each day', line: 'Up to 2 projects a day counts as “One at a time”', ask: 'On a normal day, do you work on one project or many?',
    ways: { R: { name: 'River', end: 'One at a time', means: 'One project at a time' }, B: { name: 'Breeze', end: 'Many at once', means: 'Several projects at once' } } },
}

export const SKY = {
  sun: { name: 'Sun', under: 'under the Sun', means: 'Works mostly in the daytime.' },
  moon: { name: 'Moon', under: 'under the Moon', means: 'Works a lot in the evening and at night.' },
}
export const typeName = (code, sky) => `${TYPES[code].name}, ${SKY[sky].under}`

export const FIRST_STEPS = { name: 'The First Steps', line: 'Has just left the village.', why: 'A type appears after 14 days on the road.' }

const en = v => v.toLocaleString('en-US')
const habit = (name, short, question, said, advice) => ({ name, short, question, advice, said: (v, first) => `${said(en(v), v)}${first == null ? '' : ` At the start it was ${en(first)}.`}` })
export const HABITS = {
  clear: habit('Saying what you want', 'Clear requests', 'Do the messages give a result, a limit or a reason?',
    v => `${v} of 100 messages give a result, a limit or a reason.`, 'In your next request, write one sentence about the result you want to see.'),
  proof: habit('Asking for a test run', 'Asking for tests', 'Do they ask for a test or a check?',
    v => `${v} of 100 messages ask the AI to test or check.`, 'When the AI says done, ask it to try it and show you what came out.'),
  understand: habit('Asking why', 'Asking why', 'Do they ask why and how?',
    v => `${v} of 100 messages ask why or how.`, 'When the AI finishes a job, ask it why it chose that way.'),
  plan: habit('Planning before the work', 'Planning first', 'Is there a plan before the work starts?',
    v => `${v} of 100 messages plan first.`, 'Before a big job, ask the AI for a short plan and read it first.'),
  wrong: habit('Saying when the AI is wrong', 'Pointing out mistakes', 'Do they say when the AI got it wrong?',
    v => `${v} of 100 messages tell the AI it got something wrong.`, 'When the AI is wrong, say where before you let it go on.'),
  control: habit('Stopping and steering the AI', 'Stopping the AI', 'Do they stop or correct the AI while it works?',
    v => `In every 100 messages, the traveller stopped or corrected the AI ${v} times.`, 'While the AI works, read each step and stop it when it drifts.'),
  focus: habit('Doing few projects at once', 'Few projects', 'How many projects in one day?',
    (v, n) => `The traveller worked on ${v} project${n === 1 ? '' : 's'} a day.`, 'Finish or note down the open job before you start a new one.'),
}
export const LEVELS = ['Needs practice', 'All right', 'Good', 'Very good']
export const CHANGE = { better: 'better', same: 'the same', worse: 'worse' }
export const MATE_ROWS = { begin: 'Starting a job', lead: 'Handing work to the AI', look: 'What they want' }
export const LEARN = { M: 'On a small job, let the AI build a rough version first, then adjust it.', P: 'Before a big job, ask the AI for a short plan and only then let it work.' }
export const LINKS = { good: 'See more in Glimmers', gap: 'See it in Stumbles', next: 'See how to do it', fix: 'See how to fix it' }

// What a drawing says to a screen reader.
export const CAPTIONS = {
  clock: 'When the messages were sent, hour by hour.',
}

export const SENTENCES = {
  notMeasured: 'This could not be measured.',
  momentsFromArchive: 'These moments come from the messages alone. The chats were not read in full.',
  oldMoment: 'This is a short note of the old kind. Ask your AI to write it again to see what happened.',
  habitNotMeasured: 'This habit could not be measured.',
  endsAdvice: 'Before you close a chat, ask the AI what is still not done.',
  questionsIntro: 'Nobody gives a score. An honest answer to yourself is enough.',
  warning: 'Do this today',
  youAre: 'The traveller on this page is you.',
  theyAre: 'The traveller is the person who sent you this page.',
}
// Every chart has two lines that are always there: `say`, what it shows about this traveller (12 words at most), and
// `read`, how to read it (10 words at most). `n` holds the numbers, and `short` (less than 11 months) or `shared`.
// A shared page gets no exact count of days.
const n0 = v => v.toLocaleString('en-US')
const s_ = (v, one, more = one + 's') => `${n0(v)} ${v === 1 ? one : more}`
// A title in the middle of a sentence: a capital that starts an ordinary word goes down.
const inside = t => /^.\p{Ll}/u.test(t) ? t[0].toLowerCase() + t.slice(1) : t
const most = l => l.trim().split(/\s+/).length <= 12
const verdict = () => ({ say: n => n.text, read: () => '' })
const habitsSay = n => !n.lit && !n.weak ? 'No habit could be scored yet.' : [n.start !== false && n.grew != null ? `${n.grew} of ${n.lit} habits are better than at the start.` : '', n.weak ? `Practise more: ${inside(n.weak)}.` : ''].filter(Boolean).join(' ')
export const CHARTS = {
  sun: { say: n => n.shared ? (n.short ? 'This shows when the traveller worked more and when less.' : `${n.quiet} was the month the traveller worked with AI least.`) : n.short ? `So far the traveller worked with AI on ${n0(n.on)} of ${n0(n.total)} days.` : `The traveller worked with AI on ${n0(n.on)} of ${n0(n.total)} days. ${n.quiet} was quietest.`,
    read: () => 'Each ray is a day. A longer ray had more work.' },
  good: verdict(), gap: verdict(), next: verdict(),
  hours: { say: n => n.shared ? `The traveller wrote to the AI most around ${n.peak}:00.` : `${n.short ? 'So far the' : 'The'} traveller wrote most around ${n.peak}:00. Of 100 messages, ${n.night} came after midnight.`,
    read: () => 'Each spoke is an hour. A longer spoke had more messages.' },
  week: { say: n => n.short ? `So far the traveller has done the most work on ${n.best}.` : `The traveller did the most work on ${n.best}, the least on ${n.low}.`,
    read: () => 'A taller column is a busier day of the week.' },
  months: { say: n => n.shared ? `${n.best} was the month the traveller got the most done.` : `${n.short ? 'So far the' : 'The'} busiest month was ${n.best}, with ${TEXT.count(n.what, n.value)}.`,
    read: n => `Each column is a month. Taller means more ${n.what}.` },
  endings: { say: n => `${n0(n.chats)} chats were read closely${n.all > n.chats ? ` out of ${n0(n.all)}` : ''}. ${n0(n.done)} were finished. ${n0(n.waiting)} stopped while the AI was waiting for an answer.`,
    read: () => 'Each dot is a chat. Its shape shows how it ended.' },
  habits: { say: habitsSay,
    read: n => n.start ? 'Farther out is better. The dashed line is the start.' : 'Farther out is a stronger habit.' },
  calendar: { say: n => !n.date ? 'This shows which days the traveller worked and which were rest.' : `${n.short ? 'So far the' : 'The'} traveller got the most done on ${n.date}.`,
    read: () => 'One square a day. Bigger and darker had more work.' },
  weekhours: { say: n => n.day ? `${n.short ? 'So far the' : 'The'} traveller wrote to the AI most on ${n.day}s at ${n.hour}:00.` : 'This shows the hours of the week when the traveller writes.',
    read: () => 'Each dot is an hour of the week. Bigger had more messages.' },
  walks: { say: n => n.shared ? 'There were long runs of work and long rests too.' : `The longest run of work${n.short ? ' so far' : ''} was ${s_(n.walk, 'day')}. The longest rest was ${s_(n.rest, 'day')}.`,
    read: () => 'Filled dots are work days, open dots are rest.' },
  turns: { say: n => `The way of working changed clearly ${s_(n.count, 'time')}${n.short ? ' so far' : ' in the year'}, first in ${n.month}.`,
    read: () => 'The line is messages each week. Flag numbers match the list below.' },
  made: { say: n => !n.code ? `The traveller opened ${s_(n.chats, 'chat')} with the AI over ${s_(n.months, 'month')}.` : n.shared ? 'This shows how much the traveller got done each month.' : `The traveller added ${s_(n.features, 'feature')} in ${s_(n.commits, 'saved version')}.`,
    read: n => n.code ? "Software is written in lines of code. Taller isn't better. Tap a month." : 'A taller column had more. Tap a month for its story.' },
  ends: { say: n => n.read ? `${n0(n.ok)} of ${n0(n.read)} chats read closely${n.all > n.read ? ` (${n0(n.all)} in all)` : ''} ended done or mostly done.` : `Of 100 chats with the AI, ${n.pct} ended done or mostly done.`,
    read: () => 'The bar is all chats. A longer part has more of them.' },
  craft: { say: n => n.to == null ? 'This shows how the software was made, quarter by quarter.' : `Of 100 saved versions, those with checks that find mistakes ${n.to < n.from ? 'fell' : 'rose'} from ${n.from} to ${n.to}.`,
    read: () => 'Each line runs from the first three months to the last three.' },
  kind: { say: n => n.family ? `${n.name || 'This'} is one of 16 kinds. This kind ${n.about}.` : n.first ? 'The kind of traveller shows after 14 days of work.' : 'The kind is not known yet. Some questions need an answer.',
    read: () => '' },
  sides: { say: n => n.close ? `${4 - n.close} of 4 ways of working are clear. “${end(n.name)}” is almost in the middle.` : 'All 4 of the traveller\'s ways of working are clear.',
    read: () => 'A dot farther from the middle leans harder that way.' },
  habitlines: { say: habitsSay,
    read: n => n.start ? 'The ring is the start, the dot is now. Right is better.' : 'Farther right is a better habit.' },
  mate: { say: n => n.say, read: () => '' },
  strengths: { say: () => '', read: () => '' },
  shadows: { say: () => '', read: () => '' },
  lights: { say: n => `${s_(n.count, 'moment')} where the traveller worked well. The one that matters most comes first.`,
    read: () => '' },
  stones: { say: n => `${s_(n.count, 'fall')} to remember. The one most worth fixing comes first.`,
    read: () => '' },
  lessons: { say: n => `${s_(n.count, 'lesson')} here. Each shows how to fix one repeated problem.`,
    read: () => '' },
  goals: { say: n => `${s_(n.count, 'number')} to reach, each counted from where it is today.`,
    read: () => 'The dot is today, the flag is the aim.' },
  type: { say: n => n.ways ? `${n.name} is one of 16 kinds: ${inside(meaning(n.ways[0]))}, ${inside(meaning(n.ways[3]))}.` : n.first ? 'The kind of traveller shows after 14 days of work.' : 'The kind is not known yet. Some questions need an answer.',
    read: n => n.ways ? 'No kind is better than another.' : 'The kind shows how you work with AI.' },
}
const meaning = name => Object.values(SIDES).flatMap(s => Object.values(s.ways)).find(w => w.name === name)?.means || name
const end = name => Object.values(SIDES).flatMap(s => Object.values(s.ways)).find(w => w.name === name)?.end || name
// The companion begins differently: say where one jumps in and the other plans.
export const fits = (mate, name) => `This kind is strong where ${name.replace(/^The /, 'the ')} is still weak. Work with them or learn from them.`

// One small line at the end of a tab (20 words at most).
export const ENDS = {
  recap: () => '', journey: () => '', achievements: () => '', glimmers: () => '', stumbles: () => '', wisdom: () => '',
  character: n => n.guess ? 'A first guess until 200 messages. This is not a personality test.' : n.unlit ? 'Not a personality test. The full reading lights the other habits.'
    : 'Not a personality test. We chose the marks for each habit ourselves.',
}
export const OUTCOMES = { done: 'Done', mostly: 'Mostly', notDone: 'Unfinished', talk: 'Talk', waiting: 'Waiting' }

// What a part says when it has nothing to show, and what would fill it.
export const EMPTY = {
  story: 'The story is not written yet. Ask your AI to write it.',
  code: 'No saved software was found. Run the count again in a code folder with git.',
  craft: 'There is not enough to compare yet. More saved versions will fill this.',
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
export const CONCLUSION = { good: 'Going best', gap: 'Most often in the way', next: 'What to do next' }

// The main finding of a tab in one plain sentence. `n` holds the counts.
const many = (n, one, more = one + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? one : more}`
// The conclusion the page writes when the story has no `findings`. `strong`: the two strongest habits {id}; `grew`: {id, from, to} or null; `weak`: {id, value}.
const habitName = h => inside(HABITS[h.id].name)
export const FINDINGS = {
  habits: ({ strong, grew, weak }) => ({
    title: `Strong at ${strong.map(habitName).join(' and ')}`,
    text: [`The traveller does best at two things: ${strong.map(habitName).join(' and ')}.`,
      grew ? `What grew most is ${habitName(grew)}. ${HABITS[grew.id].said(grew.to, grew.from)}` : '',
      `The thing to practise is ${habitName(weak)}.`].filter(Boolean).join(' '),
    advice: HABITS[weak.id].advice,
  }),
  journey: n => ({
    title: `Worked with AI on ${n0(n.on)} of ${n0(n.total)} days`,
    text: n.walk ? `The longest run of work was ${s_(n.walk, 'day')}. The longest rest was ${s_(n.rest, 'day')}.` : 'There were long runs of work, and rests too.',
    advice: 'After a long run of work, keep one day free to rest.',
  }),
  achievements: n => n.code ? {
    advice: 'When you ask the AI for a new feature, ask for checks that find mistakes by themselves.',
    title: `${s_(n.features, 'new feature')} added`,
    text: `The traveller saved ${s_(n.commits, 'new version')} of the software.${n.from == null ? '' : ` Of 100 versions, those with checks that find mistakes were ${n.from} at the start and ${n.to} now.`}`,
  } : {
    advice: 'Before you close a chat, note what it got done.',
    title: `${s_(n.chats, 'chat')} with the AI`,
    text: `The chats ran over ${s_(n.months, 'month')}.`,
  },
}

// The conclusion under a picture when the story wrote none: what it tells about the way of working. No number is said twice.
const few = 'Not enough days to conclude yet.'
const known = (...v) => v.every(x => x != null && !Number.isNaN(x))
export const READS = {
  sun: ({ on, total }) => !known(on, total) || total < 14 ? few : on >= total * .7 ? 'Working with AI has become something the traveller does almost every day.'
    : on >= total * .4 ? 'The traveller turns to AI often, with other work or rest in between.' : 'The traveller turns to AI when a job needs it, not yet as a daily habit.',
  hours: ({ peak, night }) => !known(peak) ? few : night > 15 ? 'Many messages go out late. Leave anything easy to break for the morning.'
    : peak >= 18 ? 'The evening is when the traveller works most. Do hard work then.' : 'The traveller works mostly in the daytime. Do hard work in the hours you work most.',
  week: ({ bestValue, lowValue }) => !known(bestValue, lowValue) || !bestValue ? few : bestValue >= 2 * lowValue ? 'The week has heavy days and light ones. Start big jobs on a heavy day.'
    : 'The traveller keeps an even pace through the week, so work rarely goes cold.',
  months: ({ value, total, months }) => !known(value, total, months) || months < 2 ? few : value >= 2 * total / months ? 'The traveller works in pushes: a hard stretch, then a slower one.'
    : 'The traveller keeps going month after month and rarely crams it all in at once.',
  endings: ({ waiting, chats }) => !known(waiting, chats) || !chats ? few : waiting > chats / 10 ? 'The traveller opens work faster than they close it, so ends are left loose.'
    : waiting ? 'Most of what gets opened also gets closed, with a few still waiting.' : 'What the traveller opens, they close.',
  calendar: ({ on, total }) => !known(on, total) || total < 14 ? few : on >= total * .7 ? 'Rest days are thin. Planned rest helps you see old work clearly again.'
    : on >= total * .4 ? 'The traveller works in stretches, with gaps to breathe between them.' : 'Work days are scattered, so each return means remembering where things stood.',
  weekhours: ({ weekend }) => !known(weekend) ? few : weekend < 15 ? 'The traveller keeps weekends almost free of work with AI.'
    : weekend > 35 ? 'Weekends are a main working time for the traveller.' : 'The main work sits on weekdays, with a little more at the weekend.',
  walks: ({ walk, rest }) => !known(walk, rest) ? few : walk >= 30 ? 'The traveller can stay with work for very long stretches. Plan rest into them.'
    : rest >= 7 ? 'The traveller works in pushes and is willing to stop fully between them.' : 'The traveller mixes work and rest in short turns.',
  turns: ({ count }) => !known(count) ? few : count >= 4 ? 'The traveller tries new ways and lets go of one that no longer fits.'
    : count >= 1 ? 'The traveller keeps a familiar way and changes only for a clear reason.' : 'The way of working hardly changed. Try changing one small habit.',
  made: ({ code, features, commits, chats, months }) => !code ? known(chats, months) && months ? 'The traveller uses AI more to ask and discuss than to build software.' : few
    : !known(features, commits) || !features ? few : commits >= 3 * features ? 'The traveller takes small steps and saves often, so it is easier to find what went wrong.' : 'The traveller does a big piece at a time. Smaller pieces are easier to fix.',
  ends: ({ pct }) => !known(pct) ? few : pct >= 80 ? 'Once the traveller starts a job, they usually stay until there is a result.'
    : pct >= 50 ? 'More than half the jobs reach the end. Smaller, clearer jobs would close more.' : 'Many jobs stop halfway. Open one at a time.',
  craft: ({ from, to }) => !known(from, to) ? few : to - from >= 10 ? 'More and more, the traveller has the AI show that the software runs.'
    : from - to >= 10 ? 'Lately the work moves faster than it is checked. Ask for checks that find mistakes again.' : 'The way the software is checked hardly changed.',
  sides: ({ close }) => !known(close) ? few : close ? 'The traveller has a style of their own but can switch when a job asks.' : 'The traveller has a very clear style. On an unusual job, try the other way once.',
  habitlines: ({ grew, lit }) => !known(grew, lit) || !lit ? few : grew > lit / 2 ? 'The traveller learns from their own work: most habits are moving up.'
    : grew ? 'Some habits moved and the rest stayed. Practise one at a time.' : 'The habits have not moved much. Pick one and practise it for a month.',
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
  pictured: (v, kind) => `${compact(v).replace('k', ' thousand')} ${unit(v, NOUNS[kind])}`,
  nightShare: pct => `${num(pct)}% sent after midnight`,
  sunTurns: n => n > 1 ? `Numbers 1 to ${num(n)} are the times the way of working changed.` : 'Number 1 is where the way of working changed.',
  sunRing: 'The gold glow shows when the traveller worked a lot and when little.',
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
  makeShort: 'Make yours', yoursToo: 'You had a year with AI too.', seeYours: 'See yours',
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
  hundred: (n, what) => what ? `${num(n)} ${what}` : `${num(n)} of 100`,
  outOf: (n, max) => `${n} of ${max}`,
  hourSpan: h => `${h}:00 to ${h + 1}:00`,
  hourRange: h => `${h}:00 to ${h + 1}:00`,
  weekHour: (day, h) => `${day}, ${h}:00 to ${h + 1}:00`,
  clockLabel: night => `${CAPTIONS.clock} ${night}% from 0:00 to 6:00.`,
  stretch: (name, days, when) => `${name}: ${days} ${days === 1 ? 'day' : 'days'}${when ? `, ${when}` : ''}.`,
  aWeek: n => `Busiest week: ${num(n)} messages`,
  startAt: (v, what) => `At the start: ${num(v)} ${what}`,
  nowAt: (v, what) => `Now: ${num(v)} ${what}`,
  todayAt: (v, what) => `Now: ${num(v)} ${what}`,
  targetAt: (v, what) => `Aim: ${num(v)} ${what}`,
  part: (v, words) => `${num(v)} ${words}`,
  ended: (kind, n) => `${count('chats', n)}: ${OUTCOMES[kind].toLowerCase()}.`,
  waiting: n => `${num(n)} waiting`,
  stillWaiting: n => `${num(n)} stopped while the AI was waiting for an answer.`,
  month: (name, what, story) => `${name}: ${what}.${story ? ` ${story}` : ''}`,
  craft: (name, share, values) => `${name}${share ? ', of 100' : ''}: ${values.map(([p, v]) => `${p} ${v}`).join(', ') || SENTENCES.notMeasured}.`,
  habit: (name, id, first, value, points, max) => `${name}: ${first == null ? value : `${first} to ${value}`} ${unit(value, UNITS[id])}. ${points} of ${max} points.`,
  habitNow: (id, first, value) => first == null ? `${value} ${unit(value, UNITS[id])}` : `at the start ${first}, now ${value} ${unit(value, UNITS[id])}`,
  habitRow: (name, points, said) => `${name}: ${points ? `${points}. ` : ''}${said}.`,
  side: (measure, v, percent) => `${measure}: ${v}${percent ? ' of 100 messages' : ''}`,
  letter: way => `${way.name}: ${inside(way.means)}`,
  todayIs: m => `Now: ${num(m.today)} of ${num(m.of)} ${m.what}`,
  oneThing: (title, step) => `If you do only one thing: ${inside(title)}. ${step}`,
  sparks: (value, all) => `${num(value)} of the year\'s ${num(all)} chats did this.`,
  goalIs: m => `Better when: ${num(m.goal)} of ${num(m.of)}`,
  sideSaid: (question, way, value, line, close) => `${question} ${way}. ${value}. ${line}.${close ? ' Almost in the middle.' : ''}`,
  goal: (title, today, goal) => `${title}: today ${today}, goal ${goal}.`,
}

// The label for exactly one.
export const ONE = { messages: 'message', 'saved versions': 'saved version', chats: 'chat', 'days on the road': 'day on the road', 'lines added': 'line added', 'features added': 'feature added',
  'projects a day': 'project a day', 'stops or corrections per 100 messages': 'stop or correction per 100 messages' }
export const unit = (n, label) => Number(n) === 1 ? ONE[label] || label : label

// What "of 100" counts on the Craft pictures.
export const CRAFT_UNITS = { per_active_day: 'saved versions a day', with_tests_pct: 'of 100 versions', fix_pct: 'of 100 versions', undo_pct: 'of 100 versions' }

// The noun after a number on a picture itself.
export const NOUNS = { messages: 'messages', changes: 'saved versions', chats: 'chats', lines: 'lines of code', added: 'features' }

// Short labels on the pictures.
export const LABELS = {
  of100: 'of 100', walked: 'days on the road', messages: 'messages', changes: 'saved versions', chats: 'chats',
  turn: 'A change in the way of working', busyDay: 'a busy day', quietDay: 'a quiet day', busyWeekday: 'busier weekday', quietWeekday: 'quieter weekday', waiting: 'the AI waits for you', more: 'Open', to: 'to', points: 'points',
  sun: 'One ray for each day.', week: 'Days of the week:', saved: 'Saved versions of the software', chatsName: 'Chats with the AI', habits: 'Seven habits in working with AI', type: 'The kind of traveller',
  calendar: 'Work days and rest days', rest: 'rest', quiet: 'less work', busy: 'more work',
  busyHours: 'Busy hours of the week', walkRest: 'Runs of work and rest', aWeek: 'messages a week',
  clock: 'Hours of the day', night: 'night', atNight: 'from 0:00 to 6:00',
  walks: 'Longest run of work', rests: 'Longest rest', days: 'days', day: 'day', turns: 'When the way of working changed', previous: 'Previous', next: 'Next',
  months: 'What got done each month', year: 'The days worked', hours: 'Messages by hour', weekName: 'Work by day of the week', who: 'The kind of traveller', code: 'Software written', features: 'New features', lines: 'lines of code added', added: 'features added',
  outcomes: 'How the chats ended', done: 'Done', mostly: 'Mostly done', notDone: 'Not done', talk: 'Talk only',
  craft: 'How the software was made', per_active_day: 'Saved versions a day', with_tests_pct: 'Versions with checks that find mistakes', fix_pct: 'Versions that fix a fault', undo_pct: 'Changes that had to be undone',
  sides: 'Four ways of working', closeCall: 'Almost in the middle', told: 'You answered this', line: 'Where the two sides meet', companion: 'The kind that balances yours', gift: 'What this kind does well', shadow: 'Where this kind can trip',
  you: 'How this year\'s work was done', then: 'Seven habits in working with AI', proof: 'The numbers behind this', lights: 'Moments that went well', stones: 'Falls to remember', wasThen: 'start of year', strengths: 'Strengths', shadows: 'What to fix and how', strength: 'Strength', weakness: 'Weakness', advice: 'Advice', weak: 'weak', strong: 'strong', before: 'start of year', now: 'now', start: 'start of year', unlit: 'not lit', of: 'of', questions: 'Three questions to think about', ask: 'To find the type, answer these',
  lesson: 'Lesson', happened: 'What happened', why: 'Why fix it', steps: 'How to fix it', instead: 'Instead of', write: 'Write', paste: 'Copy this and paste it at the end of your next request', better: 'When it is better', check: 'Look again in', doing: 'Doing well', practise: 'Practise more', todo: 'What to do', maybe: 'Maybe because', learn: 'What to learn from them', scene: 'What was going on', did: 'What the traveller did', result: 'What came of it', keep: 'Why it is worth keeping', again: 'How to do it again', cost: 'What it cost', sign: 'How to notice it early', conclusion: 'Conclusion', allInAll: 'All in all', lessons: 'Three lessons and how to fix', goals: 'Numbers to reach', today: 'Now', goal: 'When it is better', carry: 'Sentences to copy and use', copy: 'Copy', copied: 'Copied', byHand: 'Select the text and copy it by hand',
}
export const UNITS = { clear: 'of 100 messages', proof: 'of 100 messages', understand: 'of 100 messages', plan: 'of 100 messages', wrong: 'of 100 messages', control: 'stops or corrections per 100 messages', focus: 'projects a day' }

// The fixed words of the frame: the head of the page and its buttons.
export const PAGE = {
  title: 'My year with AI', skip: 'Skip to the report', brand: 'RotexAI, back to Recap', trail: 'Sections of your story',
  day: 'Show the day world', night: 'Show the night world', other: 'VI / EN: show the page in Vietnamese', soundOn: 'Sound on', soundOff: 'Sound off', loading: 'No report data for this year. Run journey.py first.',
}

// "Prepare to share": the dialog and the cover picture.
const things = (n, one, more) => `${num(n)} ${n === 1 ? one : more}`
export const SHARE = {
  facts: { days_on: 'days on the road', longest_walk: 'days longest walk', longest_rest: 'days longest rest', chats: 'chats', messages: 'messages', talk_hours: 'hours of talk', features: 'features added', commits: 'saved versions' },
  made: 'Made with RotexAI', myYear: 'My year with AI', myRoad: 'My road with AI', drawFailed: 'The picture could not be drawn.',
  open: 'Share', heading: 'Prepare to share', close: 'Close', back: 'Back', next: 'Next', others: 'What others will see', private: 'Your messages, project names and keys are never on it.',
  stumbles: 'Show your stumbles to others?', yes: 'Yes', no: 'No',
  prepare: 'Prepare', cover: 'Your cover', coverPicture: 'Your cover picture', titleField: 'Title', pick: 'Pick three numbers',
  checking: 'Checking your words', moment: 'One moment.', silent: 'The report program does not answer. Start it again.', failed: text => text,
  named: { turns: 'Turning point', glimmers: 'Glimmer', stumbles: 'Stumble', lessons: 'Lesson', goals: 'Goal', questions: 'Question', carry: 'Sentence to copy', strengths: 'Strength', weaknesses: 'Weakness', advice: 'Advice' },
  coverTitle: 'Your cover title', headline: 'The headline', verdict: kind => `Recap, ${CONCLUSION[kind]}`,
  finding: tab => `The finding about ${tab}`, month: i => `The month ${MONTHS[i] || ''}`.trim(), ownStory: 'Your story', ownSummary: 'Your summary', somePart: 'A part of your story',
  hit: (name, what, isTitle) => `${name} ${what === 'words that are too long' ? 'is too long' : what.startsWith('it repeats') ? 'repeats something you are not showing' : `holds ${what}`}. ${isTitle ? 'Change the title.' : 'Ask your AI to change it.'}`,
  nothing: 'Nothing was made', again: 'Try again', go: 'Continue', changeFirst: 'Ask your AI to change it, then prepare again.', left: n => `${num(n)} to answer`,
  out: 'Leave out', change: 'Change it', keep: 'Keep', keepRest: 'Keep all the others',
  stillTells: 'Does this still tell a stumble?',
  points: falls => `It may tell ${falls.map(f => `“${f}”`).join(' and ')}, which you are not showing.`,
  realMoment: 'A real moment from your chats. Read it once more.', inLang: { en: 'In English', vi: 'In Vietnamese' },
  otherReads: { en: 'It is the English version that reads like it.', vi: 'It is the Vietnamese version that reads like it.' },
  unread: 'Your AI has not yet read this against your stumbles.', reading: 'The words under a chart',
  names: 'Are these names private?', namesHow: 'If one is private, ask your AI to take it out. Continue if none is.',
  more: n => `${things(n, 'more part shares', 'more parts share')} a word or number. Look for ${n === 1 ? 'it' : 'them'} in the preview.`,
  ready: 'Ready', day: 'Day', night: 'Night', world: 'World', sharedPage: 'The shared page',
  notYet: 'Nothing is on the internet yet.', done: 'Done',
  publish: {
    sent: 'Your page and its cover picture go to RotexAI. Your chats and private files never do.',
    go: 'Publish on RotexAI', update: 'Update the page',
    heading: 'Publishing', steps: { signin: 'Signing you in', place: 'Making a place', sending: 'Sending your page', building: 'Building it', ready: 'Ready' },
    signin: 'Sign in on the RotexAI tab that opened. You can make a free account there.', signinOpen: 'Open the sign-in page',
    away: 'You can close this box. It goes on, and Share shows where it is.', stop: 'Stop', stopping: 'Stopping\u2026', asking: 'RotexAI asks you a question.', preparing: 'RotexAI is preparing your place. This can take a minute or two.',
    asks: {
      access: 'Before the first time, RotexAI asks you to confirm who may do what there. Yes changes nobody\u2019s rights.',
      publish: 'RotexAI asks you before anything goes live.',
      account: name => `Publishing to the account ${name}. Nothing has been sent yet. Is it yours?`,
      shared: 'You have a project called Year with AI that other people may be in. Everyone in it can open your page. Use it, or make a new one.',
      cover: 'Your page is up. Other people can already read it, so RotexAI asks before its cover changes. No keeps the old cover.',
      project: 'Your account has no room for a new project. Pick one of yours. Everyone in it will be able to open your page.',
    },
    useIt: 'Use this one', sendIt: 'Yes, send it', newProject: 'Make a new one', elsewhere: 'This publishing was started in another tab. Answer there, or stop it here and start again.', done: 'Your page is on RotexAI', updated: 'Your page is updated', same: 'Nothing had changed since the last time.',
    readers: { me: 'Right now only you can open it.', project: 'It is not open to people outside its project.', members: n => `It is for the ${num(n)} people in its project, not for people outside it.`, signed_in: 'Anyone who signs in to RotexAI can open it.', public: 'Anyone with the link can open it.', outside: 'People outside its project can already open it.' },
    letThem: 'To let friends read it, open RotexAI, choose “Anyone who signs in” and press “Save”. RotexAI may ask you to sign in once more.',
    open: 'Open RotexAI', link: 'Your link',
    scan: { wait: 'Your QR code appears here when the page is ready', picture: 'QR code of your page', after: 'Friends can open it after the step in RotexAI.', signed_in: 'Friends who sign in to RotexAI can scan it and read.', public: 'Anyone can scan it and read.', outside: 'People outside its project can open it.', unsure: 'If a friend cannot open it, choose who may read it in RotexAI.' }, copy: 'Copy', copied: 'Copied', noCover: 'The page is up, but its cover picture could not be set.', keptCover: 'The page is up. Its cover stayed as it was.', unshownCover: 'The page is up. RotexAI asked about its cover in a way this page cannot show, so the answer was no.',
    failed: 'Not published', says: 'RotexAI says:', confirm: 'Open RotexAI to say yes',
    why: {
      denied: 'You did not allow it, so nothing was published. Press again when you are ready.',
      signin: 'The sign-in did not work. Try again.',
      signin_timeout: 'Nobody signed in, so it stopped. Try again.',
      signed_out: 'RotexAI signed this computer out. Try again and sign in.',
      declined: 'You said no, so nothing was published. Press again when you are ready.',
      no_answer: 'The question was not answered in time, so nothing was published. Try again.',
      pending: 'RotexAI is still waiting for your yes. Say it on RotexAI within 24 hours.',
      no_place: 'Your account has no room for a new project. Delete one on RotexAI or upgrade, or try again and pick one of yours.',
      plan_limit: 'Your account is full. Free a place on RotexAI or upgrade, then try again.',
      build_hours: 'Your building time on RotexAI is used up for now.',
      writes_off: 'This project does not let AI tools change it. Turn that on in the project\u2019s Team tab on RotexAI, then try again.',
      create_off: 'Your account does not let AI tools make projects. Turn that on in your RotexAI settings, then try again.',
      suspended: 'This account is stopped. Ask RotexAI support.',
      build_failed: 'RotexAI could not build the page. If an older one was up, it still is.',
      slow: 'Building takes longer than usual. It goes on by itself. Try again in a few minutes to get your link.',
      offline: 'RotexAI could not be reached. Check your internet and try again. It goes on where it stopped.',
      busy: 'RotexAI is busy with this page. Wait a little and try again.',
      access: 'RotexAI did not accept who may open this. Try again.',
      gone: 'Something on RotexAI was removed. Try again.',
      name_taken: 'You already have pages with this title. Go back and change the cover title.',
      bad_address: 'That address is not RotexAI\u2019s, so nothing was sent there.',
      no_page: 'The page is not ready. Go back and prepare it again.',
      no_cover: 'The cover picture could not be made. Go back and prepare again.',
      changed: 'The page was prepared again elsewhere. Please look at the preview once more.',
      unreadable: 'RotexAI asked something this page cannot show in full, so the answer was no. Nothing was published by that question.',
      not_ready: 'Your project is made on RotexAI, but it is not ready yet. Wait a minute and publish again. It goes on with the same project.',
      cancelled: 'You stopped it. If you had already said yes, RotexAI may still finish.',
      failed: 'Something went wrong. Try again.',
    },
  },
}
