export type NavRoute =
  | 'home'
  | 'dashboard'
  | 'learn'
  | 'subjects'
  | 'bomma'
  | 'practice'
  | 'interview'
  | 'exams'
  | 'visual-lab'
  | 'coding-lab'
  | 'flashcards'
  | 'revision'
  | 'notes'
  | 'bookmarks'
  | 'history'
  | 'progress'
  | 'learning-paths'
  | 'settings'
  | 'about'
  | 'privacy'
  | 'terms';

export type LearningLevel =
  | 'Absolute beginner'
  | 'Beginner'
  | 'Intermediate'
  | 'Advanced';

export type LearningPurpose =
  | 'General understanding'
  | 'Academic studies'
  | 'Competitive examination'
  | 'Interview preparation'
  | 'Practical implementation'
  | 'Quick revision';

export type ExplanationLanguage =
  | 'Simple English'
  | 'Telugu'
  | 'English with occasional Telugu explanations';

export type ExplanationDepth =
  | 'Quick explanation'
  | 'Standard explanation'
  | 'Deep conceptual explanation';

export type ThemeMode = 'dark' | 'light' | 'warm' | 'system';

export type ArticleDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface EducationalArticle {
  id: string;
  title: string;
  publisher: string;
  domain: string;
  description: string;
  whatYouWillLearn: string;
  difficulty: ArticleDifficulty;
  url: string;
  verified: boolean;
}

export type StudyMusicMood =
  | 'Deep Focus'
  | 'Concentration'
  | 'Relaxation'
  | 'Calm'
  | 'Energetic'
  | 'Motivational'
  | 'Happy'
  | 'Stress Relief'
  | 'Lo-fi'
  | 'Instrumental'
  | 'Classical'
  | 'Piano'
  | 'Rain Sounds'
  | 'Nature Sounds'
  | 'Ambient Music'
  | 'White Noise'
  | 'Brown Noise'
  | 'Meditation';

export type StudyMusicLanguage =
  | 'Telugu'
  | 'English'
  | 'Hindi'
  | 'Tamil'
  | 'Kannada'
  | 'Malayalam'
  | 'Other languages'
  | 'Instrumental / No Lyrics'
  | 'Any Language';

export interface StudyMusicTrack {
  id: string;
  kind: 'video' | 'playlist';
  youtubeId: string;
  title: string;
  channelTitle: string;
  mood: StudyMusicMood | string;
  language: StudyMusicLanguage | string;
  durationLabel?: string;
  thumbnailUrl: string;
  youtubeUrl: string;
  source: 'youtube_api' | 'curated' | 'custom_url';
}

export type BommaMood =
  | 'greeting'
  | 'listening'
  | 'thinking'
  | 'explaining'
  | 'celebrating'
  | 'encouraging'
  | 'idle';

export type QuestionType =
  | 'mcq'
  | 'msq'
  | 'numerical'
  | 'true_false'
  | 'fill_blank'
  | 'short_conceptual'
  | 'scenario'
  | 'coding';

export interface PracticeQuestion {
  id: string;
  type: QuestionType;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  topic: string;
  question: string;
  options?: string[];
  correctAnswer: string | string[] | number | boolean;
  tolerance?: number;
  hint: string;
  explanation: string;
  incorrectReasons?: string[];
  sourceLabel?:
    | 'Verified PYQ'
    | 'AI-Generated Practice'
    | 'Exam-style Practice Question — AI Generated'
    | 'Curated AICA Practice'
    | 'User Uploaded';
}

export interface SourceCitation {
  title: string;
  url: string;
  domain?: string;
  snippet?: string;
}

export interface ConceptPrerequisite {
  title: string;
  summary: string;
  example?: string;
  whyRequired?: string;
  topicQuery: string;
}

export interface RealWorldExample {
  domain: string;
  situation?: string;
  scenario: string;
  problem?: string;
  connection: string;
  result?: string;
  visualSteps?: string[];
}

