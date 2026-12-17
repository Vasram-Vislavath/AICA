export interface SubjectCategory {
  id: string;
  name: string;
  description: string;
  topics: string[];
}

export const SUBJECT_CATEGORIES: SubjectCategory[] = [
  {
    id: 'cs',
    name: 'Computer Science',
    description: 'Core programming, systems, databases, and software architecture.',
    topics: [
      'Programming fundamentals',
      'Python',
      'C',
      'C++',
      'Java',
      'Data structures',
      'Algorithms',
      'Operating systems',
      'DBMS',
      'Computer networks',
      'Computer organisation',
      'Digital logic',
      'Software engineering',
      'Cloud computing',
      'Cybersecurity',
    ],
  },
  {
    id: 'ai-ds',
    name: 'Artificial Intelligence & Data Science',
    description: 'From foundational machine learning to modern LLMs, RAG, and AI agents.',
    topics: [
      'Artificial intelligence',
      'Machine learning',
      'Deep learning',
      'Generative AI',
      'Large language models',
      'Natural language processing',
      'Computer vision',
      'Data science',
      'Data analytics',
      'Prompt engineering',
      'AI agents',
      'RAG',
      'AI evaluation',
      'AI quality engineering',
      'MLOps',
    ],
  },
  {
    id: 'math',
    name: 'Mathematics',
    description: 'Intuitive foundations, equations, proofs, and interactive visualizations.',
    topics: [
      'Basic mathematics',
      'Algebra',
      'Linear algebra',
      'Calculus',
      'Probability',
      'Statistics',
      'Discrete mathematics',
      'Optimisation',
      'Numerical methods',
    ],
  },
  {
    id: 'ece',
    name: 'Electronics & Communication Engineering',
    description: 'Circuits, signals, digital electronics, embedded systems, and VLSI.',
    topics: [
      'Basic electronics',
      'Electronic devices',
      'Network theory',
      'Analog circuits',
      'Digital electronics',
      'Signals and systems',
      'Control systems',
      'Communication systems',
      'Electromagnetic theory',
      'Microprocessors',
      'Microcontrollers',
      'Embedded systems',
      'VLSI',
      'Internet of Things',
    ],
  },
  {
    id: 'aptitude',
    name: 'Aptitude & Reasoning',
    description: 'Problem-solving speed, analytical thinking, and data interpretation.',
    topics: [
      'Quantitative aptitude',
      'Verbal aptitude',
      'Analytical aptitude',
      'Logical reasoning',
      'Data interpretation',
    ],
  },
  {
    id: 'general',
    name: 'General Learning',
    description: 'Natural sciences, economics, business, and everyday concepts.',
    topics: [
      'Physics',
      'Chemistry',
      'Biology',
      'Economics',
      'Business fundamentals',
      'English communication',
      'General science',
      'Everyday concepts',
    ],
  },
];

export const HERO_SUGGESTED_CONCEPTS = [
  'What is artificial intelligence?',
  'Explain probability',
  'How does electricity work?',
  'What is an API?',
  'Explain machine learning',
  'What is a database?',
];

export const INTERVIEW_ROLES = [
  'AI Engineer',
  'Machine Learning Engineer',
  'AI Quality Engineer',
  'Data Scientist',
  'Data Analyst',
  'Python Developer',
  'Software Engineer',
  'ECE Engineer',
  'Embedded Systems Engineer',
] as const;

export interface ExamTrack {
  id: string;
  name: string;
  fullName: string;
  description: string;
  subjects: string[];
  formulaSheet: Array<{ topic: string; formulaLatex: string; note: string }>;
}

