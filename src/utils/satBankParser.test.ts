import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkAnswerCorrect,
  extractAnswerFromRationale,
  extractExplicitCorrectAnswer,
  parseSATBankInput,
  resolveCorrectAnswer,
} from './satBankParser';
import {
  buildExtractedPageLayout,
  ExtractedPageLayout,
  PdfOpsConstants,
  PdfQuestionStreamBuilder,
} from './pdfLayoutParser';
import {
  buildChatbotQuestionPrompt,
  getNextChatbotPromptIdRange,
} from './chatbotPromptBuilder';

const MOCK_OPS: PdfOpsConstants = {
  save: 10,
  restore: 11,
  transform: 12,
  constructPath: 91,
  clip: 28,
  eoClip: 29,
  endPath: 30,
  paintImageXObject: 85,
  paintInlineImageXObject: 86,
  paintImageMaskXObject: 87,
};

test('extractAnswerFromRationale recovers SPR answers from College Board rationales (integers, fractions, thousands commas, vector-blank primaries)', () => {
  assert.equal(
    extractAnswerFromRationale(
      'The correct answer is . For an equation in slope-intercept form y = mx + b, m represents the slope. Note that 1/4 and .25 are examples of ways to enter a correct answer.',
      'spr'
    ),
    '1/4, .25'
  );

  assert.equal(
    extractAnswerFromRationale(
      'The correct answer is 1,250. Substituting t = 5 into the model yields 1,250.',
      'spr'
    ),
    '1250'
  );

  assert.equal(
    extractAnswerFromRationale(
      'The correct answer is either 4 or 9. Both solutions satisfy the quadratic equation.',
      'spr'
    ),
    '4, 9'
  );

  assert.equal(
    extractAnswerFromRationale(
      'Choice C is the best answer because it directly supports the hypothesis.',
      'mcq'
    ),
    'C'
  );

  // Exact College Board Question ID 9c7741c6 (no Correct Answer: line at all)
  assert.equal(
    extractAnswerFromRationale(
      "The correct answer is 3. It's given that Cameron drove 60 miles per hour for x hours; therefore, the distance driven at this speed can be represented by 60x.",
      'spr'
    ),
    '3'
  );

  // Exact College Board Question ID d1b66ae6 when MathJax stacked fraction extracts as "3 2"
  assert.equal(
    extractAnswerFromRationale(
      'The correct answer is 3 2 . One method for solving the system of equations for y is to add corresponding sides of the two equations. Note that 3/2 and 1.5 are examples of ways to enter a correct answer.',
      'spr'
    ),
    '3/2, 1.5'
  );

  // Stacked fraction without a Note sentence + Unicode minus sign
  assert.equal(
    extractAnswerFromRationale(
      'The correct answer is \u22123 2 . Dividing both sides yields the slope.',
      'spr'
    ),
    '-3/2'
  );
});

test('extractExplicitCorrectAnswer handles next-line answers and never swallows Rationale as the key', () => {
  const blankCorrectAns = `ID: d1b66ae6 Answer\nCorrect Answer:\nRationale\nThe correct answer is 42.`;
  assert.equal(extractExplicitCorrectAnswer(blankCorrectAns, 'spr').value, '');
  assert.equal(
    resolveCorrectAnswer(blankCorrectAns, 'The correct answer is 42.', 'spr').correctAnswer,
    '42'
  );

  const nextLineAns = `Correct Answer:\n0.25, 1/4\nRationale\nThe correct answer is 1/4.`;
  assert.equal(extractExplicitCorrectAnswer(nextLineAns, 'spr').value, '0.25, 1/4');

  const stackedFrac = `Correct Answer:\n3\n4\nRationale\nThe correct answer is . Note that 3/4 and .75 are examples of ways to enter a correct answer.`;
  assert.equal(
    resolveCorrectAnswer(
      stackedFrac,
      'The correct answer is . Note that 3/4 and .75 are examples of ways to enter a correct answer.',
      'spr'
    ).correctAnswer,
    '3/4, .75'
  );
});

test('checkAnswerCorrect supports thousands commas and fraction/decimal equivalence', () => {
  assert.equal(checkAnswerCorrect('spr', '1250', '1,250'), true);
  assert.equal(checkAnswerCorrect('spr', '1', '1,250'), false);
  assert.equal(checkAnswerCorrect('spr', '.25', '0.25, 1/4'), true);
  assert.equal(checkAnswerCorrect('spr', '1/4', '0.25, 1/4'), true);
  assert.equal(checkAnswerCorrect('spr', '0.333', '1/3'), true);
});

