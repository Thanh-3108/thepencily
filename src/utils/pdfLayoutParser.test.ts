import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExtractedPageLayout,
  ExtractedPageLayout,
  PdfOpsConstants,
  PdfQuestionStreamBuilder,
} from './pdfLayoutParser';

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

function makeTextItem(str: string, x: number, y: number, width = str.length * 5.2, height = 10) {
  return {
    str,
    transform: [height, 0, 0, height, x, y],
    width,
    height,
  };
}

test('buildExtractedPageLayout filters out clipping paths and keeps vector paths & raster images', () => {
  const layout = buildExtractedPageLayout(
    1,
    612,
    792,
    [
      makeTextItem('Question ID: a13541c0', 48, 740),
      makeTextItem('The underlined sentence appears here.', 48, 600),
    ],
    {
      fnArray: [
        // Real vector chart bar (w = 24, h = 80) -> should be kept
        MOCK_OPS.constructPath,
        // Clipping path (args[0] === OPS.clip) -> should be ignored
        MOCK_OPS.constructPath,
        // Full-page background rect -> should be ignored
        MOCK_OPS.constructPath,
        // Raster image via transform + paintImageXObject -> should be captured in imageBoxes
        MOCK_OPS.save,
        MOCK_OPS.transform,
        MOCK_OPS.paintImageXObject,
        MOCK_OPS.restore,
      ],
      argsArray: [
        [20, null, [120, 420, 144, 500]],
        [MOCK_OPS.clip, null, [50, 50, 300, 300]],
        [20, null, [0, 0, 612, 792]],
        [],
        [200, 0, 0, 140, 100, 200],
        ['img_0'],
        [],
      ],
    },
    MOCK_OPS
  );

  assert.equal(layout.lines.length, 2);
  assert.equal(layout.vectorBoxes.length, 1);
  assert.equal(layout.vectorBoxes[0].minX, 120);
  assert.equal(layout.vectorBoxes[0].maxY, 500);
  assert.equal(layout.imageBoxes.length, 1);
  assert.equal(layout.imageBoxes[0].minX, 100);
  assert.equal(layout.imageBoxes[0].maxX, 300);
  assert.equal(layout.imageBoxes[0].minY, 200);
  assert.equal(layout.imageBoxes[0].maxY, 340);
});

