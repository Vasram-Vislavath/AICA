import type { CodingIntent } from '../types/aica';

export function detectCodingIntent(
  prompt: string,
  explicitIntent: CodingIntent = 'auto'
): Exclude<CodingIntent, 'auto'> {
  if (explicitIntent !== 'auto') return explicitIntent;
  const lower = prompt.trim().toLowerCase();

  if (/\b(debug|fix|error|bug|exception|traceback|not working|why does this fail|syntaxerror|typeerror)\b/.test(lower)) {
    return 'debug';
  }
  if (/\b(optimi[sz]e|faster|time complexity|space complexity|reduce complexity|improve performance|refactor)\b/.test(lower)) {
    return 'optimize';
  }
  if (/\b(what is the output|predict output|trace output|what will this print|output of)\b/.test(lower)) {
    return 'output';
  }
  if (/\b(algorithm|approach|pseudocode|step by step logic|how does the algorithm)\b/.test(lower)) {
    return 'algorithm';
  }
  if (/\b(learn|teach me|conceptual|from scratch|what are|how do .* work in python|what is a)\b/.test(lower)) {
    return 'learn_concept';
  }
  if (/\b(explain|line by line|what does this code do|how does this work|walk me through)\b/.test(lower)) {
    return 'explain';
  }
  if (/\b(only code|just the code|write a|code for|implement|function to|program to|script for|snippet)\b/.test(lower)) {
    return 'code_only';
  }
  return 'explain';
}

export function getIntentLabel(intent: CodingIntent): string {
  switch (intent) {
    case 'code_only':
      return 'Code Only';
    case 'explain':
      return 'Explain Code';
    case 'debug':
      return 'Debug & Fix';
    case 'algorithm':
      return 'Algorithm & Logic';
    case 'output':
      return 'Trace Output';
    case 'optimize':
      return 'Optimize';
    case 'learn_concept':
      return 'Learn Concept (5-Phase)';
    case 'auto':
    default:
      return 'Auto Detect';
  }
}

export function addLineNumbers(code: string): Array<{ line: number; text: string }> {
  const normalized = (code || '').replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  return lines.map((text, idx) => ({ line: idx + 1, text }));
}
