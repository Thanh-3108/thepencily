import { MathDomain, RWDomain, SATDifficulty, SATQuestion } from '../types/sat';

/**
 * Deterministic seeded PRNG (Mulberry32) so generated reserve SAT questions
 * are reproducible, varied, and never duplicate within an exam session.
 */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, arr: readonly T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function shuffleWithCorrect(
  rng: () => number,
  correctText: string,
  distractors: string[]
): { choices: SATQuestion['choices']; correctAnswer: 'A' | 'B' | 'C' | 'D' } {
  const uniqueDistractors: string[] = [];
  for (const d of distractors) {
    if (d !== correctText && !uniqueDistractors.includes(d)) {
      uniqueDistractors.push(d);
    }
  }
  while (uniqueDistractors.length < 3) {
    uniqueDistractors.push(String(Number(correctText) + uniqueDistractors.length + 2));
  }
  const items = [
    { text: correctText, isCorrect: true },
    { text: uniqueDistractors[0], isCorrect: false },
    { text: uniqueDistractors[1], isCorrect: false },
    { text: uniqueDistractors[2], isCorrect: false },
  ];
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  const labels: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
  let correctAnswer: 'A' | 'B' | 'C' | 'D' = 'A';
  const choices = items.map((item, idx) => {
    if (item.isCorrect) correctAnswer = labels[idx];
    return { label: labels[idx], text: item.text };
  });
  return { choices, correctAnswer };
}

function makeHexId(rng: () => number): string {
  const hex = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < 8; i++) {
    out += hex[Math.floor(rng() * 16)];
  }
  return out;
}

// ============================================================================
// MATH PROCEDURAL SAT GENERATORS (Algebra, Advanced Math, PSDA, Geometry/Trig)
// ============================================================================

