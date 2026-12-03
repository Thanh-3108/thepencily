import {
  ALL_DOMAINS,
  MATH_DOMAINS,
  ParseResult,
  QuestionFormat,
  RW_DOMAINS,
  SATChoice,
  SATDifficulty,
  SATDomain,
  SATQuestion,
  SATSection,
} from '../types/sat';

function normalizeWhitespace(input: string): string {
  return input
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\u00A0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function normalizeSection(raw: string, domainHint?: string): SATSection {
  const lower = `${raw || ''} ${domainHint || ''}`.toLowerCase();
  if (
    lower.includes('math') ||
    lower.includes('algebra') ||
    lower.includes('geometry') ||
    lower.includes('trigonometry') ||
    lower.includes('problem-solving') ||
    lower.includes('data analysis')
  ) {
    return 'Math';
  }
  return 'Reading and Writing';
}

export function normalizeDifficulty(raw: string): SATDifficulty {
  const lower = (raw || '').toLowerCase().trim();
  if (lower.includes('hard') || lower === 'h' || lower === '3' || lower === 'high') return 'Hard';
  if (lower.includes('easy') || lower === 'e' || lower === '1' || lower === 'low') return 'Easy';
  return 'Medium';
}

export function normalizeDomain(raw: string, section: SATSection): SATDomain {
  const clean = (raw || '').toLowerCase().trim();
  for (const d of ALL_DOMAINS) {
    if (d.toLowerCase() === clean) return d;
  }
  if (clean.includes('information') || clean.includes('ideas')) return 'Information and Ideas';
  if (clean.includes('craft') || clean.includes('structure')) return 'Craft and Structure';
  if (clean.includes('expression')) return 'Expression of Ideas';
  if (clean.includes('convention') || clean.includes('english') || clean.includes('grammar')) {
    return 'Standard English Conventions';
  }
  if (clean.includes('advanced')) return 'Advanced Math';
  if (clean.includes('algebra')) return 'Algebra';
  if (clean.includes('problem') || clean.includes('data') || clean.includes('stat')) {
    return 'Problem-Solving and Data Analysis';
  }
  if (clean.includes('geometry') || clean.includes('trig')) return 'Geometry and Trigonometry';
  return section === 'Math' ? MATH_DOMAINS[0] : RW_DOMAINS[0];
}

function makeQuestionId(externalId: string, index: number): string {
  const clean = externalId.replace(/[^a-zA-Z0-9_-]/g, '');
  return clean ? `q-${clean}` : `q-imp-${Date.now()}-${index}`;
}

/**
 * Evaluates numeric equivalence for SAT Math Student-Produced Responses (SPR).
 * Supports integers, decimals (.75, 0.75), fractions (3/4, -5/2), and comma/semicolon-separated answer keys.
 */
export function parseNumericToken(value: string): number | null {
  let trimmed = value.trim().replace(/\s+/g, '');
  if (!trimmed) return null;

  // Strip leading currency sign or thousands commas (e.g., "1,250" -> "1250")
  trimmed = trimmed.replace(/^\$/, '').replace(/%$/, '');
  if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(trimmed)) {
    trimmed = trimmed.replace(/,/g, '');
  }

  // Fraction a/b
  const fracMatch = /^([+-]?\d+(?:\.\d+)?)\/([+-]?\d+(?:\.\d+)?)$/.exec(trimmed);
  if (fracMatch) {
    const num = Number(fracMatch[1]);
    const den = Number(fracMatch[2]);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
    return num / den;
  }

  // Plain number (including leading decimal like .75 or -.5)
  if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(trimmed)) {
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }

  return null;
}

export function checkAnswerCorrect(
  format: QuestionFormat,
  selectedAnswer: string,
  correctAnswer: string
): boolean {
  const user = (selectedAnswer || '').trim();
  const key = (correctAnswer || '').trim();
  if (!user || !key) return false;

  if (format === 'mcq') {
    const userLetter = user.toUpperCase().replace(/[^A-D]/g, '').slice(0, 1);
    const keyLetter = key.toUpperCase().replace(/[^A-D]/g, '').slice(0, 1);
    return userLetter !== '' && userLetter === keyLetter;
  }

  // SPR: correct key can contain multiple accepted representations separated by comma (not thousands comma), semicolon, or " or "
  const acceptedList = key
    .split(/(?:,(?!\d{3}(?:\b|\.))|;|\bor\b)/i)
    .map((s) => s.trim())
    .filter(Boolean);

  const userNum = parseNumericToken(user);

  for (const accepted of acceptedList) {
    if (user.toLowerCase() === accepted.toLowerCase()) return true;
    const acceptedNum = parseNumericToken(accepted);
    if (userNum !== null && acceptedNum !== null) {
      // Digital SAT accepts truncated or rounded decimals to 4 significant digits (tolerance 0.0015)
      if (Math.abs(userNum - acceptedNum) <= 0.0015) return true;
    }
  }
  return false;
}

/**
 * Strips basic HTML tags if JSON from College Board API contains HTML markup.
 */
function stripHtml(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<li[^>]*>/gi, '\n• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function unwrapParagraph(p: string): string {
  // Preserve explicit bullet lines or Text 1 / Text 2 headers while joining PDF-wrapped prose lines
  const lines = p.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length <= 1) return lines.join('');
  let out = '';
  for (const line of lines) {
    const startsNewBlock =
      /^[•\-*]\s/.test(line) ||
      /^Text\s+[12]\b/i.test(line) ||
      /^Student\s+Notes\b/i.test(line);
    if (!out) {
      out = line;
    } else if (startsNewBlock) {
      out += `\n${line}`;
    } else if (out.endsWith('-')) {
      out = `${out.slice(0, -1)}${line}`;
    } else {
      out += ` ${line}`;
    }
  }
  return out.trim();
}

/**
 * Splits a combined Reading & Writing or Math body into passage + question stem.
 */
