import { SATQuestion } from '../types/sat';

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

const CHART_WETLAND_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 280" font-family="system-ui, -apple-system, sans-serif">
  <rect width="460" height="280" fill="#ffffff"/>
  <text x="230" y="24" text-anchor="middle" font-size="13" font-weight="700" fill="#1A1D24">Average Peak Runoff Reduction by Site Type (%)</text>
  <line x1="64" y1="50" x2="430" y2="50" stroke="#E5E9F2" stroke-width="1"/>
  <line x1="64" y1="95" x2="430" y2="95" stroke="#E5E9F2" stroke-width="1"/>
  <line x1="64" y1="140" x2="430" y2="140" stroke="#E5E9F2" stroke-width="1"/>
  <line x1="64" y1="185" x2="430" y2="185" stroke="#E5E9F2" stroke-width="1"/>
  <line x1="64" y1="230" x2="430" y2="230" stroke="#334155" stroke-width="1.5"/>
  <line x1="64" y1="44" x2="64" y2="230" stroke="#334155" stroke-width="1.5"/>
  <text x="56" y="54" text-anchor="end" font-size="11" fill="#525B6B">80%</text>
  <text x="56" y="99" text-anchor="end" font-size="11" fill="#525B6B">60%</text>
  <text x="56" y="144" text-anchor="end" font-size="11" fill="#525B6B">40%</text>
  <text x="56" y="189" text-anchor="end" font-size="11" fill="#525B6B">20%</text>
  <text x="56" y="234" text-anchor="end" font-size="11" fill="#525B6B">0%</text>
  <rect x="96" y="90" width="44" height="140" fill="#2346D9" rx="2"/>
  <text x="118" y="84" text-anchor="middle" font-size="10" font-weight="600" fill="#1A1D24">62%</text>
  <rect x="146" y="113" width="44" height="117" fill="#94A3B8" rx="2"/>
  <text x="168" y="107" text-anchor="middle" font-size="10" font-weight="600" fill="#1A1D24">52%</text>
  <text x="143" y="248" text-anchor="middle" font-size="11" fill="#1A1D24">Moderate Storms</text>
  <rect x="278" y="72" width="44" height="158" fill="#2346D9" rx="2"/>
  <text x="300" y="66" text-anchor="middle" font-size="10" font-weight="600" fill="#1A1D24">70%</text>
  <rect x="328" y="59" width="44" height="171" fill="#94A3B8" rx="2"/>
  <text x="350" y="53" text-anchor="middle" font-size="10" font-weight="600" fill="#1A1D24">76%</text>
  <text x="325" y="248" text-anchor="middle" font-size="11" fill="#1A1D24">100-Year Storms</text>
  <rect x="130" y="260" width="10" height="10" fill="#2346D9" rx="1"/>
  <text x="145" y="269" font-size="10.5" fill="#334155">Restored Marsh</text>
  <rect x="255" y="260" width="10" height="10" fill="#94A3B8" rx="1"/>
  <text x="270" y="269" font-size="10.5" fill="#334155">Concrete Basin</text>
</svg>
`);

const RIGHT_TRIANGLE_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240" font-family="system-ui, -apple-system, sans-serif">
  <rect width="360" height="240" fill="#ffffff"/>
  <polygon points="75,195 285,195 75,45" fill="#F8FAFC" stroke="#1A1D24" stroke-width="2.2" stroke-linejoin="round"/>
  <rect x="75" y="177" width="18" height="18" fill="none" stroke="#1A1D24" stroke-width="1.6"/>
  <text x="64" y="42" font-size="15" font-weight="700" font-style="italic" fill="#1A1D24">A</text>
  <text x="58" y="208" font-size="15" font-weight="700" font-style="italic" fill="#1A1D24">B</text>
  <text x="293" y="204" font-size="15" font-weight="700" font-style="italic" fill="#1A1D24">C</text>
  <text x="50" y="125" font-size="14" font-weight="600" fill="#2346D9">9</text>
  <text x="192" y="108" font-size="14" font-weight="600" fill="#2346D9">15</text>
  <text x="180" y="226" text-anchor="middle" font-size="11" font-style="italic" fill="#64748B">Note: Figure not drawn to scale.</text>
</svg>
`);