export interface CommonMistake {
  incorrect: string;
  correct: string;
  reason: string;
  example?: string;
  howToAvoid: string;
}

export interface InterviewQA {
  level: 'Basic' | 'Beginner' | 'Intermediate' | 'Advanced' | 'Practical' | 'Scenario' | 'Tricky';
  question: string;
  answer: string;
  reasoning: string;
  realWorldExample?: string;
  visualNote?: string;
  keywords?: string[];
  followUp: string;
}

export interface CompetitiveExamQuestion {
  id: string;
  examName: string;
  isVerifiedPyq: boolean;
  sourceLabel: 'Verified Previous-Year Question' | 'Exam-style Practice Question — AI Generated';
  year?: string;
  questionNumber?: string;
  marks?: string;
  questionType: string;
  question: string;
  options?: string[];
  correctAnswer: string;
  conceptRequired: string;
  formulaRequired?: string;
  solutionSteps: string[];
  shortcut?: string;
  officialSourceUrl?: string;
}

export interface ActiveRecallPrompt {
  prompt: string;
  answer?: string;
  example?: string;
  idealKeyPoints: string[];
}

export type VisualDiagramType =
  | 'flow'
  | 'architecture'
  | 'comparison'
  | 'mindmap'
  | 'circuit'
  | 'timeline'
  | 'graph'
  | 'table'
  | 'mermaid'
  | 'infographic';

export interface VisualDiagramNode {
  id: string;
  label: string;
  role?: string;
  icon?: 'laptop' | 'cloud' | 'server' | 'database' | 'users' | 'cpu' | 'network' | 'lock' | 'chip' | 'globe' | 'heart' | 'spark' | 'book' | 'code';
  group?: string;
  colorToken?: string;
}

export interface VisualDiagramEdge {
  from: string;
  to: string;
  label?: string;
}

export interface VisualVariableColor {
  symbol: string;
  meaning: string;
  colorToken: string;
}

export interface VisualGraphSpec {
  chartType: 'line' | 'area' | 'bar';
  xLabel: string;
  yLabel: string;
  seriesName: string;
  secondarySeriesName?: string;
  formulaLatex?: string;
  variableColors?: VisualVariableColor[];
  points: Array<{ x: number | string; y: number; y2?: number }>;
}

export interface VisualComparisonColumn {
  title: string;
  subtitle?: string;
  colorToken?: string;
  highlights: Array<{ label: string; value: string }>;
  example?: string;
}

export interface VisualDiagramSpec {
  type: VisualDiagramType;
  title: string;
  altText: string;
  caption?: string;
  layoutDirection?: 'vertical' | 'horizontal' | 'branching' | 'circular';
  colorTheme?: string;
  steps?: Array<{
    label: string;
    detail: string;
    example?: string;
    icon?: string;
    colorToken?: string;
    branchLabel?: string;
    stepNumber?: number;
  }>;
  nodes?: VisualDiagramNode[];
  edges?: VisualDiagramEdge[];
  comparison?: {
    leftTitle: string;
    rightTitle: string;
    rows: Array<{ aspect: string; left: string; right: string }>;
    columns?: VisualComparisonColumn[];
  };
  graphSpec?: VisualGraphSpec;
  mermaidCode?: string;
  columns?: string[];
  rows?: string[][];
  interactiveMathType?:
    | 'linear'
    | 'quadratic'
    | 'normal'
    | 'bayes'
    | 'sigmoid'
    | 'gradient'
    | 'regression'
    | 'integral'
    | 'binary_search'
    | 'ohm';
}

export interface MathWorkedExample {
  title: string;
  problem: string;
  formulaToUse: string;
  whyFormulaFits: string;
  steps: string[];
  finalAnswer: string;
}