export function splitPassageAndStem(
  body: string,
  section: SATSection
): { passage?: string; stem: string } {
  const clean = normalizeWhitespace(body);
  if (!clean) return { stem: '' };

  const rawParagraphs = clean.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const paragraphs = rawParagraphs.map(unwrapParagraph).filter(Boolean);
  if (paragraphs.length >= 2) {
    const stem = paragraphs[paragraphs.length - 1];
    const passage = paragraphs.slice(0, -1).join('\n\n');
    return { passage, stem };
  }

  const singleText = paragraphs[0] || clean;

  // Single block: check if last sentence is a classic SAT question prompt
  const stemTriggers = [
    /Which choice completes the text/i,
    /Which choice best states/i,
    /Which choice best describes/i,
    /Which choice most logically completes/i,
    /Which finding, if true/i,
    /Which quotation from/i,
    /Which statement best/i,
    /Based on the text/i,
    /According to the text/i,
    /As used in the text/i,
    /The student wants to/i,
    /What is the main idea/i,
    /What is the value of/i,
    /What does the text/i,
    /Which of the following/i,
    /How many/i,
  ];

  for (const regex of stemTriggers) {
    const match = regex.exec(singleText);
    if (match && match.index > 35) {
      const passage = singleText.slice(0, match.index).trim();
      const stem = singleText.slice(match.index).trim();
      return { passage, stem };
    }
  }

  // Fallback for tight PDF spacing: if multiple lines exist and the last line is a question
  const rawLines = clean.split('\n').map((l) => l.trim()).filter(Boolean);
  if (section === 'Reading and Writing' && rawLines.length >= 3) {
    const lastLine = rawLines[rawLines.length - 1];
    if (lastLine.endsWith('?') && lastLine.length >= 20 && lastLine.length <= 240) {
      const passage = unwrapParagraph(rawLines.slice(0, -1).join('\n'));
      if (passage.length > 40) {
        return { passage, stem: lastLine };
      }
    }
  }

  // For Math, single short block is usually just the stem
  if (section === 'Math' || singleText.length < 220) {
    return { stem: singleText };
  }
  return { stem: singleText };
}

/**
 * Parses College Board SAT Educator Suite Question Bank text exports (including text extracted from official PDFs).
 * Official structure per question:
 *   Question ID d748c3fd
 *   Assessment: SAT   Test: Reading and Writing   Domain: Craft and Structure   Skill: Words in Context   Difficulty: Medium
 *   ID: d748c3fd
 *   <passage & stem>
 *   A. ...
 *   B. ...
 *   C. ...
 *   D. ...
 *   ID: d748c3fd Answer
 *   Correct Answer: B
 *   Rationale
 *   Choice B is the best answer...
 */
export function repairPdfKerning(text: string): string {
  // Chromium-exported SAT PDFs sometimes insert a space between 'r' and 't' inside words (e.g., "por trait", "suppor t", "ar tists").
  // Restrict replacement to suffixes that cannot be standalone English words after space.
  return text
    .replace(
      /\b([A-Za-z]{2,}[rR]) (t(?:s|ed|ing|ist|ists|istic|ling|tle|tment|ment|ies|y|ain|ainty|tain|tainty|trait|raits|rait|raits|icular|ern|hern|ebrate|ebrates|ical|ually|une|ion|ions|s)?)\b/g,
      (full, left: string, right: string) => {
        if (right === 't' && /^(?:for|or|her|our|your|their|per|nor|far|near|over|under|after|other)$/i.test(left)) {
          return full;
        }
        return `${left}${right}`;
      }
    )
    .replace(/\b([Aa]r) (t(?:s|ist|ists|istic|istry)?)\b/g, '$1$2');
}

export interface SuiteBlockMetadata {
  externalId: string;
  assessment: string;
  section: SATSection;
  domain: SATDomain;
  skill: string;
  difficulty: SATDifficulty;
}