test('PdfQuestionStreamBuilder maps RW vector chart to figureRegion and strips axis ticks from passage, while ignoring underlines', () => {
  const builder = new PdfQuestionStreamBuilder('pdf-rw-test');

  const page1: ExtractedPageLayout = {
    pageNumber: 1,
    width: 612,
    height: 792,
    lines: [
      { text: 'Question ID: a15b3219', y: 745, minX: 30, maxX: 180, height: 12 },
      { text: 'Assessment Test Domain Skill Difficulty', y: 715, minX: 30, maxX: 540, height: 10 },
      { text: 'SAT Reading and Writing Information and Ideas Command of Evidence Medium', y: 695, minX: 30, maxX: 540, height: 10 },
      { text: 'Question', y: 660, minX: 30, maxX: 100, height: 11 },
      // Chart title + axis ticks inside the chart band (y: 470..625)
      { text: 'Annual Solar Output by Region', y: 625, minX: 180, maxX: 380, height: 10 },
      { text: '100', y: 580, minX: 100, maxX: 118, height: 8 },
      { text: '50', y: 530, minX: 105, maxX: 118, height: 8 },
      { text: '0', y: 480, minX: 110, maxX: 118, height: 8 },
      // Passage + Stem below chart (left-aligned prose at minX=30)
      { text: 'Researchers compared annual solar output across three regions from 2018 to 2022.', y: 430, minX: 30, maxX: 520, height: 10 },
      { text: 'Which choice best describes data from the graph that support the researchers’ claim?', y: 400, minX: 30, maxX: 510, height: 10 },
      { text: 'Answer', y: 365, minX: 30, maxX: 90, height: 11 },
      { text: 'A. Output peaked in the northern region.', y: 340, minX: 30, maxX: 300, height: 10 },
      { text: 'B. Output remained flat in all regions.', y: 320, minX: 30, maxX: 300, height: 10 },
      { text: 'C. Output declined sharply after 2019.', y: 300, minX: 30, maxX: 300, height: 10 },
      { text: 'D. Output was highest in the coastal region.', y: 280, minX: 30, maxX: 320, height: 10 },
      { text: 'Correct Answer: D', y: 245, minX: 30, maxX: 150, height: 10 },
      { text: 'Rationale', y: 220, minX: 30, maxX: 100, height: 11 },
      { text: 'Choice D is the best answer because the coastal bar is tallest.', y: 198, minX: 30, maxX: 420, height: 10 },
    ],
    vectorBoxes: [
      // Chart frame, y-axis, and 3 bars (>= 4 vector primitives)
      { minX: 120, minY: 480, maxX: 460, maxY: 605 },
      { minX: 120, minY: 480, maxX: 122, maxY: 605 },
      { minX: 160, minY: 480, maxX: 200, maxY: 560 },
      { minX: 240, minY: 480, maxX: 280, maxY: 590 },
      { minX: 320, minY: 480, maxX: 360, maxY: 600 },
    ],
    imageBoxes: [],
  };

  const page2: ExtractedPageLayout = {
    pageNumber: 2,
    width: 612,
    height: 792,
    lines: [
      { text: 'Question ID: eee51dfe', y: 745, minX: 30, maxX: 180, height: 12 },
      { text: 'Assessment Test Domain Skill Difficulty', y: 715, minX: 30, maxX: 540, height: 10 },
      { text: 'SAT Reading and Writing Craft and Structure Text Structure and Purpose Easy', y: 695, minX: 30, maxX: 540, height: 10 },
      { text: 'Question', y: 660, minX: 30, maxX: 100, height: 11 },
      { text: 'The historian noted a quiet shift in maritime trade routes during the seventeenth century.', y: 630, minX: 30, maxX: 520, height: 10 },
      { text: 'Which choice best describes the function of the underlined sentence in the text as a whole?', y: 595, minX: 30, maxX: 520, height: 10 },
      { text: 'Answer', y: 560, minX: 30, maxX: 90, height: 11 },
      { text: 'A. It introduces an example.', y: 535, minX: 30, maxX: 240, height: 10 },
      { text: 'B. It summarizes a debate.', y: 515, minX: 30, maxX: 240, height: 10 },
      { text: 'C. It refutes an earlier claim.', y: 495, minX: 30, maxX: 240, height: 10 },
      { text: 'D. It clarifies a historical trend.', y: 475, minX: 30, maxX: 260, height: 10 },
      { text: 'Correct Answer: D', y: 440, minX: 30, maxX: 150, height: 10 },
      { text: 'Rationale', y: 415, minX: 30, maxX: 100, height: 11 },
      { text: 'Choice D is the best answer.', y: 392, minX: 30, maxX: 240, height: 10 },
    ],
    vectorBoxes: [
      // Multiple thin underline strokes (h = 0.8pt) -> must all be ignored by isGraphicVectorBox
      { minX: 30, minY: 627, maxX: 510, maxY: 627.8 },
      { minX: 30, minY: 615, maxX: 480, maxY: 615.8 },
      { minX: 30, minY: 603, maxX: 320, maxY: 603.8 },
      { minX: 30, minY: 591, maxX: 240, maxY: 591.8 },
    ],
    imageBoxes: [],
  };

  builder.pushPage(page1);
  builder.pushPage(page2);
  const res = builder.finalize();

  assert.equal(res.error, undefined);
  assert.equal(res.formatDetected, 'local-pdf');
  assert.equal(res.questions.length, 2);

  const q1 = res.questions[0];
  assert.equal(q1.externalId, 'a15b3219');
  assert.equal(q1.section, 'Reading and Writing');
  assert.ok(q1.figureRegion, 'Expected vector chart to be mapped to figureRegion');
  assert.equal(q1.figureRegion?.pageNumber, 1);
  assert.ok(q1.passage && q1.passage.includes('Researchers compared annual solar output'));
  assert.ok(!q1.passage?.includes('100') && !q1.passage?.includes('Annual Solar Output'));
  assert.equal(q1.correctAnswer, 'D');

  const q2 = res.questions[1];
  assert.equal(q2.externalId, 'eee51dfe');
  assert.equal(q2.figureRegion, undefined, 'Underlined RW question should not produce a false figureRegion');
});

