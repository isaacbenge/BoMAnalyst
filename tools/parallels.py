"""Case-selected language clusters. Search whole chapters for the narrowest lexical span."""
from scan import *
cases=[
("Two systems in one lesson","1 Nephi 1","1–3","Thebes, Egypt","TT99 ostracon · Schneider, 2018",
"learning taught|jews jewish hebrew|egyptian egyptians",
"Nephi pairs Jewish learning with Egyptian language while describing his own education. Could a learning exercise leave traces of both traditions?",
"Schneider reads a 15th-century BCE Theban writing exercise as preserving a Semitic alphabet sequence, possibly two. The second reading is a proposal.",
"An ordering of letters is not a language. The shard predates the story by centuries. Neither the passage nor the shard supplies a decipherment key.",
"Look for a repeatable sign-to-sound mapping in independent bilingual material. English word order cannot make that test."),
("Bulk freight for construction","Helaman 3","7–11","Wadi al-Jarf, Egypt","Merer’s logbook · found 2013, report 2016",
"timber wood|build built building buildings|shipping ships ship",
"With little timber locally, the narrative puts shipping between a shortage and new construction. That sequence suggests a supply chain worth testing.",
"A papyrus recovered at a Red Sea port records Merer’s transport of limestone by water to the Giza pyramid project. The journey used the Nile and canals.",
"The papyrus describes stone in Egypt more than two millennia earlier. The verse leaves the cargo implicit. The closest KJV hit, Isaiah 60, describes ships carrying other goods. Shipping itself is a common solution.",
"Compare wood provenance in construction phases with tree ranges and navigable routes, allowing for local regrowth."),
("From lessons to ledgers","Mosiah 24","4–7","Athribis, Egypt","Inscribed pottery · University of Tübingen, 2022",
"teach taught teachers|write record records|trade buy sell",
"The account moves from language teaching to personal correspondence and then trade. Do school exercises and business records survive together elsewhere?",
"The Athribis excavation recovered more than 18,000 inscribed sherds, including writing exercises and transactions in food and goods. Many use Demotic.",
"The only KJV hit, Mark 10, uses “write” for divorce. A site assemblage can span generations. Coexistence cannot show that lessons increased trade, or identify a particular population.",
"Test whether business records increase after dated teaching exercises in the same community, adjusting for excavation volume."),
("Who actually held the pen?","Omni 1","8–11","Arad, Judah","Handwriting study · Shaus et al., 2020",
"write wrote written|hand hands|delivered deliver",
"The two shortest spans in both editions fall in consecutive books. Jarom 1:14–15 uses “hands” for custody in nine words. Omni 1:9 uses “hand” for writing in eleven. Chemish reports seeing a predecessor write on the day of transfer.",
"A forensic examiner distinguished at least twelve hands among eighteen Arad inscriptions around 600 BCE. Algorithmic estimates were more conservative.",
"The date concerns Judah. The comparison is between evidence types. A narrator’s claim in translation supplies no handwriting sample.",
"Count explicit eyewitness claims separately from changes of narrator. An English wordprint cannot verify the hand."),
("Royal revenue and wine","Mosiah 22","7, 10","Samaria, Israel","Administrative sherds · Faigenbaum-Golovin et al., 2020",
"tax taxes tribute|wine vineyards vineyard|king kings",
"The closest hit is Limhi’s explicit wine tribute, paired with an extra gift. The other hit is Mosiah 11, where Noah taxes grain and later produces wine. Its shortest span is 386 words against Limhi’s 18.",
"Early eighth-century BCE ostraca record shipments of wine and oil to Samaria. A study of 31 inscriptions favors just two scribes at the center.",
"Shipments need not be taxes. Nehemiah 5:4 scores even closer but describes borrowing against vineyards, not wine delivery.",
"Code every commodity as levy, royal production or shipment before comparing administrative systems."),
("What survives a burned archive?","Alma 14","8","En-Gedi, Judean Desert","Virtual unwrapping · University of Kentucky, 2016",
"records record books book|fire burned burnt|scriptures scripture law",
"In 12 words, the passage puts records of scripture in a fire. The best KJV match, Joshua 8:31, is a false positive. The offering burns, not the book. How far does burning predict permanent loss?",
"Tomographic reconstruction recovered text from a badly burned scroll of Leviticus. The published image distinguishes surviving lines from reconstructed ones.",
"The later scroll was found elsewhere. No substrate is identified in Alma. Survival in one fire says nothing about whether this episode occurred.",
"Separate intent, material and recoverability in accounts of loss. Report legible signs independently of restored text."),
("Wealth beyond the city center","3 Nephi 6","7–12","Southern Belize","Uxbenká and Ix Kuku’il · Thompson et al., 2021",
"cities city|riches rich poverty poor|merchants lawyers officers",
"Rebuilding, occupational titles and unequal chances for education appear in rapid succession. Which of these differences could a settlement survey detect?",
"Researchers compared variation in house sizes at multiple scales in two Classic Maya centers. The centers had similar levels of estimated wealth inequality despite different settlement densities.",
"House size is a proxy for investment. It cannot directly measure schooling, occupational titles or the text’s social ranks.",
"Compare inequality within neighborhoods and between them, then test access to writing separately with independent finds."),
("The food left behind","3 Nephi 4","1–4","Joya de Cerén, El Salvador","Field excavations · Colorado project report, 2011",
"deserted desolate|food provisions grain|gathered reserved",
"The account describes a deliberate withdrawal with movable provisions. What would the same countryside look like after a sudden departure?",
"Volcanic ash at the Classic Maya village preserved cultivated fields, including raised planting beds and traces of manioc cultivation as well as maize.",
"Cerén is a sudden burial, not a planned evacuation. Fields remain even if portable food leaves. No seven-year reserve follows from this comparison.",
"Test for contrasts between standing crops, household stores and stores at a receiving settlement, controlling for preservation."),
("A market without a price tag","Helaman 6","8–13","Calakmul, Mexico","Painted pyramid · Carrasco Vargas et al., 2009",
"buy sell trade|grain corn wheat barley|women woman",
"Buying and selling, grain production and women’s textile labor occur within a single economic description. Do images of provisioning show the same activities?",
"Excavators documented Maya mural scenes of distributing goods and food, with many women depicted. Hieroglyphic labels identify people associated with maize grain and salt.",
"The murals do not establish prices or even prove a sale. Women in the scenes are not thereby identified as the spinners in the passage.",
"Distinguish an exchange of goods from serving food. Look for prices, accounts or weights independent of the imagery."),
("Skilled work and social rank","Alma 1","26–29","Aguateca, Guatemala","Household craft evidence · Aoyama, 2007",
"priest priests teacher teachers|labor labors work|cloth apparel linen",
"Teachers return to ordinary work. Plain dress sits beside abundant cloth. Do specialized roles preclude household production?",
"At Late Classic Aguateca, tool wear and household contexts link high-status scribal households to craft production. Structure M8-8 also had textile equipment.",
"The household evidence cannot attribute every task to a scribe. A court artist is unlike a priest in a community professing equality.",
"Hold wealth constant and compare production tools across households with and without evidence of specialized writing."),
("Drought and dissent run opposite ways","Helaman 11","1–7, 17–18","Mayapan, Mexico","Paleoclimate synthesis · Kennett et al., 2022",
"contentions contention strife wars war|dry rain drought|grain famine",
"Conflict precedes famine. The narrative reports fighting subsiding as famine intensifies, followed by rain and renewed production.",
"At Mayapan, archaeological, historical and climate records associate drought around 1400–1450 CE with rising factional conflict.",
"This is a counterexample to a simple same-direction parallel. It is much later than the narrative. Correlation does not fix a single cause.",
"Code order and direction of change separately. Compare episodes of cooperation as well as episodes of conflict during food stress."),
("Several clocks on one page","3 Nephi 2","5–8","Xultún, Guatemala","Painted tables · Boston University, 2012",
"years year|reckon reckoning|sign signs",
"The only two matches are 3 Nephi 2:8 and 8:2–3. The first adopts a new starting point after listing 100, 609 and 9 elapsed years. The second questions the count while awaiting another sign.",
"A ninth-century Maya room preserves numerical tables with long calendar calculations and astronomical cycles on its walls.",
"Elapsed years from political or sacred events are different from astronomical periods. Neither the units nor the epochs are shown to correspond.",
"Require at least two independent dated anchors and a specified conversion rule before proposing any shared calendar.")
]