export const EXAM_TRACKS: ExamTrack[] = [
  {
    id: 'gate-cs',
    name: 'GATE CS',
    fullName: 'GATE Computer Science & Information Technology',
    description: 'Algorithms, Data Structures, OS, DBMS, Computer Networks, TOC, and Digital Logic.',
    subjects: ['Algorithms', 'Data structures', 'Operating systems', 'DBMS', 'Computer networks', 'Discrete mathematics'],
    formulaSheet: [
      { topic: 'Binary Search Complexity', formulaLatex: 'T(n) = T(n/2) + O(1) \\implies O(\\log_2 n)', note: 'Halves search space each step.' },
      { topic: 'Effective Memory Access Time (TLB)', formulaLatex: '\\text{EMAT} = h(c + m) + (1 - h)(c + 2m)', note: '$h$ = TLB hit ratio, $c$ = TLB lookup, $m$ = main memory access.' },
      { topic: 'TCP Throughput Bound', formulaLatex: '\\text{Max Rate} \\le \\frac{\\text{Window Size}}{\\text{RTT}}', note: 'Limited by receiver/congestion window.' },
    ],
  },
  {
    id: 'gate-da',
    name: 'GATE DA',
    fullName: 'GATE Data Science & Artificial Intelligence',
    description: 'Probability & Statistics, Linear Algebra, Calculus, Machine Learning, AI Search, and Python.',
    subjects: ['Probability', 'Linear algebra', 'Calculus', 'Machine learning', 'Artificial intelligence', 'Python'],
    formulaSheet: [
      { topic: "Bayes' Theorem", formulaLatex: 'P(A|B) = \\frac{P(B|A)\\,P(A)}{P(B)}', note: 'Posterior = $\\frac{\\text{Likelihood} \\times \\text{Prior}}{\\text{Evidence}}$.' },
      { topic: 'Gradient Descent Update', formulaLatex: '\\theta_{t+1} = \\theta_t - \\eta \\nabla_{\\theta} L(\\theta_t)', note: '$\\eta$ is the learning rate.' },
      { topic: 'Variance Identity', formulaLatex: '\\text{Var}(X) = E[X^2] - (E[X])^2', note: 'Always non-negative ($\\text{Var}(X) \\ge 0$).' },
    ],
  },
  {
    id: 'gate-ece',
    name: 'GATE ECE',
    fullName: 'GATE Electronics & Communication Engineering',
    description: 'Network Theory, Signals & Systems, Analog & Digital Circuits, Control & Communication Systems.',
    subjects: ['Network theory', 'Signals and systems', 'Digital electronics', 'Analog circuits', 'Control systems', 'Communication systems'],
    formulaSheet: [
      { topic: "Ohm's Law & Power", formulaLatex: 'V = I R, \\quad P = V I = I^2 R = \\frac{V^2}{R}', note: 'Applies to linear ohmic resistors.' },
      { topic: 'Nyquist Sampling Rate', formulaLatex: 'f_s \\ge 2 f_{\\max}', note: 'Minimum sampling rate $f_s$ to avoid aliasing.' },
      { topic: 'Shannon Channel Capacity', formulaLatex: 'C = B \\log_2\\left(1 + \\frac{S}{N}\\right)', note: 'Maximum error-free bit rate in bits/sec for bandwidth $B$ and SNR $\\frac{S}{N}$.' },
    ],
  },
  {
    id: 'aptitude-eng',
    name: 'Engineering Aptitude',
    fullName: 'General Engineering Aptitude & Reasoning',
    description: 'Quantitative aptitude, probability, percentages, logical reasoning, and verbal clarity.',
    subjects: ['Quantitative aptitude', 'Logical reasoning', 'Data interpretation', 'Verbal aptitude'],
    formulaSheet: [
      { topic: 'Compound Growth', formulaLatex: 'A = P\\left(1 + \\frac{r}{100}\\right)^n', note: 'Used in interest & population problems.' },
      { topic: 'Permutations & Combinations', formulaLatex: '^nP_r = \\frac{n!}{(n-r)!}, \\quad ^nC_r = \\frac{n!}{r!(n-r)!}', note: 'Order matters for $^nP_r$, not for $^nC_r$.' },
    ],
  },
];