export function extractSuiteMetadata(block: string, fallbackIndex: number): SuiteBlockMetadata {
  const idMatch =
    /(?:Question\s+ID|ID)\s*[:#]?\s*([A-Za-z0-9_-]{3,16})/i.exec(block);
  const externalId = idMatch
    ? idMatch[1].trim()
    : `IMP${String(fallbackIndex + 1).padStart(4, '0')}`;

  // Strip tabular column header line when scanning key-value metadata so "Domain Skill Difficulty" never matches as a value
  const blockWithoutTableHeader = block.replace(
    /^Assessment\s+T\s*est\s+Domain\s+Skill\s+Difficulty[^\n]*$/gim,
    ''
  );

  // Extract metadata fields from explicit key: value header lines
  const assessmentMatch =
    /Assessment\s*[:\t]+\s*([A-Za-z0-9 /-]+?)(?=\s+Test\b|\n|$)/i.exec(
      blockWithoutTableHeader
    );
  const testMatch =
    /(?:Test|Section)\s*[:\t ]+(Reading and Writing|Math|Reading & Writing|RW)/i.exec(
      blockWithoutTableHeader
    );
  const domainMatch =
    /Domain\s*[:\t]+\s*(Information and Ideas|Craft and Structure|Expression of Ideas|Standard English Conventions|Algebra|Advanced Math|Problem-Solving and Data Analysis|Geometry and Trigonometry|[^\n]+?)(?=\s+Skill\b|\s+Difficulty\b|\n|$)/i.exec(
      blockWithoutTableHeader
    );
  const skillMatch =
    /Skill\s*[:\t]+\s*([^\n]+?)(?=\s+Difficulty\b|\n|$)/i.exec(blockWithoutTableHeader);
  const difficultyMatch =
    /(?:Question\s+)?Difficulty\s*[:\t]+\s*(Easy|Medium|Hard|High|Low)/i.exec(
      blockWithoutTableHeader
    );

  // Also handle College Board PDF tabular row where headers are on one line:
  // "Assessment Test Domain Skill Difficulty" followed by 1..5 wrapped lines before "Question"
  let inferredAssessment = assessmentMatch?.[1]?.trim() || '';
  let inferredTest = testMatch?.[1] || '';
  let inferredDomain = domainMatch?.[1] || '';
  let inferredSkill = skillMatch?.[1]?.trim() || '';
  if (/^(?:Skill|Difficulty)$/i.test(inferredSkill)) inferredSkill = '';
  let inferredDifficulty = difficultyMatch?.[1] || '';

  const tableHeaderIdx = block.search(/Assessment\s+T\s*est\s+Domain\s+Skill\s+Difficulty/i);
  if (tableHeaderIdx !== -1) {
    const followingLines = block.slice(tableHeaderIdx).split('\n').slice(1, 7);
    const rowLines: string[] = [];
    for (const ln of followingLines) {
      const t = ln.trim();
      if (!t) continue;
      if (/^(?:Question|ID\s*:)/i.test(t)) break;
      rowLines.push(t);
    }
    const afterHeader = rowLines.join(' ').replace(/\s+/g, ' ').trim();

    if (!inferredAssessment) {
      const aMatch = /^(PSAT\/NMSQT|PSAT\s*10|PSAT\s*8\/9|SAT)\b/i.exec(
        afterHeader.replace(/^S\s+A\s+T\b/i, 'SAT')
      );
      if (aMatch) inferredAssessment = aMatch[1].toUpperCase();
    }
    if (!inferredTest) {
      if (/Reading\s+and\s+Writing/i.test(afterHeader)) inferredTest = 'Reading and Writing';
      else if (/\bMath\b/i.test(afterHeader)) inferredTest = 'Math';
    }
    if (!inferredDomain) {
      for (const d of ALL_DOMAINS) {
        if (afterHeader.toLowerCase().includes(d.toLowerCase())) {
          inferredDomain = d;
          break;
        }
      }
    }
    if (!inferredDifficulty) {
      const dMatch = /\b(Easy|Medium|Hard)\b/i.exec(afterHeader);
      if (dMatch) inferredDifficulty = dMatch[1];
    }
    if (!inferredSkill) {
      let remainder = afterHeader
        .replace(/^(?:S\s*A\s*T|PSAT(?:\/NMSQT|\s*10|\s*8\/9)?)\s+/i, '')
        .replace(/^(?:Reading\s+and\s+Writing|Math)\s+/i, '');
      if (inferredDomain) {
        const dIdx = remainder.toLowerCase().indexOf(inferredDomain.toLowerCase());
        if (dIdx !== -1) {
          remainder = remainder.slice(dIdx + inferredDomain.length).trim();
        }
      }
      remainder = remainder
        .replace(/\b(Easy|Medium|Hard)\b[\s\S]*$/i, '')
        .replace(/\bQuestion\b[\s\S]*$/i, '')
        .trim();
      if (remainder && remainder.length <= 90) {
        inferredSkill = remainder;
      }
    }
  }

  const section = normalizeSection(inferredTest, inferredDomain);
  const domain = normalizeDomain(inferredDomain, section);
  const difficulty = normalizeDifficulty(inferredDifficulty);
  const skill = inferredSkill || `${domain} Practice`;

  return {
    externalId,
    assessment: inferredAssessment || 'SAT',
    section,
    domain,
    skill,
    difficulty,
  };
}

const NUMERIC_TOKEN_GLOBAL_REGEX =
  /[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:\/[+-]?\d+(?:\.\d+)?)?|[+-]?\.\d+/g;

const STRUCTURAL_ANSWER_STOP_REGEX =
  /^(?:Rationale|Explanation|Question\s+Difficulty|Difficulty|ID\s*:|Question\s+ID\b|Assessment\b)/i;

function normalizeSprToken(raw: string): string {
  const clean = raw.trim().replace(/^\$/, '').replace(/%$/, '').replace(/\.$/, '');
  if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(clean)) {
    return clean.replace(/,/g, '');
  }
  return clean;
}

function extractSprTokensFromPhrase(phrase: string): string[] {
  const matches = phrase.match(NUMERIC_TOKEN_GLOBAL_REGEX) || [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of matches) {
    const norm = normalizeSprToken(m);
    if (!norm || parseNumericToken(norm) === null) continue;
    if (!seen.has(norm)) {
      seen.add(norm);
      out.push(norm);
    }
  }
  return out;
}

/**
 * Extracts an answer key from an explicit "Correct Answer:" / "Answer Key:" line,
 * supporting both same-line and next-line values without accidentally capturing "Rationale".
 */
export function extractExplicitCorrectAnswer(
  answerBlockText: string,
  format: QuestionFormat
): { value: string; fromNextLine: boolean } {
  if (!answerBlockText) return { value: '', fromNextLine: false };

  const headerMatch =
    /(?:^|\n)[ \t]*(?:Correct\s+Answers?|Answer\s+Key|Acceptable\s+Answers?)\s*:[ \t]*([^\n]*)/i.exec(
      answerBlockText
    );

  if (headerMatch) {
    const sameLine = (headerMatch[1] || '').trim().replace(/\.$/, '').trim();
    if (sameLine && !STRUCTURAL_ANSWER_STOP_REGEX.test(sameLine)) {
      if (format === 'mcq') {
        const letter = /\b([A-D])\b/i.exec(sameLine);
        if (letter) return { value: letter[1].toUpperCase(), fromNextLine: false };
      } else {
        const tokens = extractSprTokensFromPhrase(sameLine);
        if (tokens.length > 0) {
          return { value: tokens.join(', '), fromNextLine: false };
        }
        return { value: sameLine, fromNextLine: false };
      }
    }

    // Check next non-empty line(s) before Rationale / Question Difficulty
    const afterHeader = answerBlockText.slice(headerMatch.index + headerMatch[0].length);
    const nextLines = afterHeader
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const candidateLines: string[] = [];
    for (const ln of nextLines) {
      if (STRUCTURAL_ANSWER_STOP_REGEX.test(ln)) break;
      candidateLines.push(ln);
      if (candidateLines.length >= 2) break;
    }

    if (candidateLines.length > 0) {
      const first = candidateLines[0].replace(/\.$/, '').trim();
      if (format === 'mcq') {
        const letter = /^(?:Choice\s+)?([A-D])$/i.exec(first);
        if (letter) return { value: letter[1].toUpperCase(), fromNextLine: true };
      } else {
        // Handle stacked PDF fraction (e.g. "3" on line 1, "4" on line 2)
        if (
          candidateLines.length === 2 &&
          /^[+-]?\d+$/.test(first) &&
          /^\d+$/.test(candidateLines[1])
        ) {
          return { value: `${first}/${candidateLines[1]}`, fromNextLine: true };
        }
        if (first.length <= 48 && !/^[A-Za-z]{4,}\s+[A-Za-z]{3,}/.test(first)) {
          const tokens = extractSprTokensFromPhrase(first);
          if (tokens.length > 0) {
            return { value: tokens.join(', '), fromNextLine: true };
          }
        }
      }
    }
  }

  // Also support colon-less "Correct Answer B" or "Correct Answer 42"
  const noColonMatch =
    /(?:^|\n)[ \t]*Correct\s+Answer[ \t]+([A-D]|[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:\/[+-]?\d+(?:\.\d+)?)?|[+-]?\.\d+)[ \t]*(?:\n|$)/i.exec(
      answerBlockText
    );
  if (noColonMatch) {
    const val = noColonMatch[1].trim();
    if (format === 'mcq' && /^[A-D]$/i.test(val)) {
      return { value: val.toUpperCase(), fromNextLine: false };
    }
    if (format === 'spr') {
      const norm = normalizeSprToken(val);
      if (parseNumericToken(norm) !== null) {
        return { value: norm, fromNextLine: false };
      }
    }
  }

  return { value: '', fromNextLine: false };
}

