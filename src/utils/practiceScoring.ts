import { PracticeQuestion } from '../types/aica';

export type SubmittedAnswer = string | string[] | number | boolean | null | undefined;

export interface QuestionEvaluation {
  questionId: string;
  isCorrect: boolean;
  isGradable: boolean;
  feedback: string;
}

export function evaluatePracticeAnswer(
  question: PracticeQuestion,
  answer: SubmittedAnswer
): QuestionEvaluation {
  if (answer === null || answer === undefined || (typeof answer === 'string' && answer.trim() === '')) {
    return {
      questionId: question.id,
      isCorrect: false,
      isGradable: true,
      feedback: 'No answer provided.',
    };
  }

  switch (question.type) {
    case 'mcq':
    case 'scenario': {
      const normalizedUser = String(answer).trim().toLowerCase();
      const normalizedExpected = String(question.correctAnswer).trim().toLowerCase();
      const ok = normalizedUser === normalizedExpected;
      return {
        questionId: question.id,
        isCorrect: ok,
        isGradable: true,
        feedback: ok ? 'Correct choice.' : `Expected: ${String(question.correctAnswer)}`,
      };
    }

    case 'true_false': {
      const boolUser =
        typeof answer === 'boolean'
          ? answer
          : String(answer).trim().toLowerCase() === 'true';
      const boolExpected =
        typeof question.correctAnswer === 'boolean'
          ? question.correctAnswer
          : String(question.correctAnswer).trim().toLowerCase() === 'true';
      const ok = boolUser === boolExpected;
      return {
        questionId: question.id,
        isCorrect: ok,
        isGradable: true,
        feedback: ok ? 'Correct.' : `The statement is ${boolExpected ? 'True' : 'False'}.`,
      };
    }

    case 'msq': {
      const userArr = Array.isArray(answer)
        ? [...new Set(answer.map((s) => String(s).trim().toLowerCase()))].sort()
        : typeof answer === 'string' && answer.trim()
          ? [...new Set(answer.split('|').map((s) => s.trim().toLowerCase()).filter(Boolean))].sort()
          : [];
      const rawExpected = Array.isArray(question.correctAnswer)
        ? question.correctAnswer
        : String(question.correctAnswer).split('|');
      const expectedArr = [...new Set(rawExpected.map((s) => String(s).trim().toLowerCase()).filter(Boolean))].sort();
      const ok =
        userArr.length === expectedArr.length &&
        userArr.length > 0 &&
        userArr.every((val, idx) => val === expectedArr[idx]);
      return {
        questionId: question.id,
        isCorrect: ok,
        isGradable: true,
        feedback: ok
          ? 'All selected options match the exact answer set.'
          : 'Multiple-select requires selecting every correct option and no incorrect ones.',
      };
    }

    case 'numerical': {
      const parsedUser = typeof answer === 'number' ? answer : Number(String(answer).trim());
      const expectedNum = Number(question.correctAnswer);
      const tolerance = question.tolerance ?? 0.05;
      if (Number.isNaN(parsedUser) || Number.isNaN(expectedNum)) {
        return {
          questionId: question.id,
          isCorrect: false,
          isGradable: true,
          feedback: 'Enter a valid numeric value.',
        };
      }
      const ok = Math.abs(parsedUser - expectedNum) <= tolerance;
      return {
        questionId: question.id,
        isCorrect: ok,
        isGradable: true,
        feedback: ok
          ? `Within tolerance (${expectedNum} ± ${tolerance}).`
          : `Expected ${expectedNum} (±${tolerance}).`,
      };
    }

    case 'fill_blank': {
      const userText = String(answer).trim().toLowerCase().replace(/\s+/g, ' ');
      const expectedText = String(question.correctAnswer).trim().toLowerCase().replace(/\s+/g, ' ');
      const ok = userText === expectedText;
      return {
        questionId: question.id,
        isCorrect: ok,
        isGradable: true,
        feedback: ok ? 'Exact match.' : `Expected: ${String(question.correctAnswer)}`,
      };
    }

    case 'short_conceptual':
    case 'coding': {
      const userText = String(answer).trim().toLowerCase();
      const keywords = String(question.correctAnswer)
        .toLowerCase()
        .split(/[\s,;]+/)
        .filter((w) => w.length > 3);
      const matched = keywords.filter((kw) => userText.includes(kw));
      const ratio = keywords.length > 0 ? matched.length / keywords.length : 0;
      const ok = ratio >= 0.45 || userText.length >= 25 && ratio >= 0.25;
      return {
        questionId: question.id,
        isCorrect: ok,
        isGradable: false,
        feedback: ok
          ? 'Covers key concepts. Compare with the model explanation below.'
          : 'Compare your explanation with the model solution and retry.',
      };
    }
  }
}

export interface PracticeSummary {
  total: number;
  correct: number;
  accuracyPercent: number;
  weakTopics: string[];
  incorrectIds: string[];
}

export function summarizePracticeResults(
  questions: PracticeQuestion[],
  evaluations: QuestionEvaluation[]
): PracticeSummary {
  const total = questions.length;
  const correct = evaluations.filter((e) => e.isCorrect).length;
  const accuracyPercent = total > 0 ? Math.round((correct / total) * 100) : 0;
  const weakTopicSet = new Set<string>();
  const incorrectIds: string[] = [];

  for (const ev of evaluations) {
    if (!ev.isCorrect) {
      incorrectIds.push(ev.questionId);
      const q = questions.find((item) => item.id === ev.questionId);
      if (q?.topic) weakTopicSet.add(q.topic);
    }
  }

  return {
    total,
    correct,
    accuracyPercent,
    weakTopics: Array.from(weakTopicSet),
    incorrectIds,
  };
}
