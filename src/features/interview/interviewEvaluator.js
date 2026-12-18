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

const DEPTH_CUES = [
  'complexity',
  'memory',
  'latency',
  'throughput',
  'scalab',
  'trade-off',
  'tradeoff',
  'edge case',
  'under the hood',
  'invariant',
  'concurrency',
  'atomic',
  'bottleneck',
  'architecture',
  'benchmark',
  'ownership',
  'postmortem',
  'metrics',
];

const clamp = (n, min = 0, max = 100) => Math.max(min, Math.min(max, Math.round(n)));

/**
 * Deterministically evaluate a candidate's mock interview answer against the question rubric.
 * Returns { overall, accuracy, technicalKnowledge, communication, matchedConcepts, missingConcepts, strengths, weaknesses, suggestions, improvedSampleAnswer }.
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
  const depthHits = DEPTH_CUES.filter((cue) => lower.includes(cue)).length;
  const hedgingHits = HEDGING_PHRASES.filter((phrase) => lower.includes(phrase)).length;
  const hasMetricsOrComplexity = /(\d+%|\d+\s?(ms|s|x|k|mb|gb)|o\([^)]+\))/i.test(answer);
  const hasExample = /(for example|for instance|in my|during|e\.g\.|such as)/i.test(answer);

  // Handle very short or empty responses realistically
  if (wordCount < 8) {
    return {
      overall: 24,
      accuracy: 22,
      technicalKnowledge: 20,
      communication: 28,
      matchedConcepts,
      missingConcepts,
      strengths: ['Attempted the prompt directly without leaving it blank.'],
      weaknesses: [
        'Response is too brief to demonstrate conceptual depth or reasoning.',
        question?.keyPoints?.[0]
          ? `Missed core point: ${question.keyPoints[0]}`
          : 'Missing core definitions, trade-offs, and a supporting example.',
      ],
      suggestions: [
        'Aim for 55–140 words covering the core mechanism, why it matters, and one concrete example.',
        missingConcepts.length
          ? `Incorporate key terms such as: ${missingConcepts.slice(0, 4).join(', ')}.`
          : 'Use the Ideal Sample Answer below as a structural blueprint and rewrite in your own words.',
      ],
      improvedSampleAnswer: question?.sampleAnswer || '',
    };
  }

  // 1. Accuracy (factual precision & alignment with expected concepts)
  const lengthDepthBonus = wordCount >= 75 ? 14 : wordCount >= 40 ? 10 : 5;
  const precisionBonus = hasMetricsOrComplexity ? 8 : 0;
  const accuracy = clamp(34 + keywordRatio * 46 + lengthDepthBonus + precisionBonus - hedgingHits * 4, 28, 97);

  // 2. Technical Knowledge (conceptual depth, internals, trade-offs, complexity/metrics)
  const conceptMastery = keywordRatio * 38;
  const depthSignal = Math.min(18, depthHits * 6) + (hasMetricsOrComplexity ? 10 : 0);
  const substanceBonus = wordCount >= 65 ? 16 : wordCount >= 35 ? 10 : 4;
  const technicalKnowledge = clamp(
    28 + conceptMastery + depthSignal + substanceBonus - hedgingHits * 3,
    26,
    97,
  );

  // 3. Communication (clarity, multi-sentence structure, transitions, examples, decisive tone)
  const idealLengthScore = wordCount >= 45 && wordCount <= 220 ? 22 : wordCount >= 25 ? 14 : 7;
  const sentenceScore = Math.min(18, sentenceCount * 5);
  const transitionBonus = Math.min(14, structureHits * 5);
  const exampleBonus = hasExample ? 8 : 0;
  const hedgePenalty = Math.min(16, hedgingHits * 6);
  const communication = clamp(
    30 + idealLengthScore + sentenceScore + transitionBonus + exampleBonus - hedgePenalty,
    30,
    96,
  );

  const overall = clamp(accuracy * 0.38 + technicalKnowledge * 0.34 + communication * 0.28);

  // Strengths
  const strengths = [];
  if (matchedConcepts.length >= 3) {
    strengths.push(`Strong conceptual accuracy—referenced ${matchedConcepts.slice(0, 4).join(', ')}.`);
  } else if (matchedConcepts.length >= 1) {
    strengths.push(`Addressed relevant fundamentals (${matchedConcepts.join(', ')}).`);
  }
  if (depthHits >= 1 || hasMetricsOrComplexity) {
    strengths.push(
      question?.mode === 'hr'
        ? 'Quantified outcomes and demonstrated practical engineering ownership.'
        : 'Demonstrated solid technical depth with complexity, trade-offs, or system internals.',
    );
  }
  if (structureHits >= 2 || sentenceCount >= 3) {
    strengths.push('Clear, structured multi-sentence explanation that is easy to follow.');
  }
  if (hedgingHits === 0 && wordCount >= 35) {
    strengths.push('Confident, direct phrasing without hesitant filler words.');
  }
  if (strengths.length === 0) {
    strengths.push('Provided a clear initial framing of the topic.');
  }

  // Weaknesses
  const weaknesses = [];
  if (missingConcepts.length > 0 && keywordRatio < 0.75) {
    weaknesses.push(
      `Omitted several high-signal concepts: ${missingConcepts.slice(0, 3).join(', ')}.`,
    );
  }
  if (wordCount < 40) {
    weaknesses.push('Answer is a bit thin on depth and leaves important edge cases unexplored.');
  }
  if (!hasExample) {
    weaknesses.push(
      question?.mode === 'hr'
        ? 'Lacks a concrete STAR example with measurable team or user impact.'
        : 'Missing a concrete real-world scenario, code pattern, or production example.',
    );
  }
  if (hedgingHits > 0) {
    weaknesses.push('Contains uncertain filler phrasing ("maybe", "I guess", "not sure").');
  }
  if (weaknesses.length === 0 && question?.keyPoints?.length) {
    weaknesses.push(`Minor nuance left out: ${question.keyPoints[question.keyPoints.length - 1]}`);
  }

  // Actionable Suggestions for Improvement
  const suggestions = [];
  if (missingConcepts.length > 0) {
    suggestions.push(
      `Explicitly weave in ${missingConcepts.slice(0, 3).join(', ')} to tighten technical precision.`,
    );
  }
  if (!hasMetricsOrComplexity) {
    suggestions.push(
      question?.mode === 'hr'
        ? 'Quantify the Result step in your STAR story (e.g., latency reduced, % saved, or users impacted).'
        : 'State time/space complexity, memory impact, or latency trade-offs to signal senior-level depth.',
    );
  }
  if (!hasExample || structureHits < 2) {
    suggestions.push(
      question?.mode === 'hr'
        ? 'Use clear Situation → Task → Action → Result transitions so interviewers can track your ownership.'
        : 'Anchor your definition with a concise "In practice, for example..." production use case.',
    );
  }
  if (hedgingHits > 0 || wordCount < 45) {
    suggestions.push(
      'Replace tentative qualifiers with crisp, decisive statements and expand to ~65–130 words.',
    );
  }
  if (suggestions.length === 0) {
    suggestions.push('Compare your phrasing against the ideal sample answer below to sharpen conciseness.');
  }

  return {
    overall,
    accuracy,
    technicalKnowledge,
    communication,
    matchedConcepts,
    missingConcepts,
    strengths: strengths.slice(0, 3),
    weaknesses: weaknesses.slice(0, 3),
    suggestions: suggestions.slice(0, 3),
    improvedSampleAnswer: question?.sampleAnswer || '',
  };
}

/**
 * Aggregate per-question evaluations into an overall session score summary.
 */
export function summarizeSessionEvaluations(items) {
  const answered = items.filter((it) => !it.skipped && it.evaluation);
  if (answered.length === 0) {
    return { overall: 0, accuracy: 0, technicalKnowledge: 0, completeness: 0, communication: 0 };
  }
  const avg = (picker) =>
    Math.round(answered.reduce((acc, it) => acc + (picker(it.evaluation) || 0), 0) / answered.length);

  const accuracy = avg((e) => e.accuracy);
  const technicalKnowledge = avg((e) => e.technicalKnowledge ?? e.confidence);
  const completeness = avg((e) => e.completeness ?? e.technicalKnowledge ?? e.confidence);
  const communication = avg((e) => e.communication);
  const overall = Math.round(accuracy * 0.4 + technicalKnowledge * 0.3 + completeness * 0.2 + communication * 0.1);

  return {
    overall,
    accuracy,
    technicalKnowledge,
    completeness,
    communication,
  };
}
