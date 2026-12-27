import {themes} from '#app/core/Lab.js';
import {examples} from '#app/core/VoiceStudy.js';

// Each guide follows the same three questions. Its example opens real tool
// controls, so changing the text, book or edition always recomputes the result.
const guides={
  titles:['See which names people use for Christ, God, the Holy Spirit or the adversary.',
    'Choose a group, then a name. Try Jesus Christ first.',
    'Read the highlighted name in a verse. Who is speaking about whom?',
    'Choose another name. Does it tell you something different about the person?'],
  M25:['Find two verses that share two short phrases in the same order.',
    'Choose a row. Read each colored phrase aloud in both verses.',
    'Read the words between the phrases. What is each speaker asking the listener to do?',
    'Try Any length. A shared phrase is a reason to compare the verses. It cannot tell us how it got there.'],
  M26:['Follow an action from the person doing it to the person receiving it.',
    'Choose a subject, such as an angel, then pick an action from the list.',
    'Read the verse from left to right. Who does the action? Who receives it?',
    'Try Include pronouns. Look back a verse to check who “he” or “they” means.'],
  M27:['See where a word suddenly appears more often or starts to disappear.',
    'Pick a theme and a row. Imagine folding the row of verses in half.',
    'Look for the half with more marks. Read where the change starts. Did someone new begin to speak?',
    'Try a shorter row. A change in wording may happen while the speaker is still teaching the same idea.'],
  M28:['Find a returning idea or a change between neighboring verses.',
    'Try Whole chapter. Choose a pair of verses. In a mirror, compare the two ends and work inward.',
    'Read both verses. Which idea continues? Which words introduce something new?',
    'Try Sharp turns. The first verse has no earlier neighbor. A large bar points to a wording change worth reading.'],
  M29:['See whether two groups of words appear and fall quiet in a similar rhythm.',
    'Pick two themes. Read across the two rows of marks, one verse at a time.',
    'Look for places both rows get busy. Does one group tend to come a little earlier? Read those verses.',
    'Try a different passage length. A steady beat can have a gap between the groups. It does not mean they share a verse or cause each other.'],
  M30:['Compare a passage that repeats a few words with one that uses many different words.',
    'Choose More repetition. Pick a row and read the first few lines aloud.',
    'Which words keep coming back? Is this a list of names, a prayer or a lesson?',
    'Choose More variety. Read the new example. A larger vocabulary does not make a verse more important.'],
  M31:['See how much of one verse can be written using pieces of another.',
    'Choose Across works. Pick a pair and read the two verses together.',
    'What words could you copy from one verse into the other? What would you have to write yourself?',
    'Try Shuffle words. We mix up one verse and try again. If the match gets weaker, the order of the words mattered.'],
  M32:['Compare how often two voices use little words like “and” or “the”.',
    'Pick a pair of voices. The tool takes the same number of words from each.',
    'Choose a little word with a noticeable gap. Read an example from each voice.',
    'Try another sample size. Is one speaker telling a story while the other is teaching? A score cannot identify an author.'],
  M33:['Find what Jesus asks people to do and what He does for them.',
    'Choose Invitations and pick an action. Try “love” in the example.',
    'Read the words that follow the action. Whom are the listeners asked to love?',
    'Try Actions or Promises & warnings. Check who is speaking before treating a line as a promise.'],
  M34:['Read two accounts of an event and notice what each storyteller includes.',
    'Pick an event and choose Actions. Look for a word that appears in only one account.',
    'Read both accounts. Who is listening each time? What does the speaker want them to remember?',
    'Choose Feelings. A shorter account can leave out a detail and still tell the same story.'],
  M35:['Follow a repeated word as the story changes around it.',
    'Choose Remember and open a row. Start with the earliest verse.',
    'Follow the word into the next verse that uses it. What comes to mind each time?',
    'Try Contrasts. Read what happens between the two ideas before deciding what changed.'],
  M36:['See how different words can fill a blank in the same phrase.',
    'Choose a line with a blank. Read the four words that stay the same.',
    'Pick two different endings and read the verses. How does each ending change the invitation?',
    'Try Middle word. A familiar phrase may be shared by many speakers.'],
  M37:['Look for a choice and what the verse says may follow it.',
    'Choose a row. Read the part that starts with “if” or “inasmuch as”.',
    'Follow the arrow and read the whole verse. What is asked? What is promised or warned about?',
    'Check for words like “not”. Some lines give ordinary instructions. Look for who is making a promise.'],
  M38:['See whether a repeated phrase moves from talking about someone to speaking to someone.',
    'Choose a phrase and find nearby words like “his”, “their” or “your”.',
    'Read the matches in order. Who is being talked about? Who is listening?',
    'Try Three shared words. A different pronoun can still refer to the same group.'],
  M39:['Line up two scripture passages and see which words change.',
    'Choose Different wording. Read the plain words in both verses.',
    'Pause at each highlighted word. How does the extra wording affect what you understand?',
    'Try Changed verbs. Check the whole sentence before deciding whether the teaching changed.'],
  M40:['Compare two ways the English text says something, like “did remember” and “remembered”.',
    'Choose a pair of word forms. Read an example of each.',
    'Say the same sentence using the other form. Does it sound different? Does the meaning change?',
    'Try another edition. English wording alone cannot tell us the original language.'],
  M41:['Compare which little words tend to follow each other in two voices.',
    'Choose a pair of voices. Pick one arrow between two little words.',
    'Find those words in each example. They can have other words between them. What is each speaker saying?',
    'Try another pair. Repeated sayings can make voices sound alike. The score cannot identify a writer.'],
  M42:['Find a spelling that appears in just one book of a scripture collection.',
    'Pick a word and read its verses. For “shipping”, try Like “shipping” to compare works.',
    'Read the verses in each book. What is being carried, and where is it going?',
    'Try Used twice or more. A plural or another spelling may turn up in a different book.']
};
const starters={titles:'Jesus Christ',M25:'two shared phrases',M26:'who spoke to whom',M27:themes[0][1],
  M28:'D&C 14, one verse at a time',M29:themes[0][0],M30:'repeated words',M31:'two verses side by side'};

export function guideFor(id){
  if(!Object.hasOwn(guides,id))throw Error('Missing study guide');
  const [intro,...steps]=guides[id];
  return {intro,steps,example:examples[id]?.[0]||starters[id]};
}

export function starterFor(id){
  const [,a,b]=themes[0];
  if(id==='M27'||id==='M29')return {theme:0,query:a,other:id==='M29'?b:''};
  if(id==='M28')return {work:'dc',book:'D&C 14',mode:'whole'};
  if(id==='M42')return {mode:'shared'};
  return {};
}