export interface CodingExercise {
  id: string;
  title: string;
  language: 'javascript' | 'python';
  difficulty: 'Beginner' | 'Intermediate';
  category: string;
  description: string;
  starterCode: string;
  expectedOutput: string;
  testCases: Array<{ input: string; expected: string }>;
  solutionCode: string;
  hint: string;
}

export const CODING_EXERCISES: CodingExercise[] = [
  {
    id: 'js-moving-avg',
    title: 'Simple Moving Average (AI Signal Smoothing)',
    language: 'javascript',
    difficulty: 'Beginner',
    category: 'AI & Data Engineering',
    description: 'Write a function solve(nums, k) that returns an array of averages of every contiguous window of size k.',
    starterCode: `function solve(nums, k) {\n  const result = [];\n  for (let i = 0; i <= nums.length - k; i++) {\n    let sum = 0;\n    for (let j = i; j < i + k; j++) {\n      sum += nums[j];\n    }\n    result.push(Number((sum / k).toFixed(2)));\n  }\n  return result;\n}\n\nconsole.log(JSON.stringify(solve([2, 4, 6, 8, 10], 3)));`,
    expectedOutput: '[4,6,8]',
    testCases: [
      { input: 'solve([2, 4, 6, 8, 10], 3)', expected: '[4,6,8]' },
      { input: 'solve([1, 3, 5], 2)', expected: '[2,4]' },
    ],
    solutionCode: `function solve(nums, k) {\n  const result = [];\n  let windowSum = 0;\n  for (let i = 0; i < nums.length; i++) {\n    windowSum += nums[i];\n    if (i >= k - 1) {\n      result.push(Number((windowSum / k).toFixed(2)));\n      windowSum -= nums[i - k + 1];\n    }\n  }\n  return result;\n}`,
    hint: 'Use a sliding window sum so you do not re-add overlapping elements.',
  },
  {
    id: 'js-cosine-sim',
    title: 'Dot Product & Cosine Similarity (Embeddings)',
    language: 'javascript',
    difficulty: 'Intermediate',
    category: 'AI Engineering',
    description: 'Compute cosine similarity between two numeric embedding vectors a and b, rounded to 3 decimals.',
    starterCode: `function cosineSimilarity(a, b) {\n  let dot = 0, normA = 0, normB = 0;\n  for (let i = 0; i < a.length; i++) {\n    dot += a[i] * b[i];\n    normA += a[i] * a[i];\n    normB += b[i] * b[i];\n  }\n  return Number((dot / (Math.sqrt(normA) * Math.sqrt(normB))).toFixed(3));\n}\n\nconsole.log(cosineSimilarity([1, 2, 3], [2, 4, 6]));`,
    expectedOutput: '1',
    testCases: [
      { input: 'cosineSimilarity([1, 2, 3], [2, 4, 6])', expected: '1' },
      { input: 'cosineSimilarity([1, 0], [0, 1])', expected: '0' },
    ],
    solutionCode: `function cosineSimilarity(a, b) {\n  let dot = 0, normA = 0, normB = 0;\n  for (let i = 0; i < a.length; i++) {\n    dot += a[i] * b[i];\n    normA += a[i] * a[i];\n    normB += b[i] * b[i];\n  }\n  const denom = Math.sqrt(normA) * Math.sqrt(normB);\n  return denom === 0 ? 0 : Number((dot / denom).toFixed(3));\n}`,
    hint: 'Parallel vectors have cosine similarity 1; perpendicular vectors have 0.',
  },
  {
    id: 'py-relu-layer',
    title: 'Python: Neuron Activation with ReLU',
    language: 'python',
    difficulty: 'Beginner',
    category: 'Neural Networks',
    description: 'Implement a Python function that computes weighted sum w*x + bias and applies ReLU activation.',
    starterCode: `def neuron_output(inputs, weights, bias):\n    total = bias\n    for x, w in zip(inputs, weights):\n        total += x * w\n    return max(0.0, total)\n\nprint(neuron_output([2.0, -1.0], [1.5, 3.0], 0.5))`,
    expectedOutput: '0.5',
    testCases: [
      { input: 'neuron_output([2.0, -1.0], [1.5, 3.0], 0.5)', expected: '0.5' },
      { input: 'neuron_output([1.0, 1.0], [-2.0, -1.0], 0.0)', expected: '0.0' },
    ],
    solutionCode: `def neuron_output(inputs, weights, bias):\n    total = sum(x * w for x, w in zip(inputs, weights)) + bias\n    return max(0.0, total)`,
    hint: 'ReLU turns any negative weighted sum into 0.0.',
  },
  {
    id: 'js-binary-search',
    title: 'Binary Search in Sorted Array',
    language: 'javascript',
    difficulty: 'Beginner',
    category: 'Algorithms',
    description: 'Return the index of target inside a sorted array nums, or -1 if missing.',
    starterCode: `function binarySearch(nums, target) {\n  let low = 0;\n  let high = nums.length - 1;\n  while (low <= high) {\n    const mid = Math.floor((low + high) / 2);\n    if (nums[mid] === target) return mid;\n    if (nums[mid] < target) low = mid + 1;\n    else high = mid - 1;\n  }\n  return -1;\n}\n\nconsole.log(binarySearch([3, 7, 11, 18, 25], 18));`,
    expectedOutput: '3',
    testCases: [
      { input: 'binarySearch([3, 7, 11, 18, 25], 18)', expected: '3' },
      { input: 'binarySearch([3, 7, 11, 18, 25], 10)', expected: '-1' },
    ],
    solutionCode: `function binarySearch(nums, target) {\n  let low = 0, high = nums.length - 1;\n  while (low <= high) {\n    const mid = Math.floor((low + high) / 2);\n    if (nums[mid] === target) return mid;\n    if (nums[mid] < target) low = mid + 1;\n    else high = mid - 1;\n  }\n  return -1;\n}`,
    hint: 'Compare target against nums[mid] and discard half the array each iteration.',
  },
];

