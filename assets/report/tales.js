// The fixed tale of each type. It stands when the person's own AI has not written one.
export const TALES = {
  MCWR: {
    tale: 'At the old wall the traveller opened a worn notebook and asked who had laid each stone. They read until the shadows grew long. One answer showed a loose step that would have thrown them. When they looked up, the gate had closed, and they slept outside it, wiser and cold.',
    strengths: [
      { title: 'Deep roots', text: 'Asks why until one problem makes sense all the way down.' },
      { title: 'Written route', text: 'Agrees on a plan before the AI changes anything.' },
      { title: 'Steady eye', text: 'Reads each step and catches a wrong turn early.' },
    ],
    weaknesses: [
      { title: 'Late start', text: 'Keeps studying a question after it is ready to build.' },
      { title: 'Heavy hand', text: 'Checks small steps that the AI could safely do alone.' },
      { title: 'Buried answer', text: 'Long explanations hide the one decision still waiting.' },
    ],
    advice: [
      { title: 'Set a bell', text: 'Say: "Two questions, then build the smallest working part."' },
      { title: 'Loosen one knot', text: 'Say: "Do the next three steps, then show me."' },
      { title: 'Ask the point', text: 'Say: "End with the one thing I must decide."' },
    ],
  },
  MCWB: {
    tale: 'The traveller spread charcoal maps across the inn table, each from a different valley. Between two of them they noticed the same river. They asked how it got there, drew the link, and saved three days of walking. Meanwhile a fourth map lay blank, and its village waited all week for them.',
    strengths: [
      { title: 'River links', text: 'Spots that two projects share one problem, and solves it once.' },
      { title: 'Curious sketching', text: 'Has the AI explain the shape of things before drawing plans.' },
      { title: 'Close lines', text: 'Stays beside the work and corrects each map as it grows.' },
    ],
    weaknesses: [
      { title: 'Unwalked maps', text: 'Plans pile up faster than anything gets finished.' },
      { title: 'Scattered ink', text: 'Hopping between projects means repeating the background to the AI.' },
      { title: 'Side valleys', text: 'An interesting question pulls the chat away from its task.' },
    ],
    advice: [
      { title: 'One map out', text: 'Say: "Pick one plan and finish its first piece today."' },
      { title: 'Leave a note', text: 'Say: "Write a handover note: done, open, next."' },
      { title: 'Park it', text: 'Say: "Save that question in a list. Back to the task."' },
    ],
  },
  MFWR: {
    tale: 'The traveller set a course with a brass spyglass, tied the wheel and lay down to study one bright star. They learned why the tide turns, which later saved the ship. At dawn the coast on the left was strange, because the wind had shifted hours before, and nobody had been asked to watch.',
    strengths: [
      { title: 'Long sight', text: 'Thinks about where one project should be months from now.' },
      { title: 'Calm trust', text: 'Hands the AI a clear course and lets it work.' },
      { title: 'Star lessons', text: 'Turns a finished run into understanding of how things work.' },
    ],
    weaknesses: [
      { title: 'Silent drift', text: 'Learns late that the AI has gone the wrong way.' },
      { title: 'Thin reports', text: 'Accepts "done" without seeing anything that shows it.' },
      { title: 'Distant theory', text: 'Big questions get attention while small faults stay unfixed.' },
    ],
    advice: [
      { title: 'Name checkpoints', text: 'Say: "Stop after the design and wait for my yes."' },
      { title: 'Demand proof', text: 'Say: "Run it and paste the real output here."' },
      { title: 'Sweep the deck', text: 'Say: "List small known faults, then fix the worst one."' },
    ],
  },
  MFWB: {
    tale: 'From a hill tower the traveller raised coloured flags to five boats at once. Watching them together, they saw that every boat slowed at one bend, and asked why. The answer helped the whole fleet. One small boat had signalled for help that morning, and its flag flapped unread until evening.',
    strengths: [
      { title: 'Fleet view', text: 'Sees the same trouble appearing in separate projects.' },
      { title: 'Wide orders', text: 'Gives several chats a plan and lets each one run.' },
      { title: 'Why upward', text: 'Asks for causes, so one fix can serve many places.' },
    ],
    weaknesses: [
      { title: 'Unread flags', text: 'A waiting chat can sit for hours without an answer.' },
      { title: 'Far deck', text: 'Knows the overall plan better than what was actually built.' },
      { title: 'Copied orders', text: 'One vague instruction spreads the same mistake to every chat.' },
    ],
    advice: [
      { title: 'Roll call', text: 'Say: "Tell me in one line what you need from me."' },
      { title: 'Board one', text: 'Say: "Show me one finished piece and how to try it."' },
      { title: 'Test one first', text: 'Say: "Try this on one case before doing the others."' },
    ],
  },
  MCHR: {
    tale: 'The traveller knotted a cord, one knot for each mile, and walked it through the pass. At the seventh knot a fresh rockfall covered the path. They stood there holding the cord, sure the way was right. It cost an afternoon to climb around, and they arrived exactly where they had meant to.',
    strengths: [
      { title: 'Knotted plan', text: 'Breaks the goal into steps before the AI starts.' },
      { title: 'Finishes things', text: 'Stays with one project until it works.' },
      { title: 'Short leash', text: 'Checks every step, so errors stay small and cheap.' },
    ],
    weaknesses: [
      { title: 'Stiff route', text: 'Holds to the plan after the facts have changed.' },
      { title: 'Unasked why', text: 'Takes a working answer without learning how it works.' },
      { title: 'Slow miles', text: 'Approving every move makes easy work take all day.' },
    ],
    advice: [
      { title: 'Check the ground', text: 'Say: "What did you find that changes our plan?"' },
      { title: 'One lesson', text: 'Say: "Explain the key choice here in three sentences."' },
      { title: 'Batch the easy', text: 'Say: "Do all the routine steps, stop only before deleting."' },
    ],
  },
  MCHB: {
    tale: 'The traveller carried one ring of keys and a fat ledger through seven camps. At each they counted the sacks, ticked the line and fixed what was short. Nothing was ever lost. But when fever kept them in bed for a day, all seven camps stood hungry beside their locked stores.',
    strengths: [
      { title: 'Full ledger', text: 'Keeps several projects moving and knows where each stands.' },
      { title: 'Ordered lists', text: 'Turns a pile of jobs into clear tasks for the AI.' },
      { title: 'Counted sacks', text: 'Checks each result before ticking it off.' },
    ],
    weaknesses: [
      { title: 'One keyholder', text: 'Every chat stops until the traveller says yes.' },
      { title: 'List above all', text: 'Ticks tasks without asking whether they still matter.' },
      { title: 'Switching toll', text: 'Many open camps leave little attention for the hard one.' },
    ],
    advice: [
      { title: 'Lend a key', text: 'Say: "Fix failing checks yourself and report afterwards."' },
      { title: 'Question the list', text: 'Say: "Which of these jobs could we simply drop?"' },
      { title: 'Hardest first', text: 'Say: "Stay on this problem until it is solved or explained."' },
    ],
  },
  MFHR: {
    tale: 'The traveller drew one line across the gorge on a piece of bark, handed it to the builders and went fishing. The bridge rose fast and reached the far side. Walking over, they heard a plank crack in the middle. The fault was in the bark drawing, and half the bridge came down.',
    strengths: [
      { title: 'One good drawing', text: 'A short plan up front gets a large piece built.' },
      { title: 'Far reach', text: 'Lets the AI carry a long job through without hovering.' },
      { title: 'Eyes across', text: 'Keeps one target in sight and ignores side roads.' },
    ],
    weaknesses: [
      { title: 'Late cracks', text: 'Faults in the plan appear only after much is built.' },
      { title: 'Black planks', text: 'Uses the result without knowing what holds it up.' },
      { title: 'Missing rails', text: 'A short brief leaves limits and edge cases to guesswork.' },
    ],
    advice: [
      { title: 'Test the plank', text: 'Say: "Question my plan and name its weakest point first."' },
      { title: 'Walk it through', text: 'Say: "Explain what could break this and how I would know."' },
      { title: 'Add the rails', text: 'Say: "It is done when ... . Do not touch ... ."' },
    ],
  },
  MFHB: {
    tale: 'At sunrise the traveller rang a bronze bell and sent six wagons out, each with its own map. By noon goods were coming in from six towns, more than any single cart could bring. At the gate two drivers still waited with a question, and their fruit turned soft in the sun.',
    strengths: [
      { title: 'Six wagons', text: 'Runs many planned jobs side by side.' },
      { title: 'Ringing start', text: 'Writes a brief that lets the AI leave at once.' },
      { title: 'Full market', text: 'Brings back finished results from several places in one day.' },
    ],
    weaknesses: [
      { title: 'Gate queue', text: 'Questions from the AI wait while new jobs start.' },
      { title: 'Unopened crates', text: 'Results get accepted faster than anyone can check them.' },
      { title: 'Crossed wheels', text: 'Parallel chats change the same thing and collide.' },
    ],
    advice: [
      { title: 'Gate first', text: 'Say: "Before anything new, list every chat awaiting my answer."' },
      { title: 'Open a crate', text: 'Say: "Give me one command that proves this works."' },
      { title: 'Own lanes', text: 'Say: "Only edit this folder. Ask before going outside it."' },
    ],
  },
  PCWR: {
    tale: 'A stone door blocked the road, with a riddle cut above it. The traveller drew guesses in chalk, rubbed them out and asked what each mark meant. When the door swung open, they understood the lock completely. The chalk was almost gone, the sun was low, and the town was still two hills away.',
    strengths: [
      { title: 'Quick first try', text: 'Starts at once and learns from what happens.' },
      { title: 'Every mark', text: 'Asks what each change does before accepting it.' },
      { title: 'Patient locks', text: 'Stays with one puzzle until the cause appears.' },
    ],
    weaknesses: [
      { title: 'Wandering road', text: 'Without a finish line, the chat keeps growing.' },
      { title: 'Chalk loops', text: 'Guess after guess replaces thinking about the whole door.' },
      { title: 'Unused answers', text: 'Learns a lot that never changes what gets built.' },
    ],
    advice: [
      { title: 'Draw the door', text: 'Say: "Before we start, this is finished when ... ."' },
      { title: 'Step back', text: 'Say: "Stop guessing. List the likely causes and test each."' },
      { title: 'Make it count', text: 'Say: "What should we change now that we know this?"' },
    ],
  },
  PCWB: {
    tale: "The traveller crossed field after field with a wide basket, picking a leaf here and a root there, and asking the farmers what each one cured. One odd seed healed a neighbour nobody else could help. At home the pot was still empty, and yesterday's herbs had dried out on the floor.",
    strengths: [
      { title: 'Wide basket', text: 'Borrows an idea from one project to help another.' },
      { title: 'Farmer questions', text: 'Asks the AI what a thing is good for.' },
      { title: 'Gentle picking', text: 'Takes small steps and inspects what each one gives.' },
    ],
    weaknesses: [
      { title: 'Half soups', text: 'Many things get started and few get finished.' },
      { title: 'Lost leaves', text: 'Good ideas vanish inside old chats.' },
      { title: 'Unplanned picking', text: 'Starts gathering before knowing what meal is wanted.' },
    ],
    advice: [
      { title: 'Cook one', text: 'Say: "Which open task is closest to done? Finish it."' },
      { title: 'Dry and label', text: 'Say: "Save today\'s best idea to a notes file."' },
      { title: 'Name the meal', text: 'Say: "Ask me what result I want before suggesting anything."' },
    ],
  },
  PFWR: {
    tale: 'The traveller tied a reed to breathe through and slipped into the green lake. They let the current choose, asking the water where it came from, and found a sunken door no chart showed. When they surfaced, stars were out, supper was cold, and the fish they came for had never been caught.',
    strengths: [
      { title: 'Whole lake', text: 'Gives one subject full attention until it opens up.' },
      { title: 'Open current', text: 'Lets the AI explore and finds unexpected things.' },
      { title: 'Why below', text: 'Digs for the reason under a strange result.' },
    ],
    weaknesses: [
      { title: 'No surface', text: 'Hours pass without noticing where they went.' },
      { title: 'Forgotten fish', text: 'The first goal slips away during the exploring.' },
      { title: 'Current steers', text: 'Long free runs can change more than anyone wanted.' },
    ],
    advice: [
      { title: 'Tie a rope', text: 'Say: "Remind me of the time and goal every ten steps."' },
      { title: 'Name the fish', text: 'Say: "Our one aim today is ... . Flag anything else."' },
      { title: 'Mark the edge', text: 'Say: "Look and report only. Change no files yet."' },
    ],
  },
  PFWB: {
    tale: 'The traveller left the path to chase a fox-shaped cloud, trailing a red kite behind them. It led to a valley of singing mills, where they asked how the sails made music. They were halfway through learning the song when a whale-shaped cloud passed. They ran after it, and the song stayed unfinished.',
    strengths: [
      { title: 'Red kite', text: 'Tries a new idea the moment it appears.' },
      { title: 'Loose string', text: 'Gives the AI room, and surprises come back.' },
      { title: 'Many skies', text: 'Connects questions from very different subjects.' },
    ],
    weaknesses: [
      { title: 'Passing homes', text: 'Projects are left before anyone can use them.' },
      { title: 'Kite gone', text: 'Lets the AI run without saying where to stop.' },
      { title: 'Pretty answers', text: 'An explanation that sounds right gets believed unchecked.' },
    ],
    advice: [
      { title: 'Stay one night', text: 'Say: "What is the smallest version someone could use today?"' },
      { title: 'Hold the string', text: 'Say: "Make one attempt, show it, then wait."' },
      { title: 'Touch the cloud', text: 'Say: "Prove that claim with a test or a source."' },
    ],
  },
  PCHR: {
    tale: 'Thorns closed the valley and there was no map, so the traveller lifted their axe and started cutting. The third swing rang on wet ground. They saw the swamp early and turned aside. By evening people could walk through, but one stretch bent so badly that next morning they cut it again.',
    strengths: [
      { title: 'First swing', text: 'Gets something running early and learns from it.' },
      { title: 'Sharp nose', text: 'Notices trouble quickly because they watch each step.' },
      { title: 'One road', text: 'Keeps cutting at a single project until it opens.' },
    ],
    weaknesses: [
      { title: 'Twice cut', text: 'Building before thinking leads to doing work again.' },
      { title: 'Blunt edge', text: 'Fixes the symptom and leaves the cause in place.' },
      { title: 'Tired arm', text: 'Steering every swing keeps the AI from working ahead.' },
    ],
    advice: [
      { title: 'Look before cutting', text: 'Say: "Give me two ways to do this first."' },
      { title: 'Dig the root', text: 'Say: "Find why this happened before you fix it."' },
      { title: 'Hand over', text: 'Say: "Finish this whole stretch, including tests, then report."' },
    ],
  },
  PCHB: {
    tale: 'The traveller struck flint at one camp, then ran to the next, and the next. Soon the whole hillside glowed and cold people gathered round. All night they hurried between fires with armfuls of wood, feeding each a little. Near dawn the first one had turned to ash behind their back.',
    strengths: [
      { title: 'Ready flint', text: 'Turns an idea into a running start within minutes.' },
      { title: 'Tending hands', text: 'Guides each chat closely while it burns.' },
      { title: 'Warm results', text: 'Pushes for something usable over long discussion.' },
    ],
    weaknesses: [
      { title: 'Too many flames', text: 'More work is open than one person can tend.' },
      { title: 'Ash behind', text: 'Older tasks die quietly while new ones start.' },
      { title: 'Smoke first', text: 'Vague starts mean correcting the AI again and again.' },
    ],
    advice: [
      { title: 'Count fires', text: 'Say: "List what is open and help me close two."' },
      { title: 'Bank the coals', text: 'Say: "Before pausing, note exactly how to resume this."' },
      { title: 'Dry wood', text: 'Say: "Goal, limit, done means: ... . Repeat it back first."' },
    ],
  },
  PFHR: {
    tale: 'The traveller loaded a sack of letters, said only "east", raised a patched sail and lay back. The wind did in one afternoon what oars would do in a week. At dusk the boat touched a friendly harbour with warm bread. It was the wrong town, and every letter was still in the sack.',
    strengths: [
      { title: 'Patched sail', text: 'Gets much done from a few words.' },
      { title: 'Easy water', text: 'Trusts the AI with long stretches of one task.' },
      { title: 'Landfall', text: 'Judges the work by whether it arrives.' },
    ],
    weaknesses: [
      { title: 'Wrong harbour', text: 'The AI fills gaps in the request with guesses.' },
      { title: 'Sleeping sailor', text: 'Changes pile up unread until something breaks.' },
      { title: 'No oars', text: 'Struggles when the AI stalls, not knowing how it works.' },
    ],
    advice: [
      { title: 'Name the port', text: 'Say: "Tell me your understanding of the goal before sailing."' },
      { title: 'Wake me', text: 'Say: "Summarise every change in five plain lines."' },
      { title: 'Learn a stroke', text: 'Say: "Teach me the one part I should understand."' },
    ],
  },
  PFHB: {
    tale: 'Black weather rolled in and the traveller laughed, leapt from gust to gust and held on to a spinning weather vane. One wind carried them over the mountain while others were still packing. Coming down, they hit a haystack, lost a boot, and could not say which gust had done it.',
    strengths: [
      { title: 'Many winds', text: 'Tries several approaches at once and keeps the winner.' },
      { title: 'Sheer speed', text: 'Races parallel chats toward something that works.' },
      { title: 'Bold leaps', text: 'Starts hard tasks without waiting to feel ready.' },
    ],
    weaknesses: [
      { title: 'Rough landings', text: 'Work ships before anyone has checked it properly.' },
      { title: 'Unknown gust', text: 'When something works or fails, the cause stays hidden.' },
      { title: 'Loose boots', text: 'Small unfinished ends are left scattered across projects.' },
    ],
    advice: [
      { title: 'Soft ground', text: 'Say: "Test everything and show failures before we call it done."' },
      { title: 'Log the wind', text: 'Say: "Keep a short record of each change and why."' },
      { title: 'Gather boots', text: 'Say: "Search for leftovers from this task and tidy them."' },
    ],
  },
  FIRST: { tale: 'The traveller shut the village door with a small cloth bundle on a stick. At the first milestone they asked the AI for directions, tried them, and took a wrong turn past the duck pond. They walked back, a little muddy, now knowing one road. The mountains were still very far.' },
}
