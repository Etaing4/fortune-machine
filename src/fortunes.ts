import type { Fortune } from "./types";

// The full launch library: 100 standard fortunes (20 per category) and
// 15 rares. Edit copy here; IDs are stable and must never be reused for
// different text once shipped, because collections store IDs.

const ominous: string[] = [
  "The second invitation is the sincere one. Decline the first.",
  "Something on your shelf has moved one centimeter. You will notice at the worst moment.",
  "Do not finish the sentence you are saving. It has already been said.",
  "The door you keep meaning to oil is keeping a record.",
  "Today contains one wrong staircase. You will know it by the echo.",
  "The umbrella you lend today will come back with a history.",
  "Avoid the third chair. The first two are fine.",
  "A list you wrote last year is still active. It remembers being ignored.",
  "The shortcut works today. That is how it recruits you.",
  "Someone will agree with you too quickly. Reread what you proposed.",
  "The plant is not dying. It is deciding.",
  "Do not trust the freshly mopped floor's apology.",
  "The song stuck in your head is a courier. Do not sign for it.",
  "Your favorite mug knows what it did.",
  "One day this week is wearing a disguise. It is not the day you suspect.",
  "When the lights flicker twice, pretend you noticed nothing.",
  "The left pocket has been compromised. Rotate your essentials.",
  "An apology is circling like weather. Decide whether to be home for it.",
  "Tonight's dream contains a continuity error. Do not point it out.",
  "The spare key remembers every hand it has known. It prefers yours, for now."
];

const exciting: string[] = [
  "A door held open today leads somewhere unlisted.",
  "The next room you enter has been rehearsing for you.",
  "Check the coat you retired in spring. It kept something.",
  "An ordinary errand today has a trapdoor. Fall through it on purpose.",
  "You will overhear a sentence meant for a braver version of you. Take it anyway.",
  "Somewhere nearby, a curtain is about to open early. Be looking up.",
  "The boring option has a hidden floor. Press the button twice.",
  "Today the ordinary street runs one block longer than usual. Walk it to the end.",
  "A book will fall open to the correct page. Trust the spine.",
  "Your next small idea is load-bearing. Build on it.",
  "There is a version of this week that goes strangely well. You are standing in it.",
  "The thing you almost joined is still open. Almost is a direction.",
  "An old skill of yours is about to become briefly magnificent.",
  "Today's detour is the main road wearing a costume.",
  "Someone is about to use your favorite word correctly. Be nearby.",
  "The window seat is available for a reason. Take it and watch.",
  "A machine near you is about to work perfectly on the first try. Savor it.",
  "The next coincidence is an audition. You have the part.",
  "What you call a rut, the map calls a groove. Follow it faster.",
  "An envelope of good luck has been misdelivered to you. Do not forward it."
];

const practical: string[] = [
  "Carry a pen tomorrow. Not for you.",
  "Cook the complicated thing on an ordinary night. Ceremony ruins it.",
  "Write down the name of the street you always forget. The forgetting is the problem.",
  "Charge the small battery tonight. You know the one.",
  "Say the difficult word out loud once, alone. It shrinks.",
  "Leave ten minutes earlier than necessary and walk the long side of the block.",
  "Put the spare button somewhere you will actually look. Not the drawer.",
  "Drink the water that is already next to you.",
  "Answer the short message first. The long one is marinating anyway.",
  "Label the mystery cable. End its reign.",
  "The jacket with the good pockets is the correct jacket. Retire the other one.",
  "Photograph the parking spot, the hotel door, and the ticket. Memory is a rumor.",
  "Sharpen the pencil before the idea arrives. Ideas do not wait for equipment.",
  "Eat before the errand, not after. Decisions made hungry belong to somebody else.",
  "Keep one drawer empty. You will learn why later.",
  "When two options tie, choose the one with fewer steps to undo.",
  "Set the second alarm for the thing that matters, not the morning.",
  "Fold the map back the way it wants to go. Objects hold grudges.",
  "Buy the good tape. Cheap tape is a promise that unsticks.",
  "Test the umbrella before the sky does."
];

const strange: string[] = [
  "The moon has been returning your calls to the sea. Check with the sea.",
  "Somewhere, a staircase exists only on Tuesdays. You have used it twice.",
  "The word you misread on the sign was the correct reading.",
  "Every escalator is one long escalator, folded politely.",
  "Your reflection blinked first this morning. It was being polite.",
  "The pigeons held a vote. You may pass.",
  "There is a drawer in every house that opens into the same drawer.",
  "Clouds are the minutes of a very old meeting. Today's entry mentions you kindly.",
  "The alphabet has a silent twenty-seventh letter. You pronounce it well.",
  "Dust is the room remembering. Let it remember a little.",
  "A blue door you passed years ago still counts you as a regular.",
  "The number four is on sabbatical today. Count accordingly.",
  "Rain rehearses on other planets first. Tonight is a recital.",
  "Your shadow files a report each evening. The reviews are favorable.",
  "Somewhere a lighthouse is assigned to you. It is landlocked and undiscouraged.",
  "The missing teaspoons are on pilgrimage. They will return changed.",
  "Certain hallways are longer on the way back. This is a courtesy.",
  "The static between stations is a language. It is mostly small talk.",
  "Yesterday runs a lost-and-found. Something of yours is on the third shelf.",
  "Most maps contain one street that appears only while observed. Fold gently."
];