/**
 * Recovers the official answer key from College Board Rationale text when the PDF omits
 * "Correct Answer:" (standard for Math SPR exports) or renders the key as vector glyphs.
 */
export function extractAnswerFromRationale(
  rationale: string,
  format: QuestionFormat
): string {
  const clean = (rationale || '').replace(/\u2212/g, '-').trim();
  if (!clean || /^No rationale provided/i.test(clean)) return '';

  if (format === 'mcq') {
    const patterns = [
      /\bChoice\s+([A-D])\s+is\s+(?:the\s+best\s+answer|the\s+correct\s+answer|correct)\b/i,
      /\b(?:The\s+)?correct\s+(?:answer|choice)\s+is\s+(?:choice\s+)?([A-D])\b/i,
      /^([A-D])\s+is\s+(?:the\s+best\s+answer|the\s+correct\s+answer|correct)\b/i,
    ];
    for (const rx of patterns) {
      const m = rx.exec(clean);
      if (m) return m[1].toUpperCase();
    }
    return '';
  }

  // 1. College Board SPR accepted-forms note ALWAYS lists every exact plain-text accepted form
  //    (even when the opening sentence renders a stacked MathJax fraction like "3 2" or blank).
  //    Prioritize this first so stacked numerator/denominator digits are never split into "3, 2".
  const noteMatch =
    /Note\s+that\s+([\s\S]{1,160}?)\s+(?:are|is)\s+examples?\s+of\s+ways\s+to\s+enter\s+a\s+correct\s+answer/i.exec(
      clean
    );
  if (noteMatch) {
    const noteTokens = extractSprTokensFromPhrase(noteMatch[1]);
    if (noteTokens.length > 0) {
      return noteTokens.join(', ');
    }
  }

  const collected: string[] = [];
  const pushTokens = (tokens: string[]) => {
    for (const t of tokens) {
      if (!collected.includes(t)) collected.push(t);
    }
  };

  // 2. Primary declaration: "The correct answer is 3." / "The correct answer is either 4 or 9." / "The correct answer is 1,250."
  const primaryMatch =
    /(?:The\s+)?correct\s+answer\s+is\s+(?:either\s+)?([^.\n]*?(?:\.\d+[^.\n]*?)*)(?=\.(?:\s|$)|\n|$)/i.exec(
      clean
    );
  if (primaryMatch) {
    const clause = primaryMatch[1]
      .split(/\b(?:because|since|when|where|which|for|from|if)\b/i)[0]
      .trim();
    // Ensure clause is an answer expression rather than prose ("any value between...")
    if (
      clause &&
      clause.length <= 64 &&
      !/\b(?:between|greater\s+than|less\s+than|any\s+(?:number|value))\b/i.test(clause)
    ) {
      // Detect stacked MathJax fraction extracted as two whitespace-separated integers (e.g. "3 2" or "-3 2")
      const stackedFracMatch = /^(-?\d+)\s+(\d+)$/.exec(clause);
      if (stackedFracMatch && Number(stackedFracMatch[2]) !== 0) {
        pushTokens([`${stackedFracMatch[1]}/${stackedFracMatch[2]}`]);
      } else {
        const strippedWords = clause
          .replace(NUMERIC_TOKEN_GLOBAL_REGEX, '')
          .replace(/\b(?:or|and|either)\b/gi, '')
          .replace(/[,;/$%\s]/g, '');
        if (strippedWords.length === 0) {
          pushTokens(extractSprTokensFromPhrase(clause));
        }
      }
    }
  }

  // 3. Secondary explicit SPR phrasings
  if (collected.length === 0) {
    const altMatch =
      /(?:Acceptable\s+answers?\s+(?:are|include)|Correct\s+answers?\s+(?:are|include))\s*:?\s*([^.\n]*?(?:\.\d+[^.\n]*?)*)(?=\.(?:\s|$)|\n|$)/i.exec(
        clean
      );
    if (altMatch) {
      pushTokens(extractSprTokensFromPhrase(altMatch[1]));
    }
  }

  return collected.join(', ');
}

export function resolveCorrectAnswer(
  answerBlockText: string,
  rationale: string,
  format: QuestionFormat
): { correctAnswer: string; recoveredFromRationale: boolean } {
  const explicit = extractExplicitCorrectAnswer(answerBlockText, format);
  const fromRationale = extractAnswerFromRationale(rationale, format);

  if (explicit.value) {
    // For SPR, if the explicit line came from a multi-line grab and the rationale lists full accepted forms, prefer the rationale's fuller set
    if (format === 'spr' && explicit.fromNextLine && fromRationale) {
      return { correctAnswer: fromRationale, recoveredFromRationale: true };
    }
    return { correctAnswer: explicit.value, recoveredFromRationale: false };
  }

  if (fromRationale) {
    return { correctAnswer: fromRationale, recoveredFromRationale: true };
  }

  return { correctAnswer: '', recoveredFromRationale: false };
}