test('PdfQuestionStreamBuilder maps Math figure, vector choices, displayed equation prompt, and multi-page rationale', () => {
  const builder = new PdfQuestionStreamBuilder('pdf-math-test');

  const page1: ExtractedPageLayout = {
    pageNumber: 1,
    width: 612,
    height: 792,
    lines: [
      { text: 'Question ID: 3f5a3602', y: 745, minX: 30, maxX: 180, height: 12 },
      { text: 'Assessment Test Domain Skill Difficulty', y: 715, minX: 30, maxX: 540, height: 10 },
      { text: 'SAT Math Algebra Systems of two linear equations Hard', y: 695, minX: 30, maxX: 540, height: 10 },
      { text: 'Question', y: 660, minX: 30, maxX: 100, height: 11 },
      { text: 'What system of linear equations is represented by the lines shown?', y: 420, minX: 30, maxX: 440, height: 10 },
      { text: 'Answer', y: 385, minX: 30, maxX: 90, height: 11 },
      { text: 'A.', y: 350, minX: 30, maxX: 42, height: 10 },
      { text: 'B.', y: 310, minX: 30, maxX: 42, height: 10 },
      { text: 'C.', y: 270, minX: 30, maxX: 42, height: 10 },
      { text: 'D.', y: 230, minX: 30, maxX: 42, height: 10 },
      { text: 'Correct Answer: D', y: 185, minX: 30, maxX: 150, height: 10 },
      { text: 'Rationale', y: 155, minX: 30, maxX: 100, height: 11 },
      { text: 'Choice D is correct. The slope of the first line is', y: 130, minX: 30, maxX: 340, height: 10 },
    ],
    vectorBoxes: [
      // Coordinate plane diagram above stem (grid + axes + two plotted lines)
      { minX: 130, minY: 455, maxX: 420, maxY: 640 },
      { minX: 275, minY: 455, maxX: 278, maxY: 640 },
      { minX: 130, minY: 545, maxX: 420, maxY: 548 },
      { minX: 150, minY: 470, maxX: 390, maxY: 620 },
      { minX: 160, minY: 510, maxX: 400, maxY: 610 },
      // Vector MathJax equations in A, B, C, D choices
      { minX: 60, minY: 344, maxX: 160, maxY: 360 },
      { minX: 60, minY: 304, maxX: 160, maxY: 320 },
      { minX: 60, minY: 264, maxX: 160, maxY: 280 },
      { minX: 60, minY: 224, maxX: 160, maxY: 240 },
      // Inline MathJax glyphs in rationale on page 1
      { minX: 345, minY: 126, maxX: 356, maxY: 138 },
      { minX: 358, minY: 126, maxX: 370, maxY: 138 },
    ],
    imageBoxes: [],
  };

  // Rationale continues onto page 2, followed by a displayed-equation Math SPR question
  const page2: ExtractedPageLayout = {
    pageNumber: 2,
    width: 612,
    height: 792,
    lines: [
      { text: 'Substituting into the second equation yields', y: 740, minX: 30, maxX: 310, height: 10 },
      { text: 'Question ID: 4becad44', y: 660, minX: 30, maxX: 180, height: 12 },
      { text: 'Assessment Test Domain Skill Difficulty', y: 630, minX: 30, maxX: 540, height: 10 },
      { text: 'SAT Math Advanced Math Nonlinear equations Medium', y: 610, minX: 30, maxX: 540, height: 10 },
      { text: 'Question', y: 575, minX: 30, maxX: 100, height: 11 },
      { text: 'What is the positive solution to the given equation?', y: 510, minX: 30, maxX: 360, height: 10 },
      { text: 'Answer', y: 475, minX: 30, maxX: 90, height: 11 },
      { text: 'Correct Answer: 403', y: 445, minX: 30, maxX: 170, height: 10 },
      { text: 'Rationale', y: 415, minX: 30, maxX: 100, height: 11 },
      { text: 'The correct answer is 403.', y: 390, minX: 30, maxX: 220, height: 10 },
    ],
    vectorBoxes: [
      // Rationale continuation vector equation on page 2
      { minX: 315, minY: 736, maxX: 328, maxY: 748 },
      { minX: 330, minY: 736, maxX: 345, maxY: 748 },
      // Short centered displayed equation glyphs above stem of 4becad44 (height 14pt < 48pt, 4 glyphs)
      { minX: 240, minY: 540, maxX: 250, maxY: 554 },
      { minX: 254, minY: 540, maxX: 266, maxY: 554 },
      { minX: 270, minY: 540, maxX: 282, maxY: 554 },
      { minX: 286, minY: 540, maxX: 298, maxY: 554 },
    ],
    imageBoxes: [],
  };

  builder.pushPage(page1);
  builder.pushPage(page2);
  const res = builder.finalize();

  assert.equal(res.questions.length, 2);

  const q1 = res.questions[0];
  assert.equal(q1.externalId, '3f5a3602');
  assert.equal(q1.section, 'Math');
  assert.equal(q1.format, 'mcq');
  assert.ok(q1.figureRegion, 'Expected coordinate plane figureRegion');
  assert.equal(q1.choices.length, 4);
  for (const ch of q1.choices) {
    assert.ok(ch.imageRegion, `Expected choice ${ch.label} to have imageRegion`);
  }
  assert.equal(q1.rationaleRegions?.length, 2, 'Expected rationaleRegions across both pages');

  const q2 = res.questions[1];
  assert.equal(q2.externalId, '4becad44');
  assert.equal(q2.section, 'Math');
  assert.equal(q2.format, 'spr');
  assert.equal(q2.correctAnswer, '403');
  assert.ok(
    q2.promptRegions && q2.promptRegions.length > 0,
    'Expected short centered displayed Math equation to be captured in promptRegions'
  );
});