test('parseSATBankInput recovers SPR answers when Correct Answer line is omitted and flags Questions-Only exports', () => {
  const sprWithoutKeyLine = `Question ID: d1b66ae6
Assessment Test Domain Skill Difficulty
SAT Math Algebra Linear equations Medium
Question
If 2x + 3 = 11, what is the value of x?
Answer
Rationale
The correct answer is 4. Subtracting 3 from both sides gives 2x = 8, so x = 4.`;

  const res = parseSATBankInput(sprWithoutKeyLine, 'math.txt');
  assert.equal(res.questions.length, 1);
  assert.equal(res.questions[0].externalId, 'd1b66ae6');
  assert.equal(res.questions[0].format, 'spr');
  assert.equal(res.questions[0].correctAnswer, '4');
  assert.equal(res.warnings.length, 0);

  const questionsOnly = `Question ID: aaaa1111
Assessment: SAT
Test: Math
Domain: Algebra
Skill: Linear equations
Difficulty: Easy
Question
What is 2 + 2?

Question ID: bbbb2222
Assessment: SAT
Test: Math
Domain: Algebra
Skill: Linear equations
Difficulty: Easy
Question
What is 3 + 5?`;

  const qOnlyRes = parseSATBankInput(questionsOnly, 'questions_only.txt');
  assert.equal(qOnlyRes.questions.length, 2);
  assert.ok(
    qOnlyRes.warnings[0].includes('Questions Only'),
    'Expected prominent Questions Only warning when majority lack both keys and rationales'
  );
});

test('PdfQuestionStreamBuilder handles wide-margin Math PDFs (3cdbf026, 00723d16, dae59626 patterns) with inline math images, tall fraction choices, and accurate choice label bounds', () => {
  // Verify buildExtractedPageLayout captures small inline MathJax raster images (e.g. 14x12pt "-2") and wide inline gaps
  const layout = buildExtractedPageLayout(
    1,
    612,
    792,
    [
      { str: 'The graph of the equation', transform: [10, 0, 0, 10, 72, 650], width: 115, height: 10 },
      // Wide gap of 55pt where inline MathJax SVG "ax + ky = 6" sits
      { str: 'is a line in the xy-plane.', transform: [10, 0, 0, 10, 242, 650], width: 110, height: 10 },
      // Choice A with inline text after "A." prefix
      { str: 'A.', transform: [10, 0, 0, 10, 72, 560], width: 12, height: 10 },
      { str: '(8, 0)', transform: [10, 0, 0, 10, 88, 560], width: 32, height: 10 },
    ],
    {
      fnArray: [MOCK_OPS.save, MOCK_OPS.transform, MOCK_OPS.paintImageXObject, MOCK_OPS.restore],
      argsArray: [[], [16, 0, 0, 12, 88, 520], ['inline_minus2'], []],
    },
    MOCK_OPS
  );

  assert.equal(layout.lines[0].hasMathGap, true, 'Expected inline math gap detection');
  assert.equal(layout.lines[1].labelEndX, 84, 'Expected exact labelEndX for "A." prefix');
  assert.equal(layout.imageBoxes.length, 1, 'Expected small inline MathJax raster image to be kept');

  const builder = new PdfQuestionStreamBuilder('pdf-math-revamp');

  // Pattern 1: 72pt (1-inch) left margin! Inline math prompt + mixed visual/plain choices (3cdbf026)
  const page1: ExtractedPageLayout = {
    pageNumber: 1,
    width: 612,
    height: 792,
    lines: [
      { text: 'Question ID: 3cdbf026', y: 740, minX: 72, maxX: 210, height: 12 },
      { text: 'Assessment Test Domain Skill Difficulty', y: 710, minX: 72, maxX: 540, height: 10 },
      { text: 'SAT Math Algebra Linear equations in two variables Hard', y: 690, minX: 72, maxX: 540, height: 10 },
      { text: 'Question', y: 655, minX: 72, maxX: 120, height: 10 },
      {
        text: 'The graph of the equation is a line in the xy-plane, where a and k are constants. If the line contains the points and',
        y: 635,
        minX: 72,
        maxX: 530,
        height: 10,
        hasMathGap: true,
      },
      { text: ', what is the value of k ?', y: 615, minX: 112, maxX: 240, height: 10 },
      { text: 'Answer', y: 580, minX: 72, maxX: 110, height: 10 },
      { text: 'A.', y: 555, minX: 72, maxX: 84, height: 10, labelEndX: 84 },
      { text: 'B.', y: 530, minX: 72, maxX: 84, height: 10, labelEndX: 84 },
      { text: 'C. 2', y: 505, minX: 72, maxX: 98, height: 10, labelEndX: 84 },
      { text: 'D. 3', y: 480, minX: 72, maxX: 98, height: 10, labelEndX: 84 },
      { text: 'Correct Answer: A', y: 445, minX: 72, maxX: 175, height: 10 },
      { text: 'Rationale', y: 415, minX: 72, maxX: 120, height: 10 },
      { text: 'Choice A is correct. Dividing both sides gives k = -2.', y: 395, minX: 72, maxX: 460, height: 10, hasMathGap: true },
    ],
    vectorBoxes: [],
    imageBoxes: [
      { minX: 88, minY: 552, maxX: 104, maxY: 565 }, // "-2"
      { minX: 88, minY: 527, maxX: 104, maxY: 540 }, // "-1"
    ],
  };

  // Pattern 2: Math SPR with NO "Answer" header and blank/omitted Correct Answer recovered from Rationale (00723d16)
  const page2: ExtractedPageLayout = {
    pageNumber: 2,
    width: 612,
    height: 792,
    lines: [
      { text: 'Question ID: 00723d16', y: 740, minX: 72, maxX: 210, height: 12 },
      { text: 'Assessment Test Domain Skill Difficulty', y: 710, minX: 72, maxX: 540, height: 10 },
      { text: 'SAT Math Algebra Linear equations in two variables Hard', y: 690, minX: 72, maxX: 540, height: 10 },
      { text: 'Question', y: 655, minX: 72, maxX: 120, height: 10 },
      {
        text: 'Line is defined by . Line is perpendicular to line in the xy-plane. What is the slope of line ?',
        y: 630,
        minX: 72,
        maxX: 520,
        height: 10,
        hasMathGap: true,
      },
      { text: 'Correct Answer:', y: 580, minX: 72, maxX: 155, height: 10 },
      { text: 'Rationale', y: 545, minX: 72, maxX: 120, height: 10 },
      {
        text: 'The correct answer is . Note that 1/4 and .25 are examples of ways to enter a correct answer.',
        y: 525,
        minX: 72,
        maxX: 500,
        height: 10,
        hasMathGap: true,
      },
    ],
    vectorBoxes: [],
    imageBoxes: [],
  };

  builder.pushPage(page1);
  builder.pushPage(page2);
  const res = builder.finalize();

  assert.equal(res.questions.length, 2);
  assert.equal(res.warnings.length, 0);

  const q1 = res.questions[0];
  assert.equal(q1.externalId, '3cdbf026');
  assert.equal(q1.format, 'mcq', 'Wide-margin (72pt) MCQ choices must still be detected');
  assert.equal(q1.choices.length, 4);
  assert.equal(q1.correctAnswer, 'A');
  assert.ok(q1.promptRegions && q1.promptRegions.length > 0, 'Expected inline math prompt to be captured visually');
  assert.ok(q1.choices[0].imageRegion, 'Choice A (-2 small image) must have imageRegion');
  assert.ok(q1.choices[1].imageRegion, 'Choice B (-1 small image) must have imageRegion');
  assert.equal(q1.choices[2].text, '2');
  assert.equal(q1.choices[3].text, '3');
  assert.ok(q1.rationaleRegions && q1.rationaleRegions.length > 0, 'Expected rationaleRegions for Math rationale');

  const q2 = res.questions[1];
  assert.equal(q2.externalId, '00723d16');
  assert.equal(q2.format, 'spr');
  assert.equal(q2.correctAnswer, '1/4, .25', 'Expected Rationale fallback to recover SPR key when Correct Answer line is empty');
  assert.ok(q2.promptRegions && q2.promptRegions.length > 0, 'Expected Math SPR inline prompt crop');
});