function cleanChatbotMarkdownArtifacts(raw: string): string {
  return raw
    .replace(/^```[a-zA-Z0-9_-]*\s*$/gm, '')
    .replace(/^[-*_]{3,}\s*$/gm, '')
    .replace(/^\s*(?:\d+[.)]\s+)?\*\*((?:Question\s+ID|ID|Assessment|Test|Domain|Skill|Difficulty|Correct\s+Answer|Rationale)[^*\n]*)\*\*\s*$/gim, '$1')
    .replace(/\*\*(Assessment|Test|Domain|Skill|Difficulty|Correct\s+Answer|Rationale)\s*:?\*\*/gi, '$1:')
    .replace(/^\s*\d+[.)]\s+(?=Question\s+ID\b)/gim, '');
}

function parseSATSuiteText(rawText: string): ParseResult {
  const warnings: string[] = [];
  const text = repairPdfKerning(normalizeWhitespace(cleanChatbotMarkdownArtifacts(rawText)));
  const questions: SATQuestion[] = [];

  // Split into question blocks using "Question ID <id>" or standalone "ID: <id>" headers
  const blockSplitRegex = /(?=^Question\s+ID\s*[:#]?\s*[A-Za-z0-9_-]{3,16}\b)/gim;
  let blocks = text.split(blockSplitRegex).map((b) => b.trim()).filter(Boolean);

  // Fallback split: if user pasted starting directly at "ID: xxxxxxxx" without "Question ID" header
  if (blocks.length <= 1 && !/^Question\s+ID/i.test(blocks[0] || '')) {
    const altRegex = /(?=^ID\s*:\s*[A-Za-z0-9_-]{3,16}(?!\s*Answer)\b)/gim;
    const altBlocks = text.split(altRegex).map((b) => b.trim()).filter(Boolean);
    if (altBlocks.length >= 1 && /^ID\s*:/i.test(altBlocks[0])) {
      blocks = altBlocks;
    }
  }

  const nowIso = new Date().toISOString();
  let missingKeyAndRationaleCount = 0;

  blocks.forEach((block, idx) => {
    const meta = extractSuiteMetadata(block, idx);
    const { externalId, section, domain, difficulty, skill } = meta;
    const inferredAssessment = meta.assessment;

    // Split question content from Answer & Rationale section (including SPR exports that jump straight to Rationale)
    const answerSectionRegex =
      /(?:^|\n)(?:ID\s*:\s*[A-Za-z0-9_-]+\s+Answer\b|Correct\s+Answers?\s*:|Answer\s+Key\s*:|Acceptable\s+Answers?\s*:)/i;
    let answerSplitMatch = answerSectionRegex.exec(block);
    if (!answerSplitMatch) {
      answerSplitMatch = /(?:^|\n)[ \t]*(?:Answer[ \t]*\n[ \t]*)?(?:Rationale|Explanation)(?:\s*:|[ \t]*(?:\n|$))/i.exec(
        block
      );
    }

    const questionPartRaw = answerSplitMatch ? block.slice(0, answerSplitMatch.index) : block;
    const answerPartRaw = answerSplitMatch ? block.slice(answerSplitMatch.index).trim() : '';

    // Strip the metadata header from questionPartRaw
    let contentArea = questionPartRaw;
    const standaloneIdMatch = new RegExp(`(?:^|\\n)\\s*ID\\s*:\\s*${externalId}\\b`, 'i').exec(
      contentArea
    );
    const standaloneQuestionHeader = /^Question\s*$/im.exec(contentArea.slice(0, 800));

    if (standaloneIdMatch) {
      contentArea = contentArea
        .slice(standaloneIdMatch.index + standaloneIdMatch[0].length)
        .trim();
    } else if (standaloneQuestionHeader) {
      contentArea = contentArea
        .slice(standaloneQuestionHeader.index + standaloneQuestionHeader[0].length)
        .trim();
    } else {
      // Remove leading metadata lines
      contentArea = contentArea
        .replace(/^Question\s+ID[^\n]*\n?/im, '')
        .replace(/^Assessment[^\n]*\n?/gim, '')
        .replace(/^(?:Test|Section)\s*:[^\n]*\n?/gim, '')
        .replace(/^Domain\s*:[^\n]*\n?/gim, '')
        .replace(/^Skill\s*:[^\n]*\n?/gim, '')
        .replace(/^(?:Question\s+)?Difficulty\s*:[^\n]*\n?/gim, '')
        .replace(/^(?:S\s*A\s*T|PSAT[^\s]*)\s+(?:Reading and Writing|Math)[^\n]*\n?/gim, '')
        .replace(/^Question\s*$/im, '')
        .trim();
    }

    // Extract A., B., C., D. choices (also tolerates empty labels from vector-math PDFs like "A.\nB.")
    const choiceRegex =
      /(?:^|\n)\s*([A-D])[.)][ \t]*([\s\S]*?)(?=(?:\n\s*[A-D][.)](?:[ \t]+|[ \t]*\n|$))|$)/g;
    const choices: SATChoice[] = [];
    let firstChoiceIndex = -1;
    let match: RegExpExecArray | null;

    while ((match = choiceRegex.exec(contentArea)) !== null) {
      const label = match[1].toUpperCase() as 'A' | 'B' | 'C' | 'D';
      const rawChoiceText = match[2].replace(/\n+/g, ' ').trim();
      const choiceText = rawChoiceText || '(Formula / figure option in PDF)';
      if (choices.length === 0 && label === 'A') {
        firstChoiceIndex = match.index;
      }
      if (!choices.some((c) => c.label === label)) {
        choices.push({ label, text: choiceText });
      }
    }

    const promptBodyRaw =
      firstChoiceIndex !== -1 && choices.length >= 2
        ? contentArea.slice(0, firstChoiceIndex).trim()
        : contentArea.trim();

    // Strip standalone "Answer" header line between stem and choices / Correct Answer
    const promptBody = promptBodyRaw.replace(/(?:^|\n)\s*Answer\s*$/i, '').trim();

    const { passage, stem } = splitPassageAndStem(promptBody, section);

    const isMCQ = choices.length >= 2;
    const format: QuestionFormat = isMCQ ? 'mcq' : 'spr';

    // Extract Rationale first so SPR/MCQ answers can also be recovered from Rationale if needed
    const rationaleMatch =
      /(?:^|\n)[ \t]*(?:Rationale|Explanation)\s*:?[ \t]*\n?([\s\S]*?)(?=(?:Question\s+Difficulty\s*:|$))/i.exec(
        answerPartRaw
      );
    let rationale = rationaleMatch ? rationaleMatch[1].trim() : '';
    const trailingDiffMatch = /Question\s+Difficulty\s*:\s*(Easy|Medium|Hard)/i.exec(answerPartRaw);
    const finalDifficulty = trailingDiffMatch
      ? normalizeDifficulty(trailingDiffMatch[1])
      : difficulty;

    if (!rationale && answerPartRaw) {
      rationale = answerPartRaw
        .replace(/^ID\s*:[^\n]*\n?/i, '')
        .replace(/^(?:Correct\s+Answers?|Answer\s+Key|Acceptable\s+Answers?|Answer)\s*:?[^\n]*\n?/i, '')
        .replace(/Question\s+Difficulty\s*:[^\n]*$/i, '')
        .trim();
    }
    if (rationale) {
      rationale = rationale
        .split(/\n{2,}/)
        .map((p) => unwrapParagraph(p))
        .filter(Boolean)
        .join('\n\n');
    }

    // Extract Correct Answer (explicit line, next-line value, or Rationale fallback)
    const resolved = resolveCorrectAnswer(answerPartRaw, rationale, format);
    let correctAnswer = resolved.correctAnswer;

    if (!stem) {
      warnings.push(`Skipped block ${idx + 1} (${externalId}): could not locate question stem.`);
      return;
    }

    if (!correctAnswer) {
      if (!rationale) {
        missingKeyAndRationaleCount++;
      }
      warnings.push(
        `Question ${externalId} had no explicit "Correct Answer:" line; defaulted to "${format === 'mcq' ? 'A' : '0'}".`
      );
      correctAnswer = format === 'mcq' ? 'A' : '0';
    }

    questions.push({
      id: makeQuestionId(externalId, idx),
      externalId,
      assessment: inferredAssessment || 'SAT',
      section,
      domain,
      skill,
      difficulty: finalDifficulty,
      format,
      passage: passage || undefined,
      stem,
      choices: isMCQ ? choices.sort((a, b) => a.label.localeCompare(b.label)) : [],
      correctAnswer,
      rationale: rationale || 'No rationale provided in imported file.',
      source: 'imported',
      importedAt: nowIso,
    });
  });

  if (questions.length === 0) {
    return {
      questions: [],
      formatDetected: 'unknown',
      warnings,
      error:
        'No SAT questions could be detected. Make sure the file is an SAT Educator Suite Question Bank export (PDF, TXT, CSV, or JSON) containing Question IDs, choices (A.-D.) or Math answers, and Correct Answer lines.',
    };
  }

  if (questions.length >= 2 && missingKeyAndRationaleCount / questions.length >= 0.5) {
    warnings.unshift(
      'This file appears to have been exported without answer keys or rationales (Questions Only). In College Board SAT Suite Question Bank, check "Include Correct Answers and Explanations" before exporting so real answer keys import automatically.'
    );
  }

  return {
    questions,
    formatDetected: 'sat-suite-text',
    warnings,
  };
}

/**
 * RFC-4180 CSV parser supporting quoted multiline fields and escaped double quotes.
 */
function parseCSVRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell);
        cell = '';
      } else if (ch === '\n') {
        row.push(cell);
        if (row.some((c) => c.trim() !== '')) rows.push(row);
        row = [];
        cell = '';
      } else if (ch !== '\r') {
        cell += ch;
      }
    }
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== '')) rows.push(row);
  return rows;
}

function parseCSVQuestions(rawText: string): ParseResult {
  const rows = parseCSVRows(rawText);
  const warnings: string[] = [];
  if (rows.length < 2) {
    return {
      questions: [],
      formatDetected: 'csv',
      warnings,
      error: 'CSV file must include a header row and at least one question row.',
    };
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase());
  const findCol = (...candidates: string[]): number => {
    for (const cand of candidates) {
      const idx = headers.findIndex((h) => h === cand || h.includes(cand));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const idCol = findCol('question id', 'external_id', 'externalid', 'id');
  const sectionCol = findCol('section', 'test', 'module');
  const domainCol = findCol('domain', 'category');
  const skillCol = findCol('skill', 'subskill', 'topic');
  const diffCol = findCol('difficulty', 'level');
  const passageCol = findCol('passage', 'stimulus', 'context', 'text');
  const imageCol = findCol('image url', 'imageurl', 'image_url', 'image', 'figure', 'diagram');
  const imageAltCol = findCol('image alt', 'imagealt', 'image_alt', 'figure caption', 'caption');
  const stemCol = findCol('stem', 'question', 'prompt');
  const aCol = findCol('choice a', 'option a', 'a');
  const bCol = findCol('choice b', 'option b', 'b');
  const cCol = findCol('choice c', 'option c', 'c');
  const dCol = findCol('choice d', 'option d', 'd');
  const ansCol = findCol('correct answer', 'answer', 'correct', 'key');
  const ratCol = findCol('rationale', 'explanation', 'solution');

  if (stemCol === -1) {
    return {
      questions: [],
      formatDetected: 'csv',
      warnings,
      error: 'CSV header is missing a Question/Stem column.',
    };
  }

  const nowIso = new Date().toISOString();
  const questions: SATQuestion[] = [];

  for (let r = 1; r < rows.length; r++) {
    const cols = rows[r];
    const get = (idx: number) => (idx >= 0 && idx < cols.length ? cols[idx].trim() : '');

    const stem = get(stemCol);
    if (!stem) {
      warnings.push(`Row ${r + 1} skipped: empty question stem.`);
      continue;
    }

    const externalId = get(idCol) || `CSV${String(r).padStart(4, '0')}`;
    const rawDomain = get(domainCol);
    const section = normalizeSection(get(sectionCol), rawDomain);
    const domain = normalizeDomain(rawDomain, section);
    const skill = get(skillCol) || `${domain} Practice`;
    const difficulty = normalizeDifficulty(get(diffCol));
    const passage = get(passageCol) || undefined;
    const rawImg = get(imageCol);
    const imageUrl = rawImg ? normalizeImageField(rawImg) : undefined;
    const imageAlt = get(imageAltCol) || undefined;

    const choices: SATChoice[] = [];
    const pairs: Array<['A' | 'B' | 'C' | 'D', number]> = [
      ['A', aCol],
      ['B', bCol],
      ['C', cCol],
      ['D', dCol],
    ];
    for (const [label, colIdx] of pairs) {
      const text = get(colIdx);
      if (text) choices.push({ label, text });
    }

    const format: QuestionFormat = choices.length >= 2 ? 'mcq' : 'spr';
    let correctAnswer = get(ansCol) || (format === 'mcq' ? 'A' : '0');
    if (format === 'mcq') {
      const m = /\b([A-D])\b/i.exec(correctAnswer);
      if (m) correctAnswer = m[1].toUpperCase();
    }

    questions.push({
      id: makeQuestionId(externalId, r),
      externalId,
      assessment: 'SAT',
      section,
      domain,
      skill,
      difficulty,
      format,
      passage,
      imageUrl,
      imageAlt,
      stem,
      choices,
      correctAnswer,
      rationale: get(ratCol) || 'No rationale provided.',
      source: 'imported',
      importedAt: nowIso,
    });
  }

  return { questions, formatDetected: 'csv', warnings };
}

function parseJSONQuestions(rawText: string): ParseResult {
  const warnings: string[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      questions: [],
      formatDetected: 'json',
      warnings,
      error: 'Invalid JSON syntax. Please check the file formatting.',
    };
  }

  const rawItems: Array<Record<string, unknown>> = Array.isArray(parsed)
    ? (parsed as Array<Record<string, unknown>>)
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).questions)
      ? ((parsed as Record<string, unknown>).questions as Array<Record<string, unknown>>)
      : parsed && typeof parsed === 'object' && Array.isArray((parsed as Record<string, unknown>).items)
        ? ((parsed as Record<string, unknown>).items as Array<Record<string, unknown>>)
        : [parsed as Record<string, unknown>];

  const nowIso = new Date().toISOString();
  const questions: SATQuestion[] = [];

  rawItems.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const str = (...keys: string[]): string => {
      for (const k of keys) {
        const val = item[k];
        if (typeof val === 'string' && val.trim()) return stripHtml(val);
      }
      return '';
    };

    const externalId =
      str('externalId', 'external_id', 'questionId', 'question_id', 'id') ||
      `JSON${String(idx + 1).padStart(4, '0')}`;
    const rawDomain = str('domain', 'primary_class_cd_desc', 'category');
    const section = normalizeSection(str('section', 'test', 'module'), rawDomain);
    const domain = normalizeDomain(rawDomain, section);
    const skill = str('skill', 'skill_desc', 'topic') || `${domain} Practice`;
    const difficulty = normalizeDifficulty(str('difficulty', 'score_band_range_cd'));
    const passage = str('passage', 'stimulus', 'context') || undefined;
    const rawImg =
      typeof item.imageUrl === 'string'
        ? item.imageUrl
        : typeof item.image_url === 'string'
          ? item.image_url
          : typeof item.image === 'string'
            ? item.image
            : typeof item.figure === 'string'
              ? item.figure
              : '';
    const imageUrl = rawImg ? normalizeImageField(rawImg) : undefined;
    const imageAlt = str('imageAlt', 'image_alt', 'imageCaption', 'caption') || undefined;
    const stem = str('stem', 'question', 'prompt', 'body');

    if (!stem) {
      warnings.push(`JSON item ${idx + 1} (${externalId}) skipped: missing question stem.`);
      return;
    }

    const choices: SATChoice[] = [];
    const rawOptions = item.choices ?? item.answerOptions ?? item.options;
    const labels: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
    if (Array.isArray(rawOptions)) {
      rawOptions.forEach((opt, oIdx) => {
        if (oIdx > 3) return;
        if (typeof opt === 'string') {
          choices.push({ label: labels[oIdx], text: stripHtml(opt) });
        } else if (opt && typeof opt === 'object') {
          const rec = opt as Record<string, unknown>;
          const lbl =
            typeof rec.label === 'string' && /^[A-D]$/i.test(rec.label.trim())
              ? (rec.label.trim().toUpperCase() as 'A' | 'B' | 'C' | 'D')
              : labels[oIdx];
          const text = stripHtml(
            String(rec.text ?? rec.content ?? rec.value ?? '')
          );
          if (text) choices.push({ label: lbl, text });
        }
      });
    }

    const format: QuestionFormat = choices.length >= 2 ? 'mcq' : 'spr';
    let correctAnswer = '';
    const rawCorrect = item.correctAnswer ?? item.correct_answer ?? item.answer ?? item.keys;
    if (Array.isArray(rawCorrect)) {
      correctAnswer = rawCorrect.map((v) => String(v).trim()).join(', ');
    } else if (rawCorrect !== undefined && rawCorrect !== null) {
      correctAnswer = String(rawCorrect).trim();
    }

    if (format === 'mcq') {
      const m = /\b([A-D])\b/i.exec(correctAnswer);
      correctAnswer = m ? m[1].toUpperCase() : 'A';
    } else if (!correctAnswer) {
      correctAnswer = '0';
    }

    const rationale =
      str('rationale', 'explanation', 'solution') || 'No rationale provided.';

    questions.push({
      id: makeQuestionId(externalId, idx),
      externalId,
      assessment: str('assessment') || 'SAT',
      section,
      domain,
      skill,
      difficulty,
      format,
      passage,
      imageUrl,
      imageAlt,
      stem,
      choices,
      correctAnswer,
      rationale,
      source: 'imported',
      importedAt: nowIso,
    });
  });

  if (questions.length === 0) {
    return {
      questions: [],
      formatDetected: 'json',
      warnings,
      error: 'No valid question objects were found in the JSON payload.',
    };
  }

  return { questions, formatDetected: 'json', warnings };
}

/**
 * Normalizes an image value from CSV/JSON (accepts data:image/*, http(s)://, or raw <svg>...</svg>).
 */
export function normalizeImageField(raw: string): string | undefined {
  const trimmed = (raw || '').trim();
  if (!trimmed) return undefined;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml)/i.test(trimmed)) {
    return trimmed;
  }
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/')) {
    return trimmed;
  }
  if (trimmed.startsWith('<svg') && trimmed.endsWith('</svg>')) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(trimmed)}`;
  }
  return undefined;
}