function generateMathItem(
  rng: () => number,
  domain: MathDomain,
  difficulty: SATDifficulty,
  index: number
): SATQuestion {
  const extId = makeHexId(rng);
  const id = `sat-reserve-math-${index}-${extId}`;
  const isSpr = rng() < 0.25; // Official Digital SAT Math is ~25% SPR, 75% MCQ

  if (domain === 'Algebra') {
    if (difficulty === 'Easy') {
      const m = randInt(rng, 2, 7);
      const x = randInt(rng, 2, 11);
      const b = randInt(rng, 3, 18);
      const rhs = m * x + b;
      const stem = `If ${m}x + ${b} = ${rhs}, what is the value of ${m}x + ${b + 5}?`;
      const ans = rhs + 5;
      const rationale = `Since ${m}x + ${b} = ${rhs}, adding 5 to both sides yields ${m}x + ${b + 5} = ${rhs} + 5 = ${ans}. Alternatively, solving gives x = ${x}, so ${m}(${x}) + ${b + 5} = ${ans}.`;
      if (isSpr) {
        return {
          id,
          externalId: extId,
          assessment: 'SAT',
          section: 'Math',
          domain,
          skill: 'Linear equations in one variable',
          difficulty,
          format: 'spr',
          stem,
          choices: [],
          correctAnswer: String(ans),
          rationale,
          source: 'built-in',
        };
      }
      const { choices, correctAnswer } = shuffleWithCorrect(rng, String(ans), [
        String(x),
        String(x + 5),
        String(rhs - 5),
      ]);
      return {
        id,
        externalId: extId,
        assessment: 'SAT',
        section: 'Math',
        domain,
        skill: 'Linear equations in one variable',
        difficulty,
        format: 'mcq',
        stem,
        choices,
        correctAnswer,
        rationale,
        source: 'built-in',
      };
    }

    if (difficulty === 'Medium') {
      const x = randInt(rng, 2, 9);
      const y = randInt(rng, 2, 9);
      const a = randInt(rng, 2, 5);
      const b = randInt(rng, 2, 5);
      const c1 = a * x + y;
      const c2 = x + b * y;
      const sumAns = x + y;
      const stem = `The system of equations below has solution (x, y):\n\n${a}x + y = ${c1}\nx + ${b}y = ${c2}\n\nWhat is the value of x + y?`;
      const rationale = `From the first equation, y = ${c1} − ${a}x. Substituting into the second gives x + ${b}(${c1} − ${a}x) = ${c2}, which solves to x = ${x} and y = ${y}. Therefore, x + y = ${x} + ${y} = ${sumAns}.`;
      if (isSpr) {
        return {
          id,
          externalId: extId,
          assessment: 'SAT',
          section: 'Math',
          domain,
          skill: 'Systems of two linear equations in two variables',
          difficulty,
          format: 'spr',
          stem,
          choices: [],
          correctAnswer: String(sumAns),
          rationale,
          source: 'built-in',
        };
      }
      const { choices, correctAnswer } = shuffleWithCorrect(rng, String(sumAns), [
        String(x),
        String(Math.abs(x - y) + 1),
        String(sumAns + 3),
      ]);
      return {
        id,
        externalId: extId,
        assessment: 'SAT',
        section: 'Math',
        domain,
        skill: 'Systems of two linear equations in two variables',
        difficulty,
        format: 'mcq',
        stem,
        choices,
        correctAnswer,
        rationale,
        source: 'built-in',
      };
    }

    // Hard Algebra: No-solution / infinitely many solutions parameter k
    const p = randInt(rng, 2, 6);
    const q = randInt(rng, 3, 9);
    const scale = randInt(rng, 2, 5);
    const kAns = p * scale;
    const rhs1 = randInt(rng, 5, 17);
    const rhs2 = rhs1 * scale + randInt(rng, 2, 7);
    const stem = `In the given system of equations, k is a constant:\n\n${p}x − ${q}y = ${rhs1}\nkx − ${q * scale}y = ${rhs2}\n\nIf the system has no solution, what is the value of k?`;
    const rationale = `A system of two linear equations has no solution when the lines are parallel with different y-intercepts, meaning the ratios of the x- and y-coefficients are equal: k / ${p} = (${q * scale}) / ${q} = ${scale}. Thus k = ${p} × ${scale} = ${kAns}, while ${rhs2} ≠ ${rhs1 * scale}.`;
    if (isSpr) {
      return {
        id,
        externalId: extId,
        assessment: 'SAT',
        section: 'Math',
        domain,
        skill: 'Systems of two linear equations in two variables',
        difficulty,
        format: 'spr',
        stem,
        choices: [],
        correctAnswer: String(kAns),
        rationale,
        source: 'built-in',
      };
    }
    const { choices, correctAnswer } = shuffleWithCorrect(rng, String(kAns), [
      String(scale),
      String(q * scale),
      String(kAns + p),
    ]);
    return {
      id,
      externalId: extId,
      assessment: 'SAT',
      section: 'Math',
      domain,
      skill: 'Systems of two linear equations in two variables',
      difficulty,
      format: 'mcq',
      stem,
      choices,
      correctAnswer,
      rationale,
      source: 'built-in',
    };
  }

  if (domain === 'Advanced Math') {
    if (difficulty === 'Easy') {
      const r1 = randInt(rng, 2, 8);
      const r2 = randInt(rng, 3, 9);
      const sumRoots = r1 + r2;
      const prodRoots = r1 * r2;
      const stem = `What is the sum of the solutions to the equation (x − ${r1})(x − ${r2}) = 0?`;
      const rationale = `By the zero-product property, x − ${r1} = 0 or x − ${r2} = 0, giving solutions x = ${r1} and x = ${r2}. Their sum is ${r1} + ${r2} = ${sumRoots}.`;
      const { choices, correctAnswer } = shuffleWithCorrect(rng, String(sumRoots), [
        String(prodRoots),
        String(-sumRoots),
        String(Math.abs(r1 - r2) || 1),
      ]);
      return {
        id,
        externalId: extId,
        assessment: 'SAT',
        section: 'Math',
        domain,
        skill: 'Nonlinear equations in one variable',
        difficulty,
        format: isSpr ? 'spr' : 'mcq',
        stem,
        choices: isSpr ? [] : choices,
        correctAnswer: isSpr ? String(sumRoots) : correctAnswer,
        rationale,
        source: 'built-in',
      };
    }

    if (difficulty === 'Medium') {
      const h = randInt(rng, 2, 7);
      const k = randInt(rng, 4, 15);
      const a = randInt(rng, 2, 4);
      const xEval = h + 2;
      const yEval = a * (xEval - h) * (xEval - h) + k;
      const stem = `The quadratic function f is defined by f(x) = ${a}(x − ${h})² + ${k}. What is the value of f(${xEval})?`;
      const rationale = `Substituting x = ${xEval} into f(x) gives f(${xEval}) = ${a}(${xEval} − ${h})² + ${k} = ${a}(4) + ${k} = ${yEval}.`;
      const { choices, correctAnswer } = shuffleWithCorrect(rng, String(yEval), [
        String(a * 2 + k),
        String(k),
        String(yEval + a * 2),
      ]);
      return {
        id,
        externalId: extId,
        assessment: 'SAT',
        section: 'Math',
        domain,
        skill: 'Nonlinear functions',
        difficulty,
        format: isSpr ? 'spr' : 'mcq',
        stem,
        choices: isSpr ? [] : choices,
        correctAnswer: isSpr ? String(yEval) : correctAnswer,
        rationale,
        source: 'built-in',
      };
    }

    // Hard Advanced Math: Discriminant = 0 / Vieta's formula
    const a = randInt(rng, 1, 3);
    const halfB = randInt(rng, 3, 7) * a;
    const b = 2 * halfB;
    const cAns = (halfB * halfB) / a;
    const stem = `In the quadratic equation ${a === 1 ? '' : a}x² − ${b}x + c = 0, c is a constant. If the equation has exactly one real solution, what is the value of c?`;
    const rationale = `A quadratic equation ax² + bx + c = 0 has exactly one real solution when its discriminant b² − 4ac = 0. Substituting a = ${a} and b = −${b} gives (${b})² − 4(${a})c = 0, so c = ${b * b} / ${4 * a} = ${cAns}.`;
    const { choices, correctAnswer } = shuffleWithCorrect(rng, String(cAns), [
      String(halfB),
      String(b),
      String(cAns + a * 4),
    ]);
    return {
      id,
      externalId: extId,
      assessment: 'SAT',
      section: 'Math',
      domain,
      skill: 'Nonlinear equations in one variable',
      difficulty,
      format: isSpr ? 'spr' : 'mcq',
      stem,
      choices: isSpr ? [] : choices,
      correctAnswer: isSpr ? String(cAns) : correctAnswer,
      rationale,
      source: 'built-in',
    };
  }

  if (domain === 'Problem-Solving and Data Analysis') {
    if (difficulty === 'Easy') {
      const pct = pick(rng, [15, 20, 25, 30, 40]);
      const base = pick(rng, [80, 120, 160, 200, 240, 300]);
      const ans = Math.round((pct / 100) * base);
      const stem = `A survey of ${base} residents found that ${pct}% commute by train. How many of the surveyed residents commute by train?`;
      const rationale = `Computing ${pct}% of ${base} gives (${pct} / 100) × ${base} = ${ans}.`;
      const { choices, correctAnswer } = shuffleWithCorrect(rng, String(ans), [
        String(base - ans),
        String(ans + 10),
        String(Math.max(4, Math.round(ans / 2))),
      ]);
      return {
        id,
        externalId: extId,
        assessment: 'SAT',
        section: 'Math',
        domain,
        skill: 'Percentages',
        difficulty,
        format: isSpr ? 'spr' : 'mcq',
        stem,
        choices: isSpr ? [] : choices,
        correctAnswer: isSpr ? String(ans) : correctAnswer,
        rationale,
        source: 'built-in',
      };
    }

    if (difficulty === 'Medium') {
      const n1 = randInt(rng, 12, 22);
      const n2 = n1 + 4;
      const n3 = n2 + 4;
      const n4 = n3 + 4;
      const targetMean = n2 + 6;
      const xAns = targetMean * 5 - (n1 + n2 + n3 + n4);
      const stem = `A data set consists of five values: ${n1}, ${n2}, ${n3}, ${n4}, and x. If the arithmetic mean of the five values is ${targetMean}, what is the value of x?`;
      const rationale = `The sum of the five values must equal 5 × ${targetMean} = ${targetMean * 5}. Subtracting the four known values (${n1} + ${n2} + ${n3} + ${n4} = ${n1 + n2 + n3 + n4}) gives x = ${xAns}.`;
      const { choices, correctAnswer } = shuffleWithCorrect(rng, String(xAns), [
        String(targetMean),
        String(xAns - 4),
        String(xAns + 5),
      ]);
      return {
        id,
        externalId: extId,
        assessment: 'SAT',
        section: 'Math',
        domain,
        skill: 'One-variable data: distributions and measures of center and spread',
        difficulty,
        format: isSpr ? 'spr' : 'mcq',
        stem,
        choices: isSpr ? [] : choices,
        correctAnswer: isSpr ? String(xAns) : correctAnswer,
        rationale,
        source: 'built-in',
      };
    }

    // Hard PSDA: Compound percentage change
    const inc = pick(rng, [20, 25, 40, 50]);
    const dec = pick(rng, [10, 20, 30]);
    const netPct = Math.round(((1 + inc / 100) * (1 - dec / 100) - 1) * 100);
    const stem = `The value of an equipment index increased by ${inc}% in Year 1 and then decreased by ${dec}% in Year 2. The resulting value at the end of Year 2 is what percent greater than the original value?`;
    const rationale = `Let the original value be 100. After a ${inc}% increase, it becomes ${100 + inc}. After a ${dec}% decrease, it becomes ${100 + inc} × ${(1 - dec / 100).toFixed(2)} = ${100 + netPct}, which is ${netPct}% greater than 100.`;
    const { choices, correctAnswer } = shuffleWithCorrect(rng, `${netPct}%`, [
      `${inc - dec}%`,
      `${netPct + 6}%`,
      `${Math.max(1, netPct - 4)}%`,
    ]);
    return {
      id,
      externalId: extId,
      assessment: 'SAT',
      section: 'Math',
      domain,
      skill: 'Percentages',
      difficulty,
      format: isSpr ? 'spr' : 'mcq',
      stem,
      choices: isSpr ? [] : choices,
      correctAnswer: isSpr ? String(netPct) : correctAnswer,
      rationale,
      source: 'built-in',
    };
  }

  // Geometry and Trigonometry
  if (difficulty === 'Easy') {
    const a1 = randInt(rng, 32, 68);
    const a2 = randInt(rng, 40, 74);
    const a3 = 180 - a1 - a2;
    const stem = `In triangle ABC, the measure of angle A is ${a1}° and the measure of angle B is ${a2}°. What is the measure, in degrees, of angle C?`;
    const rationale = `The interior angles of a triangle sum to 180°. Therefore, angle C = 180° − ${a1}° − ${a2}° = ${a3}°.`;
    const { choices, correctAnswer } = shuffleWithCorrect(rng, `${a3}°`, [
      `${180 - a1}°`,
      `${a1 + a2}°`,
      `${Math.max(10, a3 - 12)}°`,
    ]);
    return {
      id,
      externalId: extId,
      assessment: 'SAT',
      section: 'Math',
      domain,
      skill: 'Lines, angles, and triangles',
      difficulty,
      format: isSpr ? 'spr' : 'mcq',
      stem,
      choices: isSpr ? [] : choices,
      correctAnswer: isSpr ? String(a3) : correctAnswer,
      rationale,
      source: 'built-in',
    };
  }

  if (difficulty === 'Medium') {
    const k = randInt(rng, 2, 6);
    const leg1 = 3 * k;
    const leg2 = 4 * k;
    const hyp = 5 * k;
    const perim = leg1 + leg2 + hyp;
    const stem = `A right triangle has legs of lengths ${leg1} centimeters and ${leg2} centimeters. What is the perimeter, in centimeters, of the triangle?`;
    const rationale = `By the Pythagorean theorem, the hypotenuse is √(${leg1}² + ${leg2}²) = √(${leg1 * leg1 + leg2 * leg2}) = ${hyp}. The perimeter is ${leg1} + ${leg2} + ${hyp} = ${perim} centimeters.`;
    const { choices, correctAnswer } = shuffleWithCorrect(rng, String(perim), [
      String(hyp),
      String(leg1 + leg2),
      String((leg1 * leg2) / 2),
    ]);
    return {
      id,
      externalId: extId,
      assessment: 'SAT',
      section: 'Math',
      domain,
      skill: 'Right triangles and trigonometry',
      difficulty,
      format: isSpr ? 'spr' : 'mcq',
      stem,
      choices: isSpr ? [] : choices,
      correctAnswer: isSpr ? String(perim) : correctAnswer,
      rationale,
      source: 'built-in',
    };
  }

  // Hard Geometry & Trig: Circle equation in xy-plane (completing the square)
  const h = randInt(rng, 2, 7);
  const k = randInt(rng, 2, 7);
  const r = randInt(rng, 4, 9);
  const rhs = r * r - h * h - k * k;
  const stem = `In the xy-plane, the graph of x² − ${2 * h}x + y² + ${2 * k}y = ${rhs} is a circle. What is the radius of the circle?`;
  const rationale = `Completing the square on both variables yields (x − ${h})² + (y + ${k})² = ${rhs} + ${h * h} + ${k * k} = ${r * r}. Thus r² = ${r * r}, so the radius is r = ${r}.`;
  const { choices, correctAnswer } = shuffleWithCorrect(rng, String(r), [
    String(r * r),
    String(h + k),
    String(r + 2),
  ]);
  return {
    id,
    externalId: extId,
    assessment: 'SAT',
    section: 'Math',
    domain,
    skill: 'Circles',
    difficulty,
    format: isSpr ? 'spr' : 'mcq',
    stem,
    choices: isSpr ? [] : choices,
    correctAnswer: isSpr ? String(r) : correctAnswer,
    rationale,
    source: 'built-in',
  };
}

