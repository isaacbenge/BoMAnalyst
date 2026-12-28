// Each stop points into an installed scripture, never a second copy of its text.
// The first study keeps the original With / Without exercise in HomeStudy.
const groups=[
  ['Listening to God',[
    ['How can I hear His voice?', 'The Good Shepherd', 'Alma 5:38|good shepherd|What name does Alma say the shepherd uses when he calls you?', 'Alma 5:60|voice|What does the shepherd promise to do if you listen?', 'Alma 5:39|shepherd|How does this change the way you read verse 38?'],
    ['What if I miss the first call?', 'Samuel listens', '1 Samuel 3:4|called|What does Samuel say before he knows who is calling?', '1 Samuel 3:8|again|Who helps Samuel recognize the voice?', '1 Samuel 3:10|speak|Whose help could you ask for when you feel unsure?'],
    ['Can a quiet voice reach me?', 'A voice in the quiet', '1 Kings 19:12|still|What does Elijah hear after the fire?', '3 Nephi 11:3|small|How does the small voice affect the people?', '3 Nephi 11:5|ears|What do the people change the third time? What could you try?'],
    ['How do I ask for wisdom?', 'A question in the grove', 'James 1:5|wisdom|What kind of welcome can someone asking for help expect?', 'Joseph Smith—History 1:12|heart|What happens as Joseph thinks about this verse?', 'Joseph Smith—History 1:14|woods|Where could you take one honest question today?'],
    ['What do I do after I ask?', 'Mind and heart', 'D&C 8:2|mind|Which two places does the Lord name?', 'D&C 9:7|ask|What did Oliver think would be enough?', 'D&C 9:8|study|What could you study before asking about a decision?']
  ]],
  ['Jesus Christ',[
    ['What does Jesus notice in a crowd?', 'One by one', 'Mark 5:30|touched|Why might the disciples find this question surprising?', 'Mark 5:34|daughter|How does Jesus address the woman who steps forward?', '3 Nephi 11:15|one by one|What would it feel like to have your own turn with Him?'],
    ['What does it mean to come to Him?', 'An invitation to rest', 'Matthew 11:28|rest|Who receives this invitation?', 'Matthew 11:29|learn|What does Jesus invite us to learn about Him?', '3 Nephi 9:14|come|Picture the Savior’s arms. What would you bring to Him?'],
    ['Why is Jesus called the light?', 'Light in darkness', 'John 8:12|light|What does Jesus promise those who follow Him?', '3 Nephi 18:24|light|How can people see His light in someone else?', 'D&C 50:24|brighter|Where have you noticed a little more light over time?'],
    ['Does He know what pain feels like?', 'The Savior understands', 'Isaiah 53:4|griefs|Which burdens does the writer name?', 'Alma 7:11|pains|What else does Alma include?', 'Alma 7:12|mercy|How might knowing your struggles help someone show you mercy?'],
    ['What changed on Easter morning?', 'At the empty tomb', 'John 20:13|weepest|Why is Mary crying?', 'John 20:16|Mary|What word changes the conversation?', 'John 20:18|seen|What would you want to tell a friend if you were Mary?']
  ]],
  ['Faith and hope',[
    ['Can I begin with a little faith?', 'The seed', 'Alma 32:27|desire|What can you start with when believing feels hard?', 'Alma 32:28|seed|What signs of growth does Alma describe?', 'Alma 32:37|nourish|What small habit would give your seed room to grow?'],
    ['Can belief and doubt sit together?', 'A father asks for help', 'Mark 9:22|compassion|What does this father hope Jesus will do?', 'Mark 9:24|unbelief|What two feelings does he put in one sentence?', 'Ether 12:6|faith|What question could you keep bringing to God while you wait?'],
    ['What can steady my hope?', 'An anchor', 'Ether 12:4|anchor|What does hope hold steady?', 'Hebrews 6:19|anchor|Which words describe the anchor?', 'Moroni 7:41|hope|What does Mormon say our hope rests on?'],
    ['What can I do in a storm?', 'Crossing the water', 'Mark 4:38|carest|What do the frightened disciples ask?', 'Mark 4:39|peace|Which words does Jesus speak to the sea?', 'Mark 4:40|fearful|What would you say if Jesus asked you this question?'],
    ['What if I cannot see the whole path?', 'The next step', '1 Nephi 4:6|led|What does Nephi know and what is still unknown?', 'Proverbs 3:5|trust|What does this verse ask us to lean on?', 'Psalms 119:105|lamp|What is one step you can see by the light you have?']
  ]],
  ['Prayer and peace',[
    ['Where can I pray?', 'Fields and closets', 'Alma 34:20|fields|What everyday work is happening here?', 'Alma 34:26|closets|Where else does Amulek invite people to pray?', 'Alma 34:27|hearts|How could you pray while your hands are busy?'],
    ['How can I pray for a friend?', 'Enos looks outward', 'Enos 1:4|soul|Whose need is on Enos’s mind first?', 'Enos 1:9|brethren|Where does his attention turn next?', 'Enos 1:11|Lamanites|Who might be hard to include in your prayers today?'],
    ['What if my answer takes time?', 'Waiting on the Lord', 'Psalms 13:1|how long|How honest is the writer about waiting?', 'Psalms 13:5|trusted|What is the writer still holding on to?', 'D&C 121:7|peace|Which word might bring comfort while you wait?'],
    ['How do I find peace when I worry?', 'A troubled heart', 'John 14:27|peace|What kind of gift does Jesus offer?', 'Philippians 4:6|thanksgiving|What can go alongside a request for help?', 'Philippians 4:7|hearts|What would you like God’s peace to guard today?'],
    ['How did Jesus pray in sorrow?', 'In the garden', 'Matthew 26:38|sorrowful|What does Jesus ask His friends to do?', 'Matthew 26:39|will|What two wishes can you hear in His prayer?', 'Luke 22:43|strengthening|What might help look like when a hard task remains?']
  ]],
  ['Love and service',[
    ['Who is my neighbor?', 'On the road to Jericho', 'Luke 10:33|compassion|What does the Samaritan feel when he sees the man?', 'Luke 10:34|wounds|Which ordinary supplies become tools for kindness?', 'Luke 10:37|mercy|What is one way to do likewise today?'],
    ['What does love look like in a family?', 'Ordinary kindness', 'Mosiah 4:15|love|What does King Benjamin want children to learn?', '1 Corinthians 13:4|kind|Which part of love is hardest on a busy day?', 'Moroni 7:48|love|Who could you ask for help in loving better?'],
    ['What can I give when I have little?', 'Two small coins', 'Mark 12:42|mites|How much does the widow give?', 'Mark 12:44|living|What does Jesus notice about her gift?', 'Mosiah 4:24|give|What does Benjamin say to people who have nothing to spare?'],
    ['How can I help someone who mourns?', 'Beside a friend', 'John 11:33|weeping|What does Jesus see around Him?', 'John 11:35|wept|What does Jesus do Himself?', 'Mosiah 18:9|mourn|Who might appreciate your company more than an answer?'],
    ['When have I served the Lord?', 'The least of these', 'Matthew 25:35|stranger|Which needs does the King name?', 'Matthew 25:40|least|Who else receives the kindness?', 'Mosiah 2:17|service|Which quiet act of service could you offer this week?']
  ]],
  ['Forgiveness and change',[
    ['Can I come home after a mistake?', 'The waiting father', 'Luke 15:17|himself|What does the son finally notice?', 'Luke 15:20|ran|Who moves first when the two see each other?', 'Luke 15:24|found|What does the father want his household to celebrate?'],
    ['What does a change of heart feel like?', 'Alma remembers', 'Alma 36:17|remembered|Whose words come back to Alma?', 'Alma 36:18|mercy|What does he ask Jesus to do?', 'Alma 36:20|joy|Which words show how different he feels now?'],
    ['Where can I begin to make things right?', 'Zacchaeus', 'Luke 19:5|house|What invitation surprises Zacchaeus?', 'Luke 19:8|restore|What specific repair does he offer?', 'Luke 19:10|lost|How might being sought out help someone change?'],
    ['What can I do with my anger?', 'A gentle answer', 'James 1:19|slow|Which action should be quick and which two should be slow?', 'Proverbs 15:1|soft|How do the two answers differ?', '3 Nephi 11:30|anger|What words could you choose the next time tempers rise?'],
    ['What can I learn from a weakness?', 'Grace is enough', 'Ether 12:23|writing|What worries Moroni about his writing?', 'Ether 12:27|weakness|What does the Lord invite people to do?', '2 Corinthians 12:9|grace|How might grace change the way you see a weakness?']
  ]],
  ['Covenants and discipleship',[
    ['What am I promising at baptism?', 'The waters of Mormon', 'Mosiah 18:8|burdens|Whose burdens are we willing to carry?', 'Mosiah 18:9|witnesses|Where does Alma say we can stand as witnesses?', 'Mosiah 18:10|covenant|Which part of this promise could you practice today?'],
    ['What can I remember during the sacrament?', 'Bread and water', 'Moroni 4:3|remember|What do the people promise to remember?', 'Moroni 5:2|spirit|What promise do both prayers share?', 'D&C 20:77|name|What could taking His name mean on an ordinary Monday?'],
    ['Why does a name matter?', 'Taking His name', 'Mosiah 5:7|children|How does Benjamin describe a new relationship?', 'Mosiah 5:12|name|Where does he want the name to stay?', 'Mosiah 5:13|master|How does serving someone help you know them?'],
    ['What is a firm foundation?', 'Building on rock', 'Matthew 7:24|rock|What does the wise builder do with the words of Jesus?', 'Matthew 7:25|rain|Does the wise builder escape the storm?', 'Helaman 5:12|foundation|What could you build into your day before the next storm?'],
    ['What does it mean to follow Him?', 'Leaving the nets', 'Matthew 4:19|follow|What familiar work does Jesus use to explain His invitation?', 'Matthew 4:20|nets|What do the brothers leave behind?', '2 Nephi 31:10|follow|What is one thing you could do as Jesus did?']
  ]],
  ['Courage and belonging',[
    ['Does God know my name?', 'Known by name', 'Moses 1:4|son|What does God call Moses?', 'John 10:3|name|How does the shepherd call his sheep?', 'Isaiah 49:16|hands|What picture could help you remember that you matter?'],
    ['Can I speak when I feel afraid?', 'A reluctant messenger', 'Exodus 4:10|speech|What makes Moses hesitate?', 'Exodus 4:12|mouth|What help does the Lord offer?', 'Exodus 4:14|Aaron|Who might stand beside you when you need to speak?'],
    ['What can one brave choice do?', 'Esther takes a risk', 'Esther 4:14|time|What possibility does Mordecai ask Esther to consider?', 'Esther 4:16|fast|What support does Esther ask her people for?', 'Esther 5:2|sceptre|What small sign tells Esther she can come closer?'],
    ['How can we belong to one another?', 'A community of care', 'Moses 7:18|heart|What does the name Zion tell us about these people?', '4 Nephi 1:3|common|What changes in the way the people share?', '1 Corinthians 12:26|suffer|How could you share a neighbor’s joy as well as their grief?'],
    ['Is my small effort worth it?', 'Small beginnings', 'Alma 37:6|small|How does Alma describe the way great things happen?', 'D&C 64:33|weary|What does the Lord say to people who feel tired?', 'Galatians 6:9|reap|What small good thing would you like to keep doing?']
  ]]
];
export const guides=groups.flatMap(([group,items])=>items.map(([title,name,...steps])=>({
  id:name.toLowerCase().replace(/[^a-z]+/g,'-').replace(/-$/,''),title,name,group,
  steps:steps.map(spec=>{const [ref,word,question]=spec.split('|');return {ref,word,question};})
})));
export const guideById=new Map(guides.map(g=>[g.id,g]));