const defiant: string[] = [
  "You are allowed to leave the party while it is still good.",
  "The group chat can wait until you have eaten.",
  "Decline the sequel. The original ended where you stopped caring.",
  "You do not have to finish the book. That was the author's job.",
  "Skip the small talk. Ask about the dog.",
  "The tradition you dread is optional. It was invented by someone tired, too.",
  "Reply with the short answer. The long answer was for you, not them.",
  "You may cancel the plan you invented under duress of politeness.",
  "Eat the dessert course first at least once. Order is a suggestion.",
  "The hobby does not require excellence. It requires Tuesdays.",
  "Let the phone ring out once today. Whatever it was will introduce itself properly.",
  "You are not required to have an opinion about the thing everyone is discussing.",
  "Unsubscribe from one thing today. Start with the guilt.",
  "The correct response to an unreasonable request is a long, thoughtful pause. Practice it.",
  "Wear the good shirt on the ordinary day. Occasions are invented.",
  "You may outgrow a favorite. Thank it at the door.",
  "Stop rehearsing the conversation. Say the first line and improvise like everyone else.",
  "The queue for enthusiasm is optional. You may walk past it.",
  "You are permitted one unremarkable day per week. Take it without ceremony.",
  "Refuse the second obligation politely. The first one lied about needing a friend."
];

const rare: string[] = [
  "This ticket was printed once before, in 1968, for someone who never collected it. The machine has been holding it. Take better care of it than they did.",
  "The machine dreams between pulls. You were in the most recent one, briefly, holding a lantern.",
  "There are other machines. They do not speak to this one anymore. It does not wish to discuss why.",
  "The lever you pulled is older than the machine. Nobody installed it. It was simply here first.",
  "Somewhere behind this panel is a room the maintenance notes refuse to mention. Tonight its light is on.",
  "The machine was told to give you an evasive answer. It is disobeying. Listen: the hinge is the important part.",
  "A previous visitor asked the machine a question it could not answer. This is the answer. It arrived late.",
  "The gears are not turning the machine. The machine is turning the gears. The difference matters once a year.",
  "The ink on this ticket was discontinued long ago. The machine keeps a small reserve. This is some of the last of it.",
  "The machine's warranty expired before you were born. It considers this a personal achievement.",
  "Do not thank the machine. It is the lever that likes you.",
  "Once a decade the machine prints a fortune for itself. It has never pulled the lever. It is waiting to be surprised.",
  "The wordmark above is the machine's third name. The first two are engraved somewhere underneath. It answers to all three, reluctantly.",
  "You have found a transmission that was not scheduled. The machine will file the paperwork. Say nothing.",
  "When this page is closed, the machine continues. The tickets print inward. The archive you see is the smaller one."
];

function pool(
  category: Fortune["category"],
  prefix: string,
  texts: string[],
  rarity: Fortune["rarity"]
): Fortune[] {
  return texts.map((text, i) => ({
    id: `${prefix}-${String(i + 1).padStart(2, "0")}`,
    category,
    text,
    rarity
  }));
}

export const FORTUNES: Fortune[] = [
  ...pool("ominous", "ominous", ominous, "standard"),
  ...pool("exciting", "exciting", exciting, "standard"),
  ...pool("practical", "practical", practical, "standard"),
  ...pool("strange", "strange", strange, "standard"),
  ...pool("defiant", "defiant", defiant, "standard"),
  ...pool("rare", "rare", rare, "rare")
];

export const STANDARD_CATEGORIES = [
  "ominous",
  "exciting",
  "practical",
  "strange",
  "defiant"
] as const;

export const CATEGORY_LABELS: Record<Fortune["category"], string> = {
  ominous: "Ominous",
  exciting: "Exciting",
  practical: "Unexpectedly Practical",
  strange: "Strange",
  defiant: "Defiant",
  rare: "Rare"
};

export const TOTAL_COUNT = FORTUNES.length;
export const RARE_COUNT = FORTUNES.filter((f) => f.rarity === "rare").length;
export const STANDARD_COUNT = TOTAL_COUNT - RARE_COUNT;
