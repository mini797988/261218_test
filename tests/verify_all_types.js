// Extract and evaluate the core logic script from index.html
const html = readFile('index.html');
const match = html.match(/<script id="fruit-core-logic">([\s\S]*?)<\/script>/);
if (!match) {
  throw new Error('Could not find <script id="fruit-core-logic"> in index.html');
}
eval(match[1]);

const { QUESTIONS, RESULTS, calculateScores, determineMbtiType, getResultByAnswers } =
  globalThis.FruitTest;

function assert(condition, message) {
  if (!condition) {
    throw new Error('Assertion failed: ' + message);
  }
}

assert(QUESTIONS.length === 10, 'Expected 10 questions, got ' + QUESTIONS.length);
QUESTIONS.forEach((q, idx) => {
  assert(q.id === idx + 1, 'Question id mismatch at ' + idx);
  assert(q.options.length === 4, 'Expected 4 options for Q' + q.id);
});

const EXPECTED_TYPES = [
  'ISTJ', 'ISFJ', 'INFJ', 'INTJ',
  'ISTP', 'ISFP', 'INFP', 'INTP',
  'ESTP', 'ESFP', 'ENFP', 'ENTP',
  'ESTJ', 'ESFJ', 'ENFJ', 'ENTJ',
];

assert(Object.keys(RESULTS).length === 16, 'Expected 16 result types');

EXPECTED_TYPES.forEach((mbti) => {
  const r = RESULTS[mbti];
  assert(r, 'Missing result for ' + mbti);
  assert(r.mbti === mbti, 'MBTI mismatch for ' + mbti);
  assert(typeof r.fruit === 'string' && r.fruit.length > 0, 'Missing fruit for ' + mbti);
  assert(typeof r.emoji === 'string' && r.emoji.length > 0, 'Missing emoji for ' + mbti);
  assert(typeof r.tagline === 'string' && r.tagline.length > 0, 'Missing tagline for ' + mbti);
  assert(typeof r.description === 'string' && r.description.length > 20, 'Missing description for ' + mbti);
  assert(Array.isArray(r.strengths) && r.strengths.length === 3, 'Expected 3 strengths for ' + mbti);
  assert(Array.isArray(r.cautions) && r.cautions.length === 3, 'Expected 3 cautions for ' + mbti);
  assert(Array.isArray(r.bestMatches) && r.bestMatches.length === 2, 'Expected 2 bestMatches for ' + mbti);
  r.bestMatches.forEach((m) => assert(Boolean(RESULTS[m]), 'Invalid bestMatch ' + m + ' for ' + mbti));
  assert(Boolean(RESULTS[r.contrastMatch]), 'Invalid contrastMatch for ' + mbti);
  assert(Array.isArray(r.hashtags) && r.hashtags.length >= 3 && r.hashtags.length <= 5, 'Expected 3-5 hashtags for ' + mbti);
});

const reached = new Set();
EXPECTED_TYPES.forEach((targetMbti) => {
  const [eOrI, sOrN, tOrF, jOrP] = targetMbti.split('');
  const answers = {};
  QUESTIONS.forEach((q) => {
    let desiredTrait;
    if (q.axis === 'EI') desiredTrait = eOrI;
    else if (q.axis === 'SN') desiredTrait = sOrN;
    else if (q.axis === 'TF') desiredTrait = tOrF;
    else desiredTrait = jOrP;

    const optionIdx = q.options.findIndex((o) => o.trait === desiredTrait);
    assert(optionIdx !== -1, 'Could not find trait ' + desiredTrait + ' in Q' + q.id);
    answers[q.id] = optionIdx;
  });

  const { mbti, result } = getResultByAnswers(QUESTIONS, answers, RESULTS);
  assert(mbti === targetMbti, 'Expected ' + targetMbti + ', got ' + mbti);
  assert(result && result.mbti === targetMbti, 'Result lookup failed for ' + targetMbti);
  reached.add(mbti);
});

assert(reached.size === 16, 'Expected all 16 types reachable, got ' + reached.size);

// Prompt tie-breaker example: E2/I1, S1/N2, T0/F2, J1/P1 -> ENFP
const exampleAnswers = {
  1: 0, 2: 0, 3: 1,
  4: 0, 5: 1, 6: 1,
  7: 1, 8: 1,
  9: 0, 10: 1,
};
const exampleOut = getResultByAnswers(QUESTIONS, exampleAnswers, RESULTS);
assert(exampleOut.mbti === 'ENFP', 'Expected ENFP for tie-breaker example, got ' + exampleOut.mbti);

// Answer modification check
const modifiedAnswers = Object.assign({}, exampleAnswers, { 1: 1, 2: 1 });
const modifiedOut = getResultByAnswers(QUESTIONS, modifiedAnswers, RESULTS);
assert(modifiedOut.mbti === 'INFP', 'Expected INFP after modifying answers, got ' + modifiedOut.mbti);

print('ALL_TESTS_PASSED: Verified index.html 10 questions, 16 fruit types, reachability, tie-breaker (ENFP), and answer updates.');