// ============================================================================
// READING & WRITING CALIBRATED TEMPLATES (All 4 SAT RW Domains, Easy/Med/Hard)
// ============================================================================

interface RWTemplate {
  domain: RWDomain;
  skill: string;
  difficulty: SATDifficulty;
  passage: string;
  stem: string;
  correct: string;
  distractors: [string, string, string];
  rationale: string;
}

const RW_TEMPLATES: RWTemplate[] = [
  // Craft and Structure
  {
    domain: 'Craft and Structure',
    skill: 'Words in Context',
    difficulty: 'Easy',
    passage:
      'Although the coastal observatory was originally built to last only five years, its weather-resistant cedar frame proved remarkably ______, remaining structurally sound for more than four decades.',
    stem: 'Which choice completes the text with the most logical and precise word or phrase?',
    correct: 'durable',
    distractors: ['fragile', 'ornamental', 'temporary'],
    rationale:
      'The contrast with "originally built to last only five years" and the clause "remaining structurally sound for more than four decades" directly require "durable."',
  },
  {
    domain: 'Craft and Structure',
    skill: 'Words in Context',
    difficulty: 'Medium',
    passage:
      'Marine ecologist Elena Morales notes that while deep-sea hydrothermal vents appear inhospitable, the mineral-rich plumes actually ______ thriving colonies of chemosynthetic bacteria that anchor entire food webs.',
    stem: 'Which choice completes the text with the most logical and precise word or phrase?',
    correct: 'sustain',
    distractors: ['impede', 'conceal', 'replicate'],
    rationale:
      'The contrast ("while ... appear inhospitable") indicates that the plumes support or "sustain" thriving bacterial colonies.',
  },
  {
    domain: 'Craft and Structure',
    skill: 'Words in Context',
    difficulty: 'Hard',
    passage:
      'Historians once treated nineteenth-century botanical atlases as purely objective records, yet recent archival scholarship shows that editors routinely curated specimens to project imperial prestige—a selective framing that ______ the supposedly neutral tone of their captions.',
    stem: 'Which choice completes the text with the most logical and precise word or phrase?',
    correct: 'belies',
    distractors: ['corroborates', 'ameliorates', 'circumscribes'],
    rationale:
      '"Belies" means gives a false impression of or contradicts. Selective imperial framing contradicts the seemingly neutral captions.',
  },
  {
    domain: 'Craft and Structure',
    skill: 'Text Structure and Purpose',
    difficulty: 'Medium',
    passage:
      'In 1924, astronomer Cecilia Payne analyzed stellar spectra and concluded that stars consist predominantly of hydrogen and helium rather than the heavier elements abundant on Earth. Senior astronomers initially dismissed her thesis as improbable, advising her to label the finding "almost certainly not real." Within four years, however, independent spectroscopic measurements confirmed her conclusion, transforming modern astrophysics.',
    stem: 'Which choice best describes the overall structure of the text?',
    correct: 'It presents a groundbreaking scientific claim, notes its initial rejection, and reports its subsequent validation.',
    distractors: [
      'It contrasts two competing astronomical instruments and explains why one became obsolete.',
      'It summarizes a longstanding consensus and introduces new data that refutes it.',
      'It outlines an experimental error and describes how researchers corrected the methodology.',
    ],
    rationale:
      'The passage moves chronologically from Payne’s claim, to initial skepticism from senior astronomers, to confirmation four years later.',
  },
  {
    domain: 'Craft and Structure',
    skill: 'Cross-Text Connections',
    difficulty: 'Hard',
    passage:
      'Text 1: Urban planners often argue that widening arterial highways relieves peak-hour congestion by expanding lane capacity for commuters.\n\nText 2: Longitudinal traffic audits across thirty metropolitan corridors show that adding lanes lowers travel times for less than two years before latent demand attracts additional drivers, returning congestion to—or exceeding—its prior level.',
    stem: 'Based on the texts, how would the authors of Text 2 most likely respond to the argument presented in Text 1?',
    correct: 'By contending that capacity expansion offers only brief relief because it induces additional driving demand',
    distractors: [
      'By agreeing that wider highways permanently eliminate congestion in dense urban centers',
      'By suggesting that traffic audits are unreliable unless conducted over a single commuting season',
      'By arguing that commuters prefer public transit regardless of roadway lane capacity',
    ],
    rationale:
      'Text 2 directly qualifies Text 1’s claim by showing that induced ("latent") demand erases travel-time gains within two years.',
  },
  // Information and Ideas
  {
    domain: 'Information and Ideas',
    skill: 'Central Ideas and Details',
    difficulty: 'Easy',
    passage:
      'Arctic foxes change coat color seasonally: their thick white winter fur provides camouflage across snowfields, while a shorter brown-gray summer coat blends into tundra rocks and moss. This seasonal molt helps the foxes evade larger predators and approach prey undetected throughout the year.',
    stem: 'Which choice best states the main idea of the text?',
    correct: 'Seasonal changes in coat color help Arctic foxes remain camouflaged in different environments year-round.',
    distractors: [
      'Arctic foxes migrate south each summer because their winter fur becomes too heavy.',
      'Predators in the tundra rely primarily on scent rather than sight to locate Arctic foxes.',
      'Tundra moss grows fastest during the brief summer months when snowfields melt.',
    ],
    rationale:
      'Both sentences focus on how the Arctic fox’s seasonal molt maintains camouflage across winter snow and summer tundra.',
  },
  {
    domain: 'Information and Ideas',
    skill: 'Command of Evidence',
    difficulty: 'Medium',
    passage:
      'Acoustic biologists hypothesized that songbirds living near busy airports shift the pitch of their dawn calls upward so that low-frequency jet engine noise will not mask their territorial signals.',
    stem: 'Which finding, if true, would most directly support the biologists’ hypothesis?',
    correct: 'Songbirds recorded within two kilometers of active runways consistently sing at higher minimum frequencies than members of the same species in quiet forests.',
    distractors: [
      'Airports with stricter nighttime curfews report fewer runway maintenance delays during spring migration.',
      'Forest-dwelling songbirds sing for fewer total minutes per morning than grassland songbirds.',
      'Jet engines generate their loudest acoustic energy during takeoff rather than during landing approaches.',
    ],
    rationale:
      'Observing higher minimum call frequencies specifically near noisy runways compared with quiet forests directly corroborates the pitch-shift hypothesis.',
  },
  {
    domain: 'Information and Ideas',
    skill: 'Inferences',
    difficulty: 'Hard',
    passage:
      'Excavations at a Bronze Age harbor revealed storage amphorae stamped with merchants’ seals from three distant Mediterranean islands, yet chemical residue analysis showed that the clay used to fire every vessel originated from a single local riverbed. Archaeologists therefore conclude that ______',
    stem: 'Which choice most logically completes the text?',
    correct: 'foreign merchants likely commissioned locally made containers at the harbor rather than shipping empty amphorae from abroad.',
    distractors: [
      'the harbor had no maritime trade contact with neighboring Mediterranean islands.',
      'local potters refused to adopt standardized seal designs used by visiting merchants.',
      'chemical residue tests cannot distinguish between clays fired in different kilns.',
    ],
    rationale:
      'Foreign seals on locally sourced clay imply vessels were manufactured locally on behalf of visiting merchants rather than imported.',
  },
  // Standard English Conventions
  {
    domain: 'Standard English Conventions',
    skill: 'Boundaries',
    difficulty: 'Easy',
    passage:
      'Botanist George Washington Carver developed hundreds of practical uses for peanuts and sweet ______ his agricultural bulletins also taught Southern farmers how to restore depleted soil through crop rotation.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English?',
    correct: 'potatoes; moreover,',
    distractors: ['potatoes, moreover,', 'potatoes moreover', 'potatoes: moreover'],
    rationale:
      'Two independent clauses joined by a conjunctive adverb ("moreover") require a semicolon before the adverb and a comma after it.',
  },
  {
    domain: 'Standard English Conventions',
    skill: 'Form, Structure, and Sense',
    difficulty: 'Medium',
    passage:
      'A collection of rare glass-plate negatives documenting early twentieth-century glacier retreats ______ recently been digitized by the alpine archive.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English?',
    correct: 'has',
    distractors: ['have', 'were', 'are'],
    rationale:
      'The singular subject is "A collection" (not "negatives"), which requires the singular auxiliary verb "has."',
  },
  {
    domain: 'Standard English Conventions',
    skill: 'Boundaries',
    difficulty: 'Hard',
    passage:
      'In her study of medieval illuminated manuscripts, conservator Nadia Okafor identified two pigments previously thought absent from fourteenth-century English ______ lapis lazuli imported via Venice and synthetic vermilion refined in local monasteries.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English?',
    correct: 'workshops:',
    distractors: ['workshops;', 'workshops,', 'workshops'],
    rationale:
      'A colon cleanly introduces the two-item appositive list ("lapis lazuli ... and synthetic vermilion") that defines "two pigments."',
  },
  {
    domain: 'Standard English Conventions',
    skill: 'Form, Structure, and Sense',
    difficulty: 'Hard',
    passage:
      'Having calibrated the interferometer over three consecutive nights of clear ______ were finally able to isolate the faint gravitational signal from background seismic vibration.',
    stem: 'Which choice completes the text so that it conforms to the conventions of Standard English?',
    correct: 'skies, the physicists',
    distractors: [
      'skies, the observatory’s sensors',
      'skies; the physicists',
      'skies, isolating the signal',
    ],
    rationale:
      'The introductory participial modifier "Having calibrated the interferometer..." must immediately precede the agent who performed the calibration ("the physicists").',
  },
  // Expression of Ideas
  {
    domain: 'Expression of Ideas',
    skill: 'Transitions',
    difficulty: 'Easy',
    passage:
      'Solar panel efficiency has risen steadily over the past decade while manufacturing costs have dropped by more than half. ______, utility-scale solar farms are now among the least expensive sources of new electricity worldwide.',
    stem: 'Which choice completes the text with the most logical transition?',
    correct: 'Consequently',
    distractors: ['Nevertheless', 'Conversely', 'Meanwhile'],
    rationale:
      'Higher efficiency combined with sharply lower costs directly causes solar power to become inexpensive, requiring the cause-and-effect transition "Consequently."',
  },
  {
    domain: 'Expression of Ideas',
    skill: 'Transitions',
    difficulty: 'Medium',
    passage:
      'Early prototypes of biodegradable food packaging broke down rapidly in industrial composters, yet they tore easily during refrigerated shipping. ______, materials scientists blended cellulose fibers with plant waxes to achieve both durability and compostability.',
    stem: 'Which choice completes the text with the most logical transition?',
    correct: 'In response',
    distractors: ['In contrast', 'For instance', 'Regardless'],
    rationale:
      'Blending cellulose fibers with plant waxes was the scientists’ solution to the tearing problem described in the first sentence.',
  },
  {
    domain: 'Expression of Ideas',
    skill: 'Rhetorical Synthesis',
    difficulty: 'Hard',
    passage:
      'While researching urban heat islands, a student has taken the following notes:\n• Asphalt roofs absorb up to 90% of incoming solar radiation.\n• High-albedo "cool roofs" reflect more than 65% of sunlight.\n• A 2023 study in Phoenix tracked 40 commercial warehouses before and after cool-roof retrofits.\n• Peak afternoon indoor temperatures fell by an average of 4.2°C, cutting cooling electricity demand by 18%.',
    stem: 'The student wants to emphasize the measurable energy impact of cool-roof retrofits using data from the Phoenix study. Which choice most effectively uses relevant information from the notes to accomplish this goal?',
    correct: 'In a 2023 Phoenix study of 40 commercial warehouses, cool-roof retrofits lowered peak afternoon indoor temperatures by 4.2°C and reduced cooling electricity demand by 18%.',
    distractors: [
      'Asphalt roofs absorb up to 90% of solar radiation, whereas high-albedo cool roofs reflect more than 65% of sunlight.',
      'Researchers in Phoenix studied 40 commercial warehouses in 2023 to investigate how urban heat islands form.',
      'Cool roofs reflect sunlight more effectively than asphalt roofs do, making them popular across hot desert cities.',
    ],
    rationale:
      'Only the correct choice incorporates both the Phoenix study and its specific quantitative energy reduction (18% cooling demand drop and 4.2°C reduction).',
  },
];