test('getNextChatbotPromptIdRange and buildChatbotQuestionPrompt sync IDs seamlessly after existing RW001-RW100 and M001-M050', () => {
  const existing = [
    { id: 'q-RW001', externalId: 'RW001' },
    { id: 'q-RW100', externalId: 'RW100' },
    { id: 'q-M050', externalId: 'M050' },
    { id: 'q-3cdbf026', externalId: '3cdbf026' },
  ];

  const rwNext = getNextChatbotPromptIdRange('Reading and Writing', existing, 100);
  assert.equal(rwNext.startNumber, 101);
  assert.equal(rwNext.endNumber, 200);
  assert.equal(rwNext.startId, 'RW101');
  assert.equal(rwNext.endId, 'RW200');

  const mathNext = getNextChatbotPromptIdRange('Math', existing, 100);
  assert.equal(mathNext.startNumber, 51);
  assert.equal(mathNext.endNumber, 150);
  assert.equal(mathNext.startId, 'M051');
  assert.equal(mathNext.endId, 'M150');

  const rwPrompt = buildChatbotQuestionPrompt(
    'Reading and Writing',
    'random',
    { easy: 30, medium: 40, hard: 30 },
    100,
    rwNext.startNumber
  );
  assert.ok(rwPrompt.includes('Question ID RW101'));
  assert.ok(rwPrompt.includes('ID: RW101'));
  assert.ok(rwPrompt.includes('RW101 to RW200'));
  assert.ok(!rwPrompt.includes('RW001'), 'Synced prompt must never mention RW001 once RW001-RW100 exist');

  const emptyMath = getNextChatbotPromptIdRange('Math', [], 100);
  assert.equal(emptyMath.startId, 'M001');
  assert.equal(emptyMath.endId, 'M100');
});