export interface ConceptLesson {
  id: string;
  topicTitle: string;
  subject: string;
  isMath: boolean;
  level: LearningLevel;
  purpose: LearningPurpose;
  language: ExplanationLanguage;
  depth: ExplanationDepth;
  sourceKind: 'Curated AICA Starter' | 'AI-Generated Lesson';
  createdAt: string;

  // Phase 1: Conceptual Understanding
  prerequisites: ConceptPrerequisite[];
  simpleConcept: string;
  simpleDefinition?: string;
  simpleExample?: string;
  analogy?: string;
  realWorldExamples: RealWorldExample[];
  fiveWsAndHow: {
    what: string;
    why: string;
    where: string;
    when: string;
    how: string;
    whatExample?: string;
    whyExample?: string;
    whereExample?: string;
    whenExample?: string;
    howExample?: string;
  };
  realLifePurpose: string;
  realLifePurposeExample?: string;

  // Phase 2: Deep Understanding
  logicSteps?: Array<{ stepTitle: string; explanation: string; example?: string }>;
  visualExplanation: VisualDiagramSpec;
  secondaryVisuals?: VisualDiagramSpec[];
  conceptConnections: {
    prerequisites: string[];
    related: string[];
    nextTopics: string[];
  };
  commonMistakes: CommonMistake[];

  // Phase 3: Practical Application
  practicalImplementation: {
    applicable: boolean;
    title: string;
    description: string;
    useCases?: string[];
    workingProcess?: string[];
    codeLanguage?: 'python' | 'javascript' | 'sql' | 'none';
    code?: string;
    lineByLine?: string[];
    experimentOrUseCase?: string;
    workedProblem?: string;
  };

  // Phase 4: Interview & Competitive Exam Preparation
  interviewQuestions: InterviewQA[];
  examPreparation: {
    relevant: boolean;
    exams: string[];
    howTested?: string;
    solvingMethodGuide?: string;
    patterns: string[];
    traps: string[];
    timeSavers: string[];
    questions?: CompetitiveExamQuestion[];
  };
  practiceQuestions: PracticeQuestion[];

  // Phase 5: Knowledge Retention
  activeRecall: {
    questions: ActiveRecallPrompt[];
    teachBackPrompt: string;
  };
  memoryTechniques: {
    mnemonics: string[];
    visualTricks?: string[];
    analogies?: string[];
    formulaTricks?: string[];
    keywordAssociations?: string[];
    patternRecognition?: string[];
    confusionTricks?: string[];
    mentalModels: string[];
    logicalShortcuts: string[];
  };
  quickRevisionSummary: string[];
  revisionSummary?: {
    mainConceptLines: string[];
    importantFormulas: string[];
    keyTerms: string[];
    importantLogic: string[];
    mistakesToRemember: string[];
  };

  // Special mathematical concept fields when isMath is true
  mathDetails?: {
    intuitiveMeaning: string;
    simpleDefinition: string;
    formulaLatex: string;
    whyFormulaWorks?: string;
    variables: Array<{ symbol: string; meaning: string }>;
    conditionsForFormula: string[];
    howToIdentifyFormula: string;
    graphicalExplanation?: string;
    practicalApplications?: string[];
    shortcuts?: string[];
    workedExamples: MathWorkedExample[];
    calculationMistakes: string[];
  };

  // Grounding & Citations
  groundingUsed?: boolean;
  groundingNote?: string;
  sources?: SourceCitation[];
}

export type CodingIntent =
  | 'auto'
  | 'code_only'
  | 'explain'
  | 'debug'
  | 'algorithm'
  | 'output'
  | 'optimize'
  | 'learn_concept';

export interface CodingAssistantResponse {
  intentDetected: Exclude<CodingIntent, 'auto'>;
  summary: string;
  codeBlocks: Array<{ language: string; filename?: string; code: string }>;
  explanationSteps?: string[];
  debuggingNotes?: string[];
  exampleIO?: Array<{ input: string; output: string }>;
  complexity?: { time: string; space: string };
  followUps?: string[];
  conceptualLessonSummary?: {
    what: string;
    why: string;
    how: string;
    commonMistakes: string[];
  };
}