def spans(vs,terms):
    idx={t:i for i,s in enumerate(terms) for t in s}
    assert len(idx)==sum(map(len,terms))
    for k,_,loc,x in groups(vs):
        latest={}
        best=None
        for j,t in enumerate(x):
            if t not in idx:continue
            latest[idx[t]]=j
            if len(latest)==len(terms):
                i=min(latest.values())
                if not best or j-i+1<best[0]:
                    best=[j-i+1,k,loc[i],loc[j],i,[[x[latest[a]],loc[latest[a]]] for a in range(len(terms))]]
        if best:yield best
def build(vss):
    out=[]
    urls=read(research/'discoveries.json')
    for i,((title,k,vers,place,source,terms,summary,observation,limit,test),url) in enumerate(zip(cases,urls,strict=True),1):
        terms=[s.split() for s in terms.split('|')]
        results={key:sorted(spans(v,terms),key=lambda row:row[0]) for key,v in vss.items()}
        row=next((x for x in results['1830'] if x[1]==k),None)
        print(i,k,row,'counts',*[len(rows) for rows in results.values()])
        out.append(dict(type='history',id=f'H{i:02}',title=title,chapter=k,verses=vers,place=place,source=source,url=url,terms=terms,summary=summary,observation=observation,limit=limit,test=test,results=results))
    return out
if __name__=='__main__':
    build({src:read(data/(src+'.json')) for src in ['1830','modern','kjv']})