const CIRCLE_XY_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 270" font-family="system-ui, -apple-system, sans-serif">
  <rect width="340" height="270" fill="#ffffff"/>
  <g stroke="#E8ECF4" stroke-width="1">
    <line x1="40" y1="30" x2="40" y2="230"/><line x1="80" y1="30" x2="80" y2="230"/>
    <line x1="120" y1="30" x2="120" y2="230"/><line x1="160" y1="30" x2="160" y2="230"/>
    <line x1="200" y1="30" x2="200" y2="230"/><line x1="240" y1="30" x2="240" y2="230"/>
    <line x1="280" y1="30" x2="280" y2="230"/>
    <line x1="30" y1="50" x2="310" y2="50"/><line x1="30" y1="90" x2="310" y2="90"/>
    <line x1="30" y1="130" x2="310" y2="130"/><line x1="30" y1="170" x2="310" y2="170"/>
    <line x1="30" y1="210" x2="310" y2="210"/>
  </g>
  <line x1="30" y1="90" x2="312" y2="90" stroke="#334155" stroke-width="1.5"/>
  <line x1="120" y1="24" x2="120" y2="236" stroke="#334155" stroke-width="1.5"/>
  <text x="316" y="94" font-size="12" font-style="italic" fill="#1A1D24">x</text>
  <text x="124" y="22" font-size="12" font-style="italic" fill="#1A1D24">y</text>
  <circle cx="176" cy="132" r="78" fill="#EEF2FF" fill-opacity="0.35" stroke="#2346D9" stroke-width="2.2"/>
  <circle cx="176" cy="132" r="3.5" fill="#1A1D24"/>
  <line x1="176" y1="132" x2="254" y2="132" stroke="#1A1D24" stroke-width="1.5" stroke-dasharray="4,3"/>
  <text x="172" y="150" font-size="11.5" font-weight="600" fill="#1A1D24">(4, -3)</text>
  <text x="215" y="124" font-size="12" font-style="italic" font-weight="700" fill="#2346D9">r</text>
  <text x="170" y="256" text-anchor="middle" font-size="11" fill="#525B6B">x² - 8x + y² + 6y = 24</text>
</svg>
`);

const PERPENDICULAR_LINE_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 250" font-family="system-ui, -apple-system, sans-serif">
  <rect width="340" height="250" fill="#ffffff"/>
  <g stroke="#E8ECF4" stroke-width="1">
    <line x1="50" y1="25" x2="50" y2="220"/><line x1="100" y1="25" x2="100" y2="220"/>
    <line x1="150" y1="25" x2="150" y2="220"/><line x1="200" y1="25" x2="200" y2="220"/>
    <line x1="250" y1="25" x2="250" y2="220"/><line x1="300" y1="25" x2="300" y2="220"/>
    <line x1="30" y1="45" x2="315" y2="45"/><line x1="30" y1="95" x2="315" y2="95"/>
    <line x1="30" y1="145" x2="315" y2="145"/><line x1="30" y1="195" x2="315" y2="195"/>
  </g>
  <line x1="30" y1="195" x2="315" y2="195" stroke="#334155" stroke-width="1.5"/>
  <line x1="100" y1="20" x2="100" y2="225" stroke="#334155" stroke-width="1.5"/>
  <text x="320" y="199" font-size="12" font-style="italic" fill="#1A1D24">x</text>
  <text x="104" y="18" font-size="12" font-style="italic" fill="#1A1D24">y</text>
  <!-- Line 2x + 5y = 15 -->
  <line x1="40" y1="138" x2="305" y2="202" stroke="#64748B" stroke-width="2"/>
  <text x="232" y="176" font-size="11" fill="#525B6B">2x + 5y = 15</text>
  <!-- Line k perpendicular through (4, 11) -->
  <line x1="88" y1="214" x2="188" y2="30" stroke="#2346D9" stroke-width="2.3"/>
  <circle cx="164" cy="74" r="4" fill="#2346D9"/>
  <text x="174" y="76" font-size="11.5" font-weight="600" fill="#1A1D24">(4, 11)</text>
  <text x="192" y="42" font-size="12" font-style="italic" font-weight="700" fill="#2346D9">k</text>
</svg>
`);