export interface CodingChatMessage {
  id: string;
  role: 'user' | 'assistant';
  intent?: CodingIntent;
  content: string;
  structured?: CodingAssistantResponse;
  timestamp: string;
  error?: boolean;
}

export interface UniversalVisualResult {
  topic: string;
  category: string;
  summary: string;
  matchedBuiltinLabId?: string;
  visualSpec: VisualDiagramSpec;
  secondaryVisualSpec?: VisualDiagramSpec;
  explanationPoints: string[];
  interactiveVariables?: Array<{
    name: string;
    label: string;
    min: number;
    max: number;
    step: number;
    defaultValue: number;
    unit?: string;
    impactNote: string;
  }>;
  sources: SourceCitation[];
  groundingUsed: boolean;
  groundingNote?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestions?: string[];
  sources?: SourceCitation[];
  feedback?: 'up' | 'down' | null;
  error?: boolean;
}

export interface ChatConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
  lastInteractionId?: string;
}

export interface Flashcard {
  id: string;
  topic: string;
  category: 'Definition' | 'Formula' | 'Example' | 'Interview' | 'Mistake' | 'Custom';
  front: string;
  back: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  nextReviewDate: string; // YYYY-MM-DD
  lastReviewedAt?: string;
}

export interface UserNote {
  id: string;
  title: string;
  subject: string;
  topic: string;
  content: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface BookmarkItem {
  id: string;
  kind: 'concept' | 'formula' | 'question';
  title: string;
  subject: string;
  snippet: string;
  createdAt: string;
}

export interface LearningHistoryEntry {
  id: string;
  topicTitle: string;
  subject: string;
  level: LearningLevel;
  language: ExplanationLanguage;
  completed: boolean;
  studiedMinutes: number;
  timestamp: string;
}

export interface PracticeAttempt {
  id: string;
  topic: string;
  subject: string;
  totalQuestions: number;
  correctCount: number;
  accuracy: number;
  durationSeconds: number;
  weakTopics: string[];
  incorrectQuestionIds: string[];
  timestamp: string;
}

export interface RevisionItem {
  id: string;
  topic: string;
  subject: string;
  stageDays: number; // 0, 1, 3, 7, 14, 30
  dueDate: string; // YYYY-MM-DD
  lastReviewed?: string;
  confidence: 'weak' | 'reviewing' | 'strong';
}

export interface LearningPathStep {
  id: string;
  title: string;
  topicQuery: string;
  kind: 'Prerequisite' | 'Core Concept' | 'Practice' | 'Mini-Project' | 'Revision Checkpoint';
  approxHours: number;
  completed: boolean;
}

export interface LearningPath {
  id: string;
  goal: string;
  targetRole: string;
  level: LearningLevel;
  weeklyHours: number;
  createdAt: string;
  steps: LearningPathStep[];
}

export interface UserSettings {
  profileName: string;
  targetCareer: string;
  preferredLanguage: ExplanationLanguage;
  preferredLevel: LearningLevel;
  preferredDepth: ExplanationDepth;
  theme: ThemeMode;
  reducedMotion: boolean;
  textScale: 'standard' | 'large';
  dailyGoalMinutes: number;
}

export interface DailyActivityLog {
  date: string; // YYYY-MM-DD
  minutesStudied: number;
  conceptsStudied: number;
  questionsAnswered: number;
}

export interface AicaStore {
  settings: UserSettings;
  history: LearningHistoryEntry[];
  lessonsCache: Record<string, ConceptLesson>;
  notes: UserNote[];
  bookmarks: BookmarkItem[];
  flashcards: Flashcard[];
  practiceAttempts: PracticeAttempt[];
  revisions: RevisionItem[];
  conversations: ChatConversation[];
  learningPaths: LearningPath[];
  activityLogs: DailyActivityLog[];
}