/**
 * Main entry point: auto-detects SAT Educator Suite text/PDF, JSON, or CSV and parses into SATQuestion[].
 * Optionally merges extracted PDF figure data URLs keyed by externalId or page order.
 */
export function parseSATBankInput(
  rawInput: string,
  fileName?: string,
  extractedImages?: Record<string, string>
): ParseResult {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) {
    return {
      questions: [],
      formatDetected: 'unknown',
      warnings: [],
      error: 'Input is empty. Upload a file or paste SAT Educator Suite Question Bank text.',
    };
  }

  const lowerName = (fileName || '').toLowerCase();
  let result: ParseResult;

  // 1. JSON detection
  if (lowerName.endsWith('.json') || trimmed.startsWith('{') || trimmed.startsWith('[')) {
    result = parseJSONQuestions(trimmed);
  } else {
    // 2. CSV detection
    const firstLine = trimmed.split('\n')[0] || '';
    if (
      lowerName.endsWith('.csv') ||
      (firstLine.includes(',') &&
        /(?:question|stem)/i.test(firstLine) &&
        /(?:answer|rationale|domain)/i.test(firstLine))
    ) {
      result = parseCSVQuestions(trimmed);
    } else {
      // 3. Default: SAT Educator Suite Question Bank text / PDF extraction format
      result = parseSATSuiteText(trimmed);
    }
  }

  if (extractedImages && Object.keys(extractedImages).length > 0 && result.questions.length > 0) {
    result = {
      ...result,
      questions: result.questions.map((q) => {
        const matched =
          extractedImages[q.externalId] || extractedImages[q.externalId.toLowerCase()];
        if (matched && !q.imageUrl) {
          return {
            ...q,
            imageUrl: matched,
            imageAlt: q.imageAlt || `Figure for Question ${q.externalId}`,
          };
        }
        return q;
      }),
    };
  }

  return result;
}

