// The legend of each type, the same for everyone of that type, and the type's fixed strengths, weaknesses and advice.
export const TALES = {
  MCWR: {
    tale: 'In the ruined abbey above the salt marsh, one lantern still burns among the fallen shelves. There the Lorekeeper sits with a single old road unrolled across their knees. They will not take a step on it until they know who laid each stone, and why it turns by the yew. They walk it slowly, touching the walls, asking the moss its age. Sometimes the story is so sweet that the gate closes while they listen. Behind them, small notes are tucked into cracks for strangers. Some of those notes answer questions that you have not asked yet.',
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
    tale: 'Long after the fire has died at the crossroads inn, the Mapmaker is still drawing. Their sleeves are blue with ink, and a brass compass keeps the corners of many valleys from curling. By day they walk close beside every line, pacing out each bend and asking the shepherds how the hill got its name. They love the moment when two far rivers turn out to be the same water. Yet blank paper calls them, and finished roads wait for feet. When they move on, a chart stays on the table. It shows a house nobody has built yet, and your name is faintly pencilled beside it.',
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
    tale: 'Far out on the black water, where the tide breathes slowly, the Star Reader lies awake in a single small boat. They have set the course by a silver astrolabe, tied the wheel and let the sail decide the rest. They do not hurry toward any shore. They want to learn why the moon drags the sea, and why the gulls turn home before the fog. The sky holds them so long that the keel may wander while their eyes are lifted. Fishermen find their star charts floating in corked bottles. Each one is marked with a reef that nobody else has seen, not yet.',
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
    tale: 'High in the lamp room of a lighthouse, the Navigator watches many sails at once. They give each captain a folded letter with the way written inside, then let the ropes fall. From up there they see what no sailor can, that every ship slows in the same patch of grey water. They ask the old tides why, and send the answer out by coloured flags. But the tower is tall, and a small cry from one deck can thin away in the wind. Their charts are copied in every port. On foggy nights the lamp still turns, although the stairs are empty.',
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
    tale: 'Ask in any mountain village who reached the far pass before the snow, and someone will name the Pathfinder. They scratch the whole journey on a slate before their boots are laced. A staff of ash goes with them, worn pale where the hand holds it, and they test each step before they trust it. They care little for why the mountain stands there, only for the door on its other side. When the ground has slid away, the slate still says go on, and they almost do. Small heaps of stones mark their passing. In the thickest mist, those stones are still warm.',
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
    tale: 'Seven camps sleep on the high pass, and in each one a lamp is turned low at the same moment. The Quartermaster has just walked by. They wrote every camp into a red book before the first tent rose, and they hum while counting loaves, coils of rope and jars of honey. At each fire they lean over the cook\'s shoulder to taste and to put things right. Nothing they love more than a full shelf and a line struck through. Only their ring of keys opens the stores, so hungry people lie awake listening for it. Tonight the jingling has stopped halfway up the hill.',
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
    tale: 'Where the gorge is so deep that echoes come back a season late, the Bridge Builder dreams with their eyes open. They see the whole arch in the mist and scratch it onto copper. They hand it to the masons. Then they walk away whistling, and leave the stones to climb by themselves. The river far below may sing what it likes, for they only want to hear a cart roll over to the other side. A flaw in the copper can sleep until the final arch is set. On still evenings their bridges hum, as if someone were crossing who has not been born.',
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
    tale: 'Before dawn in the desert town, bronze bells begin to ring although no hand is near them. The Caravan Leader is awake. Last winter they drew a road for every wagon, sealed each one with green wax, and now they send them out together. They stay on the high dune, a spyglass in their lap, and let the drivers go to the salt hills, the spice coast and the orchard cities. Their joy is the evening when everything comes home at once, heavy and sweet. Meanwhile a driver waits at a shut gate for one word. Some nights a wagon returns with fruit from a country on no map.',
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
    tale: 'You meet the Riddle Solver at dusk, on their knees before a door with no handle. They did not plan to come here; their feet simply took the turning. With chalk on their fingers they try a mark, watch the stone, rub it out and try another. They would rather know why the hinge sighs than hurry to the feast inside. They stay until the lock gives up its last secret, while the path behind them grows long and the bread grows hard. Where they have knelt, the chalk remains. One question is always left unfinished, and at moonrise something on the other side answers it.',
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
    tale: 'Follow the smell of crushed mint through the wet fields and you will come upon the Herbalist. They set out with an empty basket and no list, stopping wherever a leaf shines. Each root is turned in their fingers, tasted with care, and asked about at every farmhouse door. They wander from meadow to marsh to orchard wall, happiest when a weed from one valley cures a fever in another. At home the pots wait cold, for there is always one more flower beyond the fence. In their cottage, bundles sway from the beams. One has your sickness written on its tag, in old brown ink.',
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
    tale: 'At noon the green lake lies so flat that the sky forgets which way is up. This is where the Deep Diver goes under, with a reed in their mouth and no plan at all. They let the cold current take them where it likes. They are looking for nothing to carry home; they want to know where the light ends and what sleeps beneath it. One water is enough for a whole life. Up on the bank their supper cools and the stars come out unnoticed. Sometimes they leave a wet pearl on the jetty. Inside it, a tiny bell is ringing from the bottom.',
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
    tale: 'A spring wind combs the barley, and the Cloud Chaser is already running. They have no road, only a red kite on a very long string and a satchel full of half-written letters. When a cloud looks like a fox, they follow it; when it turns into a whale, they follow that instead. In every village they ask how the mill sings and why the swallows bend, then they are gone before the kettle boils. Few doors ever learn their name. Yet people find bright feathers on their windowsills. Pick one up, and you may notice your own feet turning toward the hill.',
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
    tale: 'Listen at daybreak in the bamboo forest, and you will hear the Trailblazer before you see them. A short axe rises and falls, one stroke, then a look, then another stroke. They never drew a way through; they make it under their own feet and watch every chip that flies. Questions about old roots can wait, because there is daylight and a village on the far side. They smell a bog early and swing aside. Some stretches come out so crooked that they must be cut again. Travellers thank them without knowing whom to thank, while further in, the knocking goes on.',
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
    tale: 'Frost creeps over the moor, and then, one after another, small orange lights wake across it. The Firestarter is running between them with flint in their pocket and soot on their cheeks. They did not stop to ask whether the wood was ready; they struck and blew and fed the flame with their own hands. Cold people come for warmth, not for explanations, and that suits them well. But there are more fires than one pair of arms can tend. Somewhere behind, a ring of stones turns grey. Deep in its ash, a red eye opens and waits for them.',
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
    tale: 'Down at the harbour, before the fish market opens, a small boat is already missing. The Sailor has lifted a patched sail on a whim and settled back with an orange in their hand. They leave the rudder loose and give the wind the whole work. They care nothing for the names of the currents, only for the gulls that mean land. One horizon at a time is all they want. Sometimes the breeze picks a harbour they never meant to visit, and they shrug and step ashore. Their rope is found tied to strange docks, still dripping, with no boat at the end.',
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
    tale: 'Nobody sees the Storm Rider arrive, but every weather vane in town starts spinning under a still sky. They have leapt from a cliff with their coat spread like a wing, before anyone could say which wind was safe. One gust takes them over the bell towers, another drops them past the vineyards, and they laugh and let both carry them. Why the air moves is a question for calmer people. They snatch something bright from every roof they pass. Landing is the hard part, as the duck ponds know. If you find one wet boot in your garden, look up, because the sky is darkening again.',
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
  FIRST: { tale: 'Behind the last house of the village, where the washing lines end, a gate stands open. The one taking their First Steps waits there with bread tied in a cloth and shoes not yet soft. Nobody can say whether they will draw the road or simply walk it, hurry or linger, take one path or wander down several. The milestones are new to them, and so is the sound of their own feet. They stop often to look back at the chimney smoke. Then they go on. Somewhere ahead, a lantern that was dark yesterday has just been lit.' },
}

// The short form for the end of Recap: the first two sentences of each legend.
export const short = Object.fromEntries(Object.entries(TALES).map(([code, t]) => [code, t.tale.split(/(?<=[.?!]) /).slice(0, 2).join(' ')]))
