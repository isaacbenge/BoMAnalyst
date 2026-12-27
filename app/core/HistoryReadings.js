// Each reading points back to its case's existing passage and cited source.
// Keep interpretation separate from chapter counts and archaeological evidence.
const readings={
  H01:[
    'Nephi tells us about his teachers and his language before he tells his story. What does he want us to know about the person keeping this record?',
    'In verses 1–2, find who taught Nephi. Then find the two groups he names when he describes his writing.',
    'A writing exercise from Egypt may preserve the order of letters from another tradition. It gives us a way to picture learning across languages. It cannot tell us what Nephi’s writing looked like.',
    'Why might Nephi tell you in verse 3 that he made the record with his own hand?'],
  H02:[
    'Building a home takes more than knowing how to build. These families had to solve a shortage together.',
    'Find what was scarce in verse 7. Look for two ways the people responded in verses 9–11. What could they make nearby? What could arrive by water?',
    'An Egyptian record tells how workers moved stone by water for a building project. It helps us picture the work of moving heavy supplies. Helaman names a shortage but leaves the cargo unnamed.',
    'In verse 11, who could build because someone else sent help? When have you seen that kind of help?'],
  H03:[
    'A lesson can change more than the life of one student. These verses ask us to notice what people do once they can write to each other.',
    'Follow the teachers in verses 4–6. What did they teach? What did they leave out? Look for the things people could do in verse 7.',
    'At Athribis, broken pieces of pottery bear both school exercises and records of goods. They show two uses of writing in one place. They cannot tell us whether schooling made the people richer.',
    'How might learning to write help a family far from home? What else would you want the teachers to pass on?'],
  H04:[
    'Keeping a record means both writing it and trusting someone else to care for it. Chemish lets us see the moment those jobs change hands.',
    'Read verses 8–9. Name the person who gives up the plates and the person who receives them. Find what Chemish says he saw for himself.',
    'Researchers compared handwriting on pieces of pottery at Arad to ask how many people wrote on them. In Omni we have a witness describing the handoff. An English translation gives us no handwriting to compare.',
    'Why might it matter to Chemish that his brother wrote on the very day he passed on the plates?'],
  H05:[
    'Two deliveries can look alike from the outside and serve very different purposes. Limhi’s plan depends on that difference.',
    'Read the plan in verse 7 and what actually happened in verse 10. Which wine was owed as tribute? Which wine was sent as an extra gift?',
    'Records at Samaria list deliveries of wine and oil. A shipping record can tell us what moved while leaving us unsure why it was sent.',
    'If you only had a list of the wine sent, what part of the escape plan would you miss?'],
  H06:[
    'Alma 14 tells of people being killed for their faith and their scriptures being burned. Read gently. You can pause here.',
    'Read verse 8 slowly. Notice the people first. Then find what the attackers do to the records those people believed.',
    'Researchers could read parts of a badly burned scroll from En-Gedi. That scroll comes from another time and place. We do not know what happened to the records in Alma after the fire.',
    'What does the writer preserve for us about the people, even though we cannot read their copies of the scriptures?'],
  H07:[
    'Roads and cities can grow while children have very different chances to learn. The writer asks us to look past the buildings.',
    'Read about the rebuilding in verses 7–8. Now read verse 12. What could a rich family offer that a poor family might struggle to provide?',
    'Researchers in Belize compared house sizes to learn about differences in wealth. The size of a house cannot tell us who was taught to read.',
    'Whose story might be missing if we measured a community’s success by its buildings alone?'],
  H08:[
    'The robbers find empty cities. Reading from the families’ point of view helps explain how those empty cities protected people.',
    'Picture leaving home. In verses 1–3, name what the families left behind and what they gathered. In verse 4, find how long they hoped their supplies would last.',
    'Ash covered the village of Cerén so quickly that traces of planted fields survived. Imagine what would still be in the ground if families had time to take their food away. A field alone cannot tell us how much food they stored.',
    'Why did gathering in one place matter as much as gathering food? Whom would you want to make sure had enough?'],
  H09:[
    'It is easy to read about riches and miss the people who made the food and clothing. These verses bring their work into view.',
    'Find the buying and selling in verse 8. Then read verses 12–13. Who grows food? Whose work making cloth does the writer name?',
    'Paintings at Calakmul show people, including many women, handing out goods and food. You can see an exchange without knowing if someone paid for it.',
    'Which everyday task would you add to a picture of this community? Who might otherwise go unnoticed?'],
  H10:[
    'Alma puts teaching, working and sharing side by side. That helps us see what equality looked like in an ordinary day.',
    'Find what the priests do after teaching in verse 26. Read verses 27 and 29 together. How can people have plenty of cloth and still dress simply?',
    'Tools found in the homes of scribes at Aguateca suggest that skilled households also made things. They cannot tell us exactly who used each tool or what those families believed about equality.',
    'How does the way the people use their belongings help explain the way they treat one another?'],
  H11:[
    'When food runs short, do people fight more or turn toward each other? Two communities give us different stories to think about.',
    'In verses 1–7, put the fighting, Nephi’s prayer, the famine and the people’s remembering in order. What changes in verses 17–18?',
    'At Mayapan, a much later drought came during growing conflict. In Helaman the fighting eases as hunger grows. Hard times do not always lead people to make the same choices.',
    'What do the people remember in verse 7? What do they do after the rain returns?'],
  H12:[
    'A community can tell you what matters to it by the event it chooses to call the beginning.',
    'Find the three numbers in verses 5–7. Ask “Years since what?” for each one. Then find which event the people choose in verse 8.',
    'Numbers on a wall at Xultún show people keeping track of long cycles in the sky. These verses count years from events in a people’s story. Both keep time, but the numbers serve different purposes.',
    'If you told your own story in years before and after one moment, which moment would you choose?']
};
export function historyReading(id){
  const [why,how,connection,question]=readings[id];
  return {why,how,connection,question};
}
