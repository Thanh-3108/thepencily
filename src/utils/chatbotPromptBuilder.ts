export type DifficultySplit = {
  easy: number;
  medium: number;
  hard: number;
};

export type DifficultyMode = 'random' | 'custom';

/**
 * Rebalances the other two difficulty percentages when one slider moves so the total stays 100.
 */
export function rebalanceDifficultySplit(
  changed: keyof DifficultySplit,
  rawValue: number,
  current: DifficultySplit
): DifficultySplit {
  const clamped = Math.max(0, Math.min(100, Math.round(rawValue)));
  const remaining = 100 - clamped;
  const others = (['easy', 'medium', 'hard'] as const).filter((k) => k !== changed);
  const [firstOther, secondOther] = others;
  const otherSum = current[firstOther] + current[secondOther];

  let nextFirst: number;
  let nextSecond: number;

  if (otherSum <= 0) {
    nextFirst = Math.ceil(remaining / 2);
    nextSecond = remaining - nextFirst;
  } else {
    nextFirst = Math.round((current[firstOther] / otherSum) * remaining);
    nextFirst = Math.max(0, Math.min(remaining, nextFirst));
    nextSecond = remaining - nextFirst;
  }

  return {
    ...current,
    [changed]: clamped,
    [firstOther]: nextFirst,
    [secondOther]: nextSecond,
  };
}

export function createRandomDifficultySplit(): DifficultySplit {
  const r1 = Math.floor(Math.random() * 101);
  const r2 = Math.floor(Math.random() * 101);
  const low = Math.min(r1, r2);
  const high = Math.max(r1, r2);
  return {
    easy: low,
    medium: high - low,
    hard: 100 - high,
  };
}

export interface PromptIdRange {
  prefix: 'M' | 'RW';
  startNumber: number;
  endNumber: number;
  startId: string;
  endId: string;
  existingMax: number;
}

export function formatSequentialId(prefix: 'M' | 'RW', num: number): string {
  return `${prefix}${String(Math.max(1, Math.floor(num))).padStart(3, '0')}`;
}

/**
 * Inspects all existing questions in the bank to find the highest used sequential ID
 * for the requested section (e.g. RW001..RW100 -> next range starts at RW101..RW200).
 */
export function getNextChatbotPromptIdRange(
  section: 'Math' | 'Reading and Writing',
  existingQuestions: ReadonlyArray<{ id?: string; externalId?: string }>,
  questionCount = 100
): PromptIdRange {
  const prefix: 'M' | 'RW' = section === 'Math' ? 'M' : 'RW';
  const pattern = prefix === 'M' ? /^(?:q-)?M0*(\d+)$/i : /^(?:q-)?RW0*(\d+)$/i;

  let existingMax = 0;
  for (const q of existingQuestions) {
    for (const candidate of [q.externalId, q.id]) {
      if (!candidate) continue;
      const m = pattern.exec(candidate.trim());
      if (m) {
        const n = Number(m[1]);
        if (Number.isFinite(n) && n > existingMax) {
          existingMax = n;
        }
      }
    }
  }

  const startNumber = existingMax + 1;
  const endNumber = startNumber + Math.max(1, Math.floor(questionCount)) - 1;
  return {
    prefix,
    startNumber,
    endNumber,
    startId: formatSequentialId(prefix, startNumber),
    endId: formatSequentialId(prefix, endNumber),
    existingMax,
  };
}