export function generateSampleSuiteText(): string {
  return `Question ID 9a4c2e11
Assessment: SAT
Test: Reading and Writing
Domain: Craft and Structure
Skill: Words in Context
Difficulty: Medium

ID: 9a4c2e11
In archival photography conservation, curators must ensure that protective enclosures are chemically ______; even trace amounts of acid in paperboard sleeves can accelerate yellowing and embrittlement over decades of storage.

Which choice completes the text with the most logical and precise word or phrase?

A. inert
B. porous
C. ornate
D. volatile

ID: 9a4c2e11 Answer
Correct Answer: A
Rationale
Choice A is the best answer because it most logically completes the text's discussion of archival conservation. The second clause explains that even trace amounts of acid cause yellowing and embrittlement, which means protective enclosures must be chemically nonreactive, or "inert." Choice B is incorrect because "porous" means able to absorb liquids or gases, which would expose photographs rather than protect them. Choice C is incorrect because "ornate" refers to decoration, not chemical stability. Choice D is incorrect because "volatile" describes substances that readily evaporate or react, the opposite of what curators need.

Question ID 7f82b104
Assessment: SAT
Test: Math
Domain: Algebra
Skill: Linear functions
Difficulty: Hard

ID: 7f82b104
A research vessel begins a deep-sea mapping survey with 4,200 liters of diesel fuel and consumes fuel at a constant rate of 65 liters per hour. If the vessel must return to port with at least 950 liters of reserve fuel, what is the maximum number of complete hours the vessel can conduct the survey?

ID: 7f82b104 Answer
Correct Answer: 50
Rationale
The remaining fuel after h hours is modeled by 4,200 - 65h. Setting 4,200 - 65h >= 950 gives 3,250 >= 65h, so h <= 3,250 / 65 = 50. Therefore, the maximum number of complete hours the vessel can conduct the survey is 50.`;
}