export const LEARNING_PATH_PRESETS = [
  {
    id: 'ai-engineer',
    targetRole: 'AI Engineer',
    goal: 'Master foundations of Python, probability, machine learning, LLMs, and RAG systems',
    subjects: ['Python', 'Probability', 'Linear algebra', 'Machine learning', 'Large language models', 'RAG'],
  },
  {
    id: 'ai-quality',
    targetRole: 'AI Quality Engineer',
    goal: 'Learn AI evaluation, prompt robustness, testing automation, and failure analysis',
    subjects: ['AI evaluation', 'AI quality engineering', 'Prompt engineering', 'Python', 'Statistics'],
  },
  {
    id: 'python-beginner',
    targetRole: 'Python Beginner',
    goal: 'Build strong programming intuition from variables and functions to data structures',
    subjects: ['Programming fundamentals', 'Python', 'Data structures', 'Algorithms'],
  },
  {
    id: 'gate-da',
    targetRole: 'GATE DA Preparation',
    goal: 'Prepare conceptually for GATE Data Science & AI with math, ML, and DBMS',
    subjects: ['Probability', 'Linear algebra', 'Calculus', 'Machine learning', 'DBMS', 'Python'],
  },
  {
    id: 'gate-cs',
    targetRole: 'GATE CS Preparation',
    goal: 'Build deep fundamentals in Algorithms, OS, DBMS, Computer Networks, and Digital Logic',
    subjects: ['Algorithms', 'Operating systems', 'DBMS', 'Computer networks', 'Digital logic'],
  },
  {
    id: 'gate-ece',
    targetRole: 'GATE ECE Preparation',
    goal: 'Master Network Theory, Signals & Systems, Digital Electronics, and Communication Systems',
    subjects: ['Network theory', 'Signals and systems', 'Digital electronics', 'Communication systems'],
  },
  {
    id: 'embedded',
    targetRole: 'Embedded Systems Engineer',
    goal: 'Understand C programming, microcontrollers, digital logic, and IoT interfacing',
    subjects: ['C', 'Digital electronics', 'Microcontrollers', 'Embedded systems', 'Internet of Things'],
  },
];