/**
 * 17 authentic original Digital SAT-style questions spanning all 8 official domains
 * (9 Reading & Writing + 8 Math, including visual chart/diagram questions & Math SPR grid-ins)
 * with complete SAT Educator Suite style choice-by-choice rationales.
 */
export const SEED_QUESTIONS: SATQuestion[] = [
  // --- READING AND WRITING (9 questions, including Quantitative Evidence with Chart) ---
  {
    id: 'q-rw-01',
    externalId: 'a84f19c2',
    assessment: 'SAT',
    section: 'Reading and Writing',
    domain: 'Craft and Structure',
    skill: 'Words in Context',
    difficulty: 'Easy',
    format: 'mcq',
    passage:
      'Although the newly uncovered ceramic fragments from the coastal settlement initially appeared too worn to yield historical insights, chemical residue analysis proved remarkably ______: trace lipids inside the clay revealed that residents traded olive oil across routes previously thought to have opened centuries later.',
    stem: 'Which choice completes the text with the most logical and precise word or phrase?',
    choices: [
      { label: 'A', text: 'fruitful' },
      { label: 'B', text: 'tentative' },
      { label: 'C', text: 'redundant' },
      { label: 'D', text: 'obsolete' },
    ],
    correctAnswer: 'A',
    rationale:
      'Choice A is the best answer because "fruitful" means producing useful or valuable results. The clause after the colon explains that the analysis uncovered major new evidence about ancient trade routes, contrasting with the initial expectation that the fragments were too worn to yield insights. Choice B is incorrect because "tentative" suggests uncertainty, whereas the passage states the lipids revealed concrete trade links. Choice C is incorrect because "redundant" means unnecessary repetition. Choice D is incorrect because "obsolete" means outdated.',
    source: 'built-in',
  },
  {
    id: 'q-rw-09',
    externalId: 'r902f4b8',
    assessment: 'SAT',
    section: 'Reading and Writing',
    domain: 'Information and Ideas',
    skill: 'Command of Evidence (Quantitative)',
    difficulty: 'Medium',
    format: 'mcq',
    imageUrl: CHART_WETLAND_SVG,
    imageAlt: 'Bar chart comparing average peak runoff reduction for Restored Marsh (62% moderate storms, 70% 100-year storms) vs Concrete Basin (52% moderate storms, 76% 100-year storms).',
    imageCaption: 'Adapted from municipal flood retention records across 14 watersheds.',
    passage:
      'Hydrologists comparing green infrastructure with conventional concrete detention basins measured average peak stormwater runoff reduction across two rainfall intensity categories. While engineers often assume engineered concrete basins outperform natural wetlands across every storm intensity, the dataset indicates that ______',
    stem: 'Which choice most effectively uses data from the graph to complete the statement?',
    choices: [
      {
        label: 'A',
        text: 'restored marshes achieved greater average peak runoff reduction than concrete basins during moderate storms (62% versus 52%), even though concrete basins slightly outperformed marshes during 100-year storms.',
      },
      {
        label: 'B',
        text: 'concrete basins reduced peak runoff by less than half during both moderate storms and 100-year storms.',
      },
      {
        label: 'C',
        text: 'restored marshes achieved higher peak runoff reduction during moderate storms than they did during 100-year storms.',
      },
      {
        label: 'D',
        text: 'neither site type reduced peak runoff by more than 70% during extreme 100-year storm events.',
      },
    ],
    correctAnswer: 'A',
    rationale:
      'Choice A is the best answer because it accurately cites the chart data (62% for restored marshes vs. 52% for concrete basins during moderate storms, and 70% vs. 76% during 100-year storms) to nuance the assumption that concrete basins outperform wetlands in every storm category. Choice B misreads the values (concrete basins achieved 52% and 76%, both over 50%). Choice C reverses the restored marsh values (62% < 70%). Choice D ignores that concrete basins achieved 76% during 100-year storms.',
    source: 'built-in',
  },
  {
    id: 'q-rw-02',
    externalId: 'b31e07d4',
    assessment: 'SAT',
    section: 'Reading and Writing',
    domain: 'Craft and Structure',
    skill: 'Cross-Text Connections',
    difficulty: 'Hard',
    format: 'mcq',
    passage:
      'Text 1\nUrban hydrologists have long favored concrete stormwater basins because they offer predictable retention volumes during extreme rainfall. When properly maintained, these engineered structures reliably delay peak runoff and shield downstream transit corridors from flash flooding.\n\nText 2\nIn a ten-year comparison of municipal flood projects in Osaka and Portland, civil engineer Hannah Lindholm found that restored riparian marshes absorbed slightly less volume per hectare during rare 100-year storms than concrete basins did, yet prevented far more street-level damage during frequent moderate storms while filtering heavy metals before water reentered aquifers.',
    stem: 'Based on the texts, how would Lindholm (Text 2) most likely respond to the emphasis on concrete stormwater basins described in Text 1?',
    choices: [
      {
        label: 'A',
        text: 'By arguing that concrete basins fail to delay runoff even during rare extreme rainfall events',
      },
      {
        label: 'B',
        text: 'By acknowledging their high capacity during rare extreme storms while noting that restored marshes outperform them in frequent storms and water filtration',
      },
      {
        label: 'C',
        text: 'By contending that municipal transit corridors require less flood protection than urban aquifers do',
      },
      {
        label: 'D',
        text: 'By suggesting that restored marshes are less expensive to maintain than concrete basins in every coastal city',
      },
    ],
    correctAnswer: 'B',
    rationale:
      'Choice B is the best answer. Text 2 explicitly notes that concrete basins held slightly more volume per hectare during rare 100-year storms (acknowledging Text 1’s claim about extreme rainfall capacity), yet restored marshes prevented more street-level damage in frequent moderate storms and filtered heavy metals. Choice A contradicts Text 2’s concession about 100-year storms. Choice C invents a prioritization never discussed. Choice D introduces maintenance costs, which neither text mentions.',
    source: 'built-in',
  },
  {
    id: 'q-rw-03',
    externalId: 'c59a22e8',
    assessment: 'SAT',
    section: 'Reading and Writing',
    domain: 'Information and Ideas',
    skill: 'Command of Evidence (Textual)',
    difficulty: 'Medium',
    format: 'mcq',
    passage:
      'Biologists studying high-altitude hummingbirds in the Peruvian Andes hypothesized that the birds survive freezing nights not merely by lowering their metabolic rate in torpor, but by selectively warming specific flight muscles minutes before dawn so they can forage immediately as temperatures rise.',
    stem: 'Which finding from thermal imaging studies of Andean hummingbirds, if true, would most directly support the biologists’ hypothesis?',
    choices: [
      {
        label: 'A',
        text: 'Hummingbirds roosting at higher elevations enter torpor earlier in the evening than closely related species living in lowland valleys.',
      },
      {
        label: 'B',
        text: 'Average nocturnal body temperatures of roosting hummingbirds remain nearly identical to ambient cave air temperatures until sunrise.',
      },
      {
        label: 'C',
        text: 'Approximately twenty minutes prior to first light, the pectoral region of torpid hummingbirds rises sharply in temperature while their extremities remain cool.',
      },
      {
        label: 'D',
        text: 'Nectar sugar concentrations in high-altitude flowers peak several hours after sunrise rather than at dawn.',
      },
    ],
    correctAnswer: 'C',
    rationale:
      'Choice C is the best answer because it directly shows localized warming of the flight muscles (pectoral region) minutes before dawn while the rest of the body remains cool, confirming the biologists’ specific hypothesis. Choice A discusses when torpor starts, not pre-dawn muscle warming. Choice B contradicts the hypothesis by showing no warming until sunrise. Choice D addresses flower nectar timing rather than bird physiology.',
    source: 'built-in',
  },
  {
    id: 'q-rw-04',
    externalId: 'd90c44a1',
    assessment: 'SAT',
    section: 'Reading and Writing',
    domain: 'Information and Ideas',
    skill: 'Inferences',
    difficulty: 'Hard',
    format: 'mcq',
    passage:
      'In medieval Islamic astronomy, brass astrolabes were engraved with interchangeable latitude plates called tympans, allowing a single instrument to compute star altitudes across multiple cities. When examining a thirteenth-century Syrian astrolabe housed in Cairo, historians discovered seven tympans calibrated for cities ranging from Cordoba to Samarkand, yet only the plate engraved for Damascus exhibited deep wear marks along its horizon ring. Historians therefore conclude that ______',
    stem: 'Which choice most logically completes the text?',
    choices: [
      {
        label: 'A',
        text: 'the craftsman who forged the astrolabe lacked accurate latitude measurements for cities outside Syria.',
      },
      {
        label: 'B',
        text: 'although the instrument was designed for wide geographic portability, its owner primarily operated it in or near Damascus.',
      },
      {
        label: 'C',
        text: 'thirteenth-century astronomers in Cordoba and Samarkand preferred wooden quadrants over brass astrolabes.',
      },
      {
        label: 'D',
        text: 'the Damascus plate was constructed from a softer alloy than the other six tympans.',
      },
    ],
    correctAnswer: 'B',
    rationale:
      'Choice B is the best answer. Having seven city plates shows the astrolabe was built for portability across a vast region, while heavy physical wear exclusively on the Damascus plate implies the user actually used it predominantly in or near Damascus. Choice A is unsupported—wear indicates usage, not engraving accuracy. Choice C makes an unsupported claim about astronomers in other cities. Choice D introduces an unmentioned difference in metal alloys.',
    source: 'built-in',
  },
  {
    id: 'q-rw-05',
    externalId: 'e12b77f3',
    assessment: 'SAT',
    section: 'Reading and Writing',
    domain: 'Expression of Ideas',
    skill: 'Transitions',
    difficulty: 'Medium',
    format: 'mcq',
    passage:
      'Conventional lithium-ion battery recycling relies on pyrometallurgy, a high-heat smelting process that recovers cobalt and nickel efficiently but burns off lithium into low-value slag. ______, direct hydrometallurgical leaching dissolves cathode powders in mild organic acids at near-ambient temperatures, preserving up to 96 percent of the lithium for reuse in new cells.',
    stem: 'Which choice completes the text with the most logical transition?',
    choices: [
      { label: 'A', text: 'Consequently' },
      { label: 'B', text: 'By contrast' },
      { label: 'C', text: 'Similarly' },
      { label: 'D', text: 'For instance' },
    ],
    correctAnswer: 'B',
    rationale:
      'Choice B is the best answer. "By contrast" signals a direct opposition between pyrometallurgy (high heat, loses lithium) and hydrometallurgical leaching (ambient temperatures, recovers 96% of lithium). Choice A ("Consequently") wrongly implies a cause-and-effect relationship. Choice C ("Similarly") indicates likeness instead of contrast. Choice D ("For instance") introduces an example of the preceding process rather than an alternative.',
    source: 'built-in',
  },
  {
    id: 'q-rw-06',
    externalId: 'f47d61b9',
    assessment: 'SAT',
    section: 'Reading and Writing',
    domain: 'Expression of Ideas',
    skill: 'Rhetorical Synthesis',
    difficulty: 'Easy',
    format: 'mcq',
    passage:
      'While researching acoustic architecture, a student has taken the following notes:\n• Symphony Hall in Boston opened in 1900 and is widely regarded as one of the finest concert halls in the world.\n• Physicist Wallace Clement Sabine served as the hall’s acoustic consultant.\n• Sabine derived a mathematical equation relating a room’s reverberation time to its volume and sound-absorbing surfaces.\n• Symphony Hall was the first major auditorium designed using Sabine’s quantitative reverberation formula.',
    stem: 'The student wants to emphasize the historical significance of Symphony Hall in the field of acoustics. Which choice most effectively uses relevant information from the notes to accomplish this goal?',
    choices: [
      {
        label: 'A',
        text: 'Opened in 1900, Boston’s Symphony Hall was the first major auditorium engineered using Wallace Clement Sabine’s mathematical reverberation formula.',
      },
      {
        label: 'B',
        text: 'Physicist Wallace Clement Sabine studied the relationship between room volume, sound-absorbing surfaces, and reverberation time.',
      },
      {
        label: 'C',
        text: 'Boston’s Symphony Hall opened in 1900 and remains popular with audiences around the world.',
      },
      {
        label: 'D',
        text: 'Reverberation time in a concert hall depends on both the total volume of the room and its surface materials.',
      },
    ],
    correctAnswer: 'A',
    rationale:
      'Choice A is the best answer because it directly highlights Symphony Hall’s historical milestone—being the first major auditorium designed with Sabine’s quantitative acoustic formula. Choices B and D omit Symphony Hall entirely, while Choice C mentions its opening year and reputation without explaining its historical significance in acoustics.',
    source: 'built-in',
  },
  {
    id: 'q-rw-07',
    externalId: 'g73a90c5',
    assessment: 'SAT',
    section: 'Reading and Writing',
    domain: 'Standard English Conventions',
    skill: 'Boundaries',
    difficulty: 'Medium',
    format: 'mcq',
    passage:
      'In 1962, marine biologist Rachel Carson published Silent Spring, a meticulously documented investigation of synthetic ______ although chemical manufacturers mounted an aggressive public-relations campaign to discredit her findings, the book catalyzed federal pesticide reforms within a decade.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English?',
    choices: [
      { label: 'A', text: 'pesticides,' },
      { label: 'B', text: 'pesticides' },
      { label: 'C', text: 'pesticides;' },
      { label: 'D', text: 'pesticides, and' },
    ],
    correctAnswer: 'C',
    rationale:
      'Choice C is the best answer. A semicolon properly joins the first independent clause ("In 1962, marine biologist Rachel Carson published Silent Spring, a meticulously documented investigation of synthetic pesticides") and the second complex sentence ("although chemical manufacturers..., the book catalyzed federal pesticide reforms within a decade"). Choice A creates a comma splice. Choice B creates a fused run-on sentence.',
    source: 'built-in',
  },
  {
    id: 'q-rw-08',
    externalId: 'h28e53d1',
    assessment: 'SAT',
    section: 'Reading and Writing',
    domain: 'Standard English Conventions',
    skill: 'Form, Structure, and Sense',
    difficulty: 'Hard',
    format: 'mcq',
    passage:
      'Compiled from more than four hundred shipboard logbooks kept by nineteenth-century whalers, the digitized meteorological archive curated by climate historians at Woods Hole ______ unprecedented daily wind-speed measurements across the Southern Ocean.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English?',
    choices: [
      { label: 'A', text: 'provide' },
      { label: 'B', text: 'have provided' },
      { label: 'C', text: 'are providing' },
      { label: 'D', text: 'provides' },
    ],
    correctAnswer: 'D',
    rationale:
      'Choice D is the best answer. The singular head noun of the subject phrase is "archive" ("the digitized meteorological archive"), not the plural nouns in the modifying phrases ("logbooks", "whalers", "historians"). Therefore, the singular present-tense verb "provides" agrees with the subject. Choices A, B, and C are all plural verbs.',
    source: 'built-in',
  },

  // --- MATH (8 questions, including 3 with visual diagrams and 2 Student-Produced Response grid-ins) ---
  {
    id: 'q-m-02',
    externalId: 'm219f3e7',
    assessment: 'SAT',
    section: 'Math',
    domain: 'Algebra',
    skill: 'Linear functions',
    difficulty: 'Medium',
    format: 'mcq',
    imageUrl: PERPENDICULAR_LINE_SVG,
    imageAlt: 'Coordinate plane showing line 2x + 5y = 15 and perpendicular line k passing through point (4, 11).',
    passage:
      'In the xy-plane shown, line k passes through the point (4, 11) and is perpendicular to the line defined by 2x + 5y = 15.',
    stem: 'What is the y-intercept of line k?',
    choices: [
      { label: 'A', text: '(0, 1)' },
      { label: 'B', text: '(0, 3)' },
      { label: 'C', text: '(0, 9)' },
      { label: 'D', text: '(0, 21)' },
    ],
    correctAnswer: 'A',
    rationale:
      'Choice A is the best answer. Rewriting 2x + 5y = 15 in slope-intercept form gives y = -(2/5)x + 3, so its slope is -2/5. A perpendicular line k has the negative reciprocal slope m = 5/2. Using point (4, 11): 11 = (5/2)(4) + b -> 11 = 10 + b -> b = 1. Thus the y-intercept is (0, 1).',
    source: 'built-in',
  },
  {
    id: 'q-m-07',
    externalId: 'm795f1d3',
    assessment: 'SAT',
    section: 'Math',
    domain: 'Geometry and Trigonometry',
    skill: 'Right triangles and trigonometry',
    difficulty: 'Hard',
    format: 'spr',
    imageUrl: RIGHT_TRIANGLE_SVG,
    imageAlt: 'Right triangle ABC with right angle at B, vertical leg AB = 9, and hypotenuse AC = 15.',
    passage:
      'In right triangle ABC shown, angle B is a right angle. The length of side AB is 9 and the length of hypotenuse AC is 15.',
    stem: 'What is the value of cos(C)? (Enter your answer as a fraction or decimal.)',
    choices: [],
    correctAnswer: '4/5, 0.8, .8',
    rationale:
      'By the Pythagorean theorem, BC = sqrt(15^2 - 9^2) = sqrt(225 - 81) = sqrt(144) = 12. For acute angle C, cos(C) = adjacent / hypotenuse = BC / AC = 12 / 15 = 4/5 (or 0.8).',
    source: 'built-in',
  },
  {
    id: 'q-m-08',
    externalId: 'm812a5f6',
    assessment: 'SAT',
    section: 'Math',
    domain: 'Geometry and Trigonometry',
    skill: 'Circles',
    difficulty: 'Hard',
    format: 'mcq',
    imageUrl: CIRCLE_XY_SVG,
    imageAlt: 'Circle in the xy-plane centered at (4, -3) with radius r labeled.',
    passage: 'x^2 - 8x + y^2 + 6y = 24',
    stem: 'The equation above defines the circle shown in the xy-plane. What is the length of the radius r of this circle?',
    choices: [
      { label: 'A', text: '5' },
      { label: 'B', text: '7' },
      { label: 'C', text: '14' },
      { label: 'D', text: '49' },
    ],
    correctAnswer: 'B',
    rationale:
      'Choice B is the best answer. Complete the square for both x and y: (x^2 - 8x + 16) + (y^2 + 6y + 9) = 24 + 16 + 9 -> (x - 4)^2 + (y + 3)^2 = 49. Since r^2 = 49, the radius r = 7.',
    source: 'built-in',
  },
  {
    id: 'q-m-01',
    externalId: 'm104a8c2',
    assessment: 'SAT',
    section: 'Math',
    domain: 'Algebra',
    skill: 'Systems of two linear equations',
    difficulty: 'Easy',
    format: 'mcq',
    passage: '3x + 2y = 26\nx - y = 2',
    stem: 'The solution to the given system of equations is (x, y). What is the value of x + y?',
    choices: [
      { label: 'A', text: '8' },
      { label: 'B', text: '10' },
      { label: 'C', text: '12' },
      { label: 'D', text: '14' },
    ],
    correctAnswer: 'B',
    rationale:
      'Choice B is the best answer. From the second equation, x = y + 2. Substituting into the first equation gives 3(y + 2) + 2y = 26, so 5y + 6 = 26, 5y = 20, and y = 4. Then x = 4 + 2 = 6. Therefore, x + y = 6 + 4 = 10.',
    source: 'built-in',
  },
  {
    id: 'q-m-03',
    externalId: 'm342c7b1',
    assessment: 'SAT',
    section: 'Math',
    domain: 'Advanced Math',
    skill: 'Nonlinear equations in one variable',
    difficulty: 'Hard',
    format: 'mcq',
    passage: 'x^2 - kx + 36 = 0',
    stem: 'In the given equation, k is a positive constant. If the equation has exactly one distinct real solution, what is the value of k?',
    choices: [
      { label: 'A', text: '6' },
      { label: 'B', text: '12' },
      { label: 'C', text: '18' },
      { label: 'D', text: '36' },
    ],
    correctAnswer: 'B',
    rationale:
      'Choice B is the best answer. A quadratic equation ax^2 + bx + c = 0 has exactly one distinct real solution when its discriminant b^2 - 4ac equals 0. Here (-k)^2 - 4(1)(36) = 0 -> k^2 = 144. Since k is positive, k = 12.',
    source: 'built-in',
  },
  {
    id: 'q-m-04',
    externalId: 'm478d2a9',
    assessment: 'SAT',
    section: 'Math',
    domain: 'Advanced Math',
    skill: 'Equivalent expressions',
    difficulty: 'Medium',
    format: 'spr',
    passage: 'If (3^(2x + 1)) / (9^(x - 2)) = 3^n for all real values of x, where n is a constant:',
    stem: 'What is the value of n?',
    choices: [],
    correctAnswer: '5',
    rationale:
      'Rewrite 9^(x - 2) with base 3: 9^(x - 2) = (3^2)^(x - 2) = 3^(2x - 4). Dividing powers with the same base subtracts exponents: 3^((2x + 1) - (2x - 4)) = 3^(2x + 1 - 2x + 4) = 3^5. Therefore, n = 5.',
    source: 'built-in',
  },
  {
    id: 'q-m-05',
    externalId: 'm561b9e4',
    assessment: 'SAT',
    section: 'Math',
    domain: 'Problem-Solving and Data Analysis',
    skill: 'Percentages and Ratios',
    difficulty: 'Medium',
    format: 'mcq',
    passage:
      'A solar farm generated 18% more electricity in July than in June, and 25% less electricity in August than in July.',
    stem: 'The amount of electricity generated in August was what percent of the amount generated in June?',
    choices: [
      { label: 'A', text: '88.5%' },
      { label: 'B', text: '93.0%' },
      { label: 'C', text: '95.5%' },
      { label: 'D', text: '107.0%' },
    ],
    correctAnswer: 'A',
    rationale:
      'Choice A is the best answer. Let June output be J. July output is 1.18J. August output is 25% less than July, which is 0.75 * (1.18J) = 0.885J. Converting 0.885 to a percentage gives 88.5%.',
    source: 'built-in',
  },
  {
    id: 'q-m-06',
    externalId: 'm683e4c8',
    assessment: 'SAT',
    section: 'Math',
    domain: 'Problem-Solving and Data Analysis',
    skill: 'One-variable data & distributions',
    difficulty: 'Easy',
    format: 'mcq',
    passage: 'Data Set A: 12, 15, 18, 21, 24\nData Set B: 12, 15, 18, 21, 54',
    stem: 'Which of the following statements accurately compares the mean and median of Data Set A to those of Data Set B?',
    choices: [
      {
        label: 'A',
        text: 'Both the mean and median of Data Set B are greater than those of Data Set A.',
      },
      {
        label: 'B',
        text: 'The mean of Data Set B is greater than the mean of Data Set A, while their medians are equal.',
      },
      {
        label: 'C',
        text: 'The median of Data Set B is greater than the median of Data Set A, while their means are equal.',
      },
      {
        label: 'D',
        text: 'Both the mean and median are equal across the two data sets.',
      },
    ],
    correctAnswer: 'B',
    rationale:
      'Choice B is the best answer. Both sets have 5 ordered values with 18 as the middle value, so both have a median of 18. Because the largest value increases from 24 to 54 in Data Set B, the sum increases by 30 and the mean rises from 18 to 24.',
    source: 'built-in',
  },
];