const CONTEXT_VARIANTS = [
  { prefix: '', suffix: '' },
  { prefix: 'In a recent review, ', suffix: '' },
  { prefix: 'According to field data, ', suffix: '' },
  { prefix: 'Researchers report that ', suffix: '' },
];

function generateRWItem(
  rng: () => number,
  domain: RWDomain,
  difficulty: SATDifficulty,
  index: number
): SATQuestion {
  const exactPool = RW_TEMPLATES.filter((t) => t.domain === domain && t.difficulty === difficulty);
  const domainPool = RW_TEMPLATES.filter((t) => t.domain === domain);
  const pool = exactPool.length > 0 ? exactPool : domainPool.length > 0 ? domainPool : RW_TEMPLATES;
  const tpl = pool[index % pool.length];
  const extId = makeHexId(rng);
  const { choices, correctAnswer } = shuffleWithCorrect(rng, tpl.correct, [...tpl.distractors]);

  // Add subtle non-disruptive framing variation only if cycling beyond base templates
  const cycle = Math.floor(index / Math.max(1, pool.length));
  const variant = CONTEXT_VARIANTS[cycle % CONTEXT_VARIANTS.length];
  const passage =
    cycle === 0 || tpl.passage.includes('Text 1:') || tpl.passage.includes('•')
      ? tpl.passage
      : `${variant.prefix}${tpl.passage.charAt(0).toLowerCase()}${tpl.passage.slice(1)}`;

  return {
    id: `sat-reserve-rw-${index}-${extId}`,
    externalId: extId,
    assessment: 'SAT',
    section: 'Reading and Writing',
    domain: tpl.domain,
    skill: tpl.skill,
    difficulty,
    format: 'mcq',
    passage,
    stem: tpl.stem,
    choices,
    correctAnswer,
    rationale: tpl.rationale,
    source: 'built-in',
  };
}

/**
 * Generates a fresh, calibrated Digital SAT reserve question matching the exact
 * requested section, domain, and difficulty when the user's Question Bank has
 * fewer unique unused items than required by the selected Practice Test scale.
 */
export function generateCalibratedReserveQuestion(
  section: 'Reading and Writing' | 'Math',
  domain: RWDomain | MathDomain,
  difficulty: SATDifficulty,
  seed: number,
  index: number
): SATQuestion {
  const rng = createRng(seed + index * 7919);
  if (section === 'Math') {
    return generateMathItem(rng, domain as MathDomain, difficulty, index);
  }
  return generateRWItem(rng, domain as RWDomain, difficulty, index);
}
