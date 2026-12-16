const HEDGING_PHRASES = [
  'i guess',
  'maybe',
  'not sure',
  'idk',
  "don't know",
  'do not know',
  'kind of',
  'sort of',
  'probably',
  'um ',
  'uh ',
];

const STRUCTURE_CUES = [
  'first',
  'second',
  'because',
  'therefore',
  'for example',
  'for instance',
  'however',
  'trade-off',
  'tradeoff',
  'whereas',
  'situation',
  'task',
  'action',
  'result',
  'in practice',
  'crucially',
];

const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(n)));

/**
 * Deterministically evaluate a candidate's mock interview answer against the question rubric.
 * Returns { overall, accuracy, communication, confidence, matchedConcepts, missingConcepts, strengths, weaknesses, improvedSampleAnswer }.
 */
export function evaluateInterviewAnswer(question, rawAnswer) {
  const answer = (rawAnswer || '').trim();
  const lower = answer.toLowerCase();
  const words = answer ? answer.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const sentences = answer ? answer.split(/[.!?]+/).filter((s) => s.trim().length > 4) : [];
  const sentenceCount = sentences.length;

  const expected = question?.expectedKeywords || [];
  const matchedConcepts = expected.filter((kw) => lower.includes(kw.toLowerCase()));
  const missingConcepts = expected.filter((kw) => !lower.includes(kw.toLowerCase()));
  const keywordRatio = expected.length ? matchedConcepts.length / expected.length : 0.5;

  const structureHits = STRUCTURE_CUES.filter((cue) => lower.includes(cue)).length;
  const hedgingHits = HEDGING_PHRASES.filter((phrase) => lower.includes(phrase)).length;
  const hasMetricsOrComplexity = /(\d+%|\d+\s?(ms|s|x|k|mb|gb)|o\([^)]+\))/i.test(answer);
  const hasExample = /(for example|for instance|in my|during|e\.g\.|such as)/i.test(answer);

  // Handle very short or empty responses realistically
  if (wordCount < 8) {
    return {
      overall: 24,
      accuracy: 20,
      communication: 28,
      confidence: 24,
      matchedConcepts,
      missingConcepts,
      strengths: ['You attempted the prompt quickly—use the sample answer below as a blueprint to expand your response.'],
      weaknesses: [
        'Response is too brief to demonstrate technical depth or clear reasoning (aim for 50–140 words).',
        question?.keyPoints?.[0]
          ? `Address the core concept: ${question.keyPoints[0]}`
          : 'Include concrete definitions, trade-offs, and an example.',
      ],
      improvedSampleAnswer: question?.sampleAnswer || '',
    };
  }

  // 1. Accuracy (concept coverage + depth + technical precision)
  const lengthDepthBonus = wordCount >= 75 ? 16 : wordCount >= 40 ? 11 : 5;
  const precisionBonus = hasMetricsOrComplexity ? 8 : 0;
  const accuracy = clamp(32 + keywordRatio * 46 + lengthDepthBonus + precisionBonus - hedgingHits * 4, 28, 97);

  // 2. Communication (clarity, multi-sentence structure, transitions, examples)
  const idealLengthScore = wordCount >= 45 && wordCount <= 220 ? 22 : wordCount >= 25 ? 14 : 7;
  const sentenceScore = Math.min(18, sentenceCount * 5);
  const transitionBonus = Math.min(14, structureHits * 5);
  const exampleBonus = hasExample ? 8 : 0;
  const communication = clamp(30 + idealLengthScore + sentenceScore + transitionBonus + exampleBonus, 32, 96);

  // 3. Confidence (assertive phrasing, low hedging, complete thought)
  const completionScore = wordCount >= 55 ? 24 : wordCount >= 30 ? 16 : 8;
  const assertiveness = matchedConcepts.length >= 2 ? 16 : 8;
  const hedgePenalty = Math.min(24, hedgingHits * 8);
  const confidence = clamp(42 + completionScore + assertiveness + (hasMetricsOrComplexity ? 6 : 0) - hedgePenalty, 30, 96);

  const overall = clamp(accuracy * 0.45 + communication * 0.3 + confidence * 0.25);

  // Build tailored strengths
  const strengths = [];
  if (matchedConcepts.length >= 3) {
    strengths.push(`Strong conceptual coverage—accurately referenced ${matchedConcepts.slice(0, 4).join(', ')}.`);
  } else if (matchedConcepts.length >= 1) {
    strengths.push(`Touched on relevant core ideas (${matchedConcepts.join(', ')}).`);
  }
  if (structureHits >= 2 || sentenceCount >= 3) {
    strengths.push('Well-paced, logical flow across multiple structured sentences.');
  }
  if (hasMetricsOrComplexity || hasExample) {
    strengths.push(
      question?.mode === 'hr'
        ? 'Grounded your story with concrete examples and measurable impact.'
        : 'Backed up your explanation with practical examples or complexity/performance specifics.',
    );
  }
  if (hedgingHits === 0 && wordCount >= 35) {
    strengths.push('Direct, decisive phrasing without hesitant filler words.');
  }
  if (strengths.length === 0) {
    strengths.push('Clear initial framing of the answer.');
  }

  // Build tailored weaknesses / improvements
  const weaknesses = [];
  if (missingConcepts.length > 0 && keywordRatio < 0.75) {
    weaknesses.push(
      `Consider explicitly covering: ${missingConcepts.slice(0, 3).join(', ')} to raise technical completeness.`,
    );
  }
  if (wordCount < 40) {
    weaknesses.push('Expand your explanation slightly (target ~60–130 words) with why it matters and a trade-off.');
  }
  if (!hasExample) {
    weaknesses.push(
      question?.mode === 'hr'
        ? 'Include a concrete STAR outcome with a measurable result (metrics, time saved, or user impact).'
        : 'Add a brief real-world scenario or concrete code/architecture example to make the answer stand out.',
    );
  }
  if (hedgingHits > 0) {
    weaknesses.push('Avoid tentative phrasing ("maybe", "I guess", "not sure")—state trade-offs and assumptions decisively.');
  }
  if (weaknesses.length === 0 && question?.keyPoints?.length) {
    weaknesses.push(`To push from great to exceptional, also highlight: ${question.keyPoints[question.keyPoints.length - 1]}`);
  }

  return {
    overall,
    accuracy,
    communication,
    confidence,
    matchedConcepts,
    missingConcepts,
    strengths: strengths.slice(0, 3),
    weaknesses: weaknesses.slice(0, 3),
    improvedSampleAnswer: question?.sampleAnswer || '',
  };
}

/**
 * Aggregate per-question evaluations into an overall session score summary.
 */
export function summarizeSessionEvaluations(items) {
  const answered = items.filter((it) => !it.skipped && it.evaluation);
  if (answered.length === 0) {
    return { overall: 0, accuracy: 0, communication: 0, confidence: 0 };
  }
  const avg = (key) =>
    Math.round(answered.reduce((acc, it) => acc + (it.evaluation?.[key] || 0), 0) / answered.length);

  return {
    overall: avg('overall'),
    accuracy: avg('accuracy'),
    communication: avg('communication'),
    confidence: avg('confidence'),
  };
}