export function generateSampleCSV(): string {
  return `Question ID,Test,Domain,Skill,Difficulty,Passage,Stem,Choice A,Choice B,Choice C,Choice D,Correct Answer,Rationale
"cb5519a2","Reading and Writing","Standard English Conventions","Boundaries","Medium","Botanist Mei-Ling Zhou cataloged over 140 alpine lichen species across the Cascade ______ her longitudinal dataset now serves as a baseline for tracking shifts in timberline ecosystems.","Which choice completes the text so that it conforms to the conventions of Standard English?","Range,","Range;","Range","Range, and while","B","Choice B is the best answer. A semicolon correctly joins two independent clauses: 'Botanist Mei-Ling Zhou cataloged...' and 'her longitudinal dataset now serves...' Choice A creates a comma splice. Choice C creates a run-on sentence. Choice D creates a fragment in the second clause."
"cb8821d4","Math","Advanced Math","Nonlinear functions","Hard","","The function f(x) = 2(x - 3)^2 - 8 defines a parabola in the xy-plane. What is the sum of the x-intercepts of the graph of y = f(x)?","2","4","6","8","C","Choice C is the best answer. Setting 2(x - 3)^2 - 8 = 0 yields (x - 3)^2 = 4, so x - 3 = 2 or x - 3 = -2, giving x = 5 and x = 1. The sum of the x-intercepts is 5 + 1 = 6. Equivalently, by symmetry about the vertex x = 3, the sum of roots is 2(3) = 6."`;
}