export function buildChatbotQuestionPrompt(
  section: 'Math' | 'Reading and Writing',
  mode: DifficultyMode,
  split: DifficultySplit,
  questionCount = 100,
  startNumber = 1
): string {
  const prefix: 'M' | 'RW' = section === 'Math' ? 'M' : 'RW';
  const safeStart = Math.max(1, Math.floor(startNumber));
  const safeCount = Math.max(1, Math.floor(questionCount));
  const startId = formatSequentialId(prefix, safeStart);
  const endId = formatSequentialId(prefix, safeStart + safeCount - 1);

  const difficultyInstruction =
    mode === 'random'
      ? `Distribute question difficulties randomly and realistically across Easy, Medium, and Hard (for all ${safeCount} questions).`
      : `Use this EXACT difficulty distribution across the ${safeCount} questions: ${split.easy} Easy, ${split.medium} Medium, and ${split.hard} Hard (total = ${safeCount}). Track your counts carefully and vary the order rather than grouping all of one difficulty together.`;

  if (section === 'Math') {
    return `You are an expert Digital SAT Math question writer. Generate ${safeCount} original, College Board-caliber Digital SAT Math questions with detailed step-by-step explanations.

STRICT REQUIREMENTS:
1. TEXT-ONLY (NO IMAGES): Every question MUST be 100% self-contained in plain text. NEVER create questions that require diagrams, coordinate-plane images, geometric figures, bar/line graphs, or external tables ("shown in the figure above"). Describe all geometric relationships, data points, and functions purely with text and numbers.
2. PLAIN MATH NOTATION: Write math cleanly in plain ASCII/Unicode without LaTeX $...$ delimiters (for example: x^2 - 5x + 6 = 0, sqrt(29), 3/4, <=, >=, pi).
3. DOMAIN MIX: Spread questions across all 4 Digital SAT Math domains: Algebra, Advanced Math, Problem-Solving and Data Analysis, and Geometry and Trigonometry. Include ~75 Multiple Choice (A–D) and ~25 Student-Produced Response (SPR grid-in, with no A–D choices and an exact numeric/fraction Correct Answer like 18 or 3/4).
4. DIFFICULTY: ${difficultyInstruction}
5. DETAILED RATIONALE: Every question MUST include a thorough step-by-step Rationale showing the full algebraic/logical solution, why the correct answer holds, and (for MCQ) briefly why key distractor choices are incorrect.
6. COMPLETE OUTPUT: Generate all ${safeCount} complete questions without abbreviating or summarizing. If you hit your per-message output length limit, stop cleanly after finishing a complete Rationale and wait for me to reply "continue" for the remaining questions.

OUTPUT FORMAT (follow this exact plain-text template for EVERY question; NO markdown code fences, NO bold **, NO --- dividers, NO numbering before Question ID):

Question ID ${startId}
Assessment: SAT
Test: Math
Domain: Algebra
Skill: Linear equations in two variables
Difficulty: Medium

ID: ${startId}
<Write the full self-contained math problem here on one or more lines.>

A. <Choice A>
B. <Choice B>
C. <Choice C>
D. <Choice D>

ID: ${startId} Answer
Correct Answer: B
Rationale
<Detailed step-by-step explanation here as continuous text.>

(For SPR grid-in questions, simply omit the A./B./C./D. lines and put the numeric answer after "Correct Answer:". Increment IDs sequentially from ${startId} to ${endId}. Do NOT reuse any ID earlier than ${startId}.)

Begin generating Questions ${startId} through ${endId} now.`;
  }

  return `You are an expert Digital SAT Reading and Writing question writer. Generate ${safeCount} original, College Board-caliber Digital SAT Reading and Writing questions with detailed explanations.

STRICT REQUIREMENTS:
1. TEXT-ONLY (NO IMAGES): Every question MUST be 100% self-contained in plain text. NEVER create questions that depend on graphs, charts, plots, or image-based tables. Keep all Reading and Writing passages, dual-text comparisons (Text 1 / Text 2), and Rhetorical Synthesis Student Notes purely in text.
2. DOMAIN MIX: Spread questions across all 4 Digital SAT Reading and Writing domains and skills:
   - Information and Ideas (Central Ideas and Details, Command of Textual Evidence, Inferences)
   - Craft and Structure (Words in Context, Text Structure and Purpose, Cross-Text Connections)
   - Expression of Ideas (Rhetorical Synthesis with bulleted Student Notes, Transitions)
   - Standard English Conventions (Boundaries, Form, Structure, and Sense — use ______ for grammar/vocab blanks)
3. DIFFICULTY: ${difficultyInstruction}
4. DETAILED RATIONALE: Every question MUST include a thorough Rationale explaining why the correct choice is best with direct textual/grammatical evidence, AND explaining specifically why EACH incorrect choice (the other 3 options) is wrong.
5. COMPLETE OUTPUT: Generate all ${safeCount} complete questions without abbreviating or skipping explanations. If you hit your per-message output length limit, stop cleanly after finishing a complete Rationale and wait for me to reply "continue" for the remaining questions.

OUTPUT FORMAT (follow this exact plain-text template for EVERY question; separate the passage and the final question prompt with ONE blank line; NO markdown code fences, NO bold **, NO --- dividers, NO numbering before Question ID):

Question ID ${startId}
Assessment: SAT
Test: Reading and Writing
Domain: Craft and Structure
Skill: Words in Context
Difficulty: Medium

ID: ${startId}
<Write the passage or Student Notes here. For fill-in-the-blank items, use ______.>

<Write the single question prompt sentence here, e.g.: Which choice completes the text with the most logical and precise word or phrase?>

A. <Choice A>
B. <Choice B>
C. <Choice C>
D. <Choice D>

ID: ${startId} Answer
Correct Answer: A
Rationale
<Detailed explanation covering why the correct choice is right and why each of the other three choices is incorrect.>

(Increment IDs sequentially from ${startId} to ${endId}. Do NOT reuse any ID earlier than ${startId}.)

Begin generating Questions ${startId} through ${endId} now.`;
}
