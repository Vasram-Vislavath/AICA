import type { UniversalVisualResult, VisualDiagramSpec } from '../types/aica';

export type BuiltinLabId =
  | 'quadratic'
  | 'waves'
  | 'normal'
  | 'probability'
  | 'sorting'
  | 'stack-queue'
  | 'binary-search'
  | 'matrix'
  | 'gradient'
  | 'neural'
  | 'logic-gates'
  | 'half-adder';

const LAB_KEYWORDS: Array<{ id: BuiltinLabId; keywords: string[] }> = [
  { id: 'binary-search', keywords: ['binary search', 'sorted search', 'log n search'] },
  { id: 'sorting', keywords: ['bubble sort', 'sorting', 'sort algorithm'] },
  { id: 'stack-queue', keywords: ['stack', 'queue', 'lifo', 'fifo'] },
  { id: 'quadratic', keywords: ['quadratic', 'parabola', 'linear function', 'roots of equation'] },
  { id: 'waves', keywords: ['sine', 'cosine', 'wave', 'trigonometry', 'phase', 'frequency'] },
  { id: 'normal', keywords: ['normal distribution', 'gaussian', 'bell curve', 'standard deviation'] },
  { id: 'probability', keywords: ['coin flip', 'law of large numbers', 'probability simulation'] },
  { id: 'matrix', keywords: ['matrix transformation', 'linear transformation', '2d matrix', 'determinant'] },
  { id: 'gradient', keywords: ['gradient descent', 'learning rate', 'loss landscape', 'optimization'] },
  { id: 'neural', keywords: ['perceptron', 'artificial neuron', 'activation function', 'relu', 'sigmoid'] },
  { id: 'logic-gates', keywords: ['logic gate', 'and gate', 'or gate', 'xor', 'nand', 'boolean logic'] },
  { id: 'half-adder', keywords: ['half adder', 'binary addition', 'adder circuit'] },
];

export function matchBuiltinVisualLab(query: string): BuiltinLabId | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  for (const entry of LAB_KEYWORDS) {
    if (entry.keywords.some((kw) => q.includes(kw))) {
      return entry.id;
    }
  }
  return null;
}

/**
 * Curated deterministic visual specs for high-demand universal topics so students get
 * instant, accurate interactive/structured visuals even before or alongside AI search.
 */
export function findCuratedUniversalVisual(query: string): UniversalVisualResult | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  if (q.includes('linear regression')) {
    const spec: VisualDiagramSpec = {
      type: 'graph',
      title: 'Linear Regression Best-Fit Line ($\\hat{y} = w x + b$)',
      altText: 'Scatter trend and best-fit regression line minimizing squared residuals.',
      caption: 'Adjust slope $w$ (purple) and intercept $b$ (orange) to minimize MSE residual error (red).',
      interactiveMathType: 'regression',
      graphSpec: {
        chartType: 'line',
        xLabel: 'Study Hours (x)',
        yLabel: 'Exam Score (y)',
        seriesName: 'Predicted Line (ŷ)',
        secondarySeriesName: 'Observed Data (y)',
        formulaLatex: '\\hat{y} = \\beta_0 + \\beta_1 x + \\epsilon, \\quad \\text{MSE} = \\frac{1}{n}\\sum_{i=1}^{n}(y_i - \\hat{y}_i)^2',
        variableColors: [
          { symbol: '$x$', meaning: 'Input feature (Study hours)', colorToken: 'blue' },
          { symbol: '$\\hat{y}$', meaning: 'Predicted output line', colorToken: 'green' },
          { symbol: '$w$ / $\\beta_1$', meaning: 'Slope / weight', colorToken: 'purple' },
          { symbol: '$b$ / $\\beta_0$', meaning: 'Intercept / baseline', colorToken: 'orange' },
          { symbol: '$\\epsilon$ / MSE', meaning: 'Residual prediction error', colorToken: 'red' },
        ],
        points: [
          { x: 1, y: 45, y2: 42 },
          { x: 2, y: 53, y2: 56 },
          { x: 3, y: 61, y2: 59 },
          { x: 4, y: 69, y2: 72 },
          { x: 5, y: 77, y2: 75 },
          { x: 6, y: 85, y2: 88 },
        ],
      },
    };
    return {
      topic: 'Linear Regression',
      category: 'Machine Learning & Statistics',
      summary: 'Fits a straight line through data points by minimizing the sum of squared vertical errors (residuals).',
      visualSpec: spec,
      explanationPoints: [
        'Each data point has an observed value $y_i$ (green) and a predicted value $\\hat{y}_i = \\beta_0 + \\beta_1 x_i$.',
        'Slope $\\beta_1$ (purple) measures how much $y$ changes when $x$ (blue) increases by $1$ unit.',
        'Ordinary Least Squares minimizes $\\text{MSE} = \\frac{1}{n}\\sum (y_i - \\hat{y}_i)^2$ across residuals $\\epsilon_i$ (red).',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  if (q.includes('trigonomet') || q.includes('sine') || q.includes('cosine') || q.includes('90')) {
    const points = [];
    for (let deg = 0; deg <= 360; deg += 30) {
      const rad = (deg * Math.PI) / 180;
      points.push({
        x: `${deg}°`,
        y: Number(Math.sin(rad).toFixed(3)),
        y2: Number(Math.cos(rad).toFixed(3)),
      });
    }
    return {
      topic: 'Trigonometry ($\\sin\\theta$, $\\cos\\theta$, $90^\\circ$ Phase & Identities)',
      category: 'Mathematics',
      summary: 'Connects right-triangle side ratios at angle $\\theta$ to smooth repeating waves around a unit circle ($90^\\circ = \\pi/2\\text{ rad}$).',
      matchedBuiltinLabId: 'waves',
      visualSpec: {
        type: 'graph',
        title: 'Sine vs Cosine Waves ($90^\\circ$ / $\\pi/2$ Phase Shift)',
        altText: 'Periodic curves of sin(theta) and cos(theta) from 0° to 360° showing a 90° phase offset.',
        caption: 'Cosine leads sine by $90^\\circ$: $\\sin(90^\\circ - \\theta) = \\cos(\\theta)$ and $\\sin^2\\theta + \\cos^2\\theta = 1$.',
        graphSpec: {
          chartType: 'line',
          xLabel: 'Angle θ (Degrees)',
          yLabel: 'Ratio Value [-1, 1]',
          seriesName: 'sin(θ)',
          secondarySeriesName: 'cos(θ)',
          formulaLatex: '\\sin^2\\theta + \\cos^2\\theta = 1, \\quad \\sin(90^\\circ - \\theta) = \\cos\\theta',
          variableColors: [
            { symbol: '$\\theta$', meaning: 'Angle in degrees or radians', colorToken: 'blue' },
            { symbol: '$\\sin\\theta$', meaning: 'Opposite / Hypotenuse (y-height)', colorToken: 'purple' },
            { symbol: '$\\cos\\theta$', meaning: 'Adjacent / Hypotenuse (x-width)', colorToken: 'green' },
            { symbol: '$90^\\circ$', meaning: 'Quarter-turn right angle ($\\pi/2$ rad)', colorToken: 'amber' },
          ],
          points,
        },
      },
      explanationPoints: [
        'In a right triangle with a $90^\\circ$ corner, $\\sin\\theta = \\frac{\\text{Opposite}}{\\text{Hypotenuse}}$ and $\\cos\\theta = \\frac{\\text{Adjacent}}{\\text{Hypotenuse}}$.',
        'At $\\theta = 90^\\circ$, $\\sin(90^\\circ) = 1$ while $\\cos(90^\\circ) = 0$.',
        'Cosine is simply Sine shifted left by $90^\\circ$ ($\\pi/2$ radians).',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  if (q.includes('bayes')) {
    return {
      topic: "Bayes' Theorem (Belief Updating)",
      category: 'Probability & Statistics',
      summary: 'Updates prior probability $P(A)$ into posterior probability $P(A|B)$ after observing new evidence $B$.',
      visualSpec: {
        type: 'flow',
        layoutDirection: 'horizontal',
        title: "Bayes' Updating Flow ($P(A|B) = \\frac{P(B|A)P(A)}{P(B)}$)",
        altText: 'Four-stage horizontal probability update from Prior belief through Likelihood and Evidence to Posterior belief.',
        steps: [
          {
            stepNumber: 1,
            label: 'Prior $P(A)$',
            detail: 'Starting probability before seeing any new test or clue.',
            example: '1% of laptops ship with a faulty battery ($P(A) = 0.01$).',
            colorToken: 'slate',
          },
          {
            stepNumber: 2,
            label: 'Likelihood $P(B|A)$',
            detail: 'How often the clue $B$ appears when $A$ is truly present.',
            example: 'Diagnostic warns 95% of the time when faulty ($0.95$).',
            colorToken: 'blue',
          },
          {
            stepNumber: 3,
            label: 'Total Evidence $P(B)$',
            detail: 'Overall rate of seeing clue $B$ (true hits + false alarms).',
            example: '$P(B) = P(B|A)P(A) + P(B|\\neg A)P(\\neg A) \\approx 0.059$.',
            colorToken: 'purple',
          },
          {
            stepNumber: 4,
            label: 'Posterior $P(A|B)$',
            detail: 'Updated confidence after factoring both rarity and evidence.',
            example: '$P(A|B) = \\frac{0.95 \\times 0.01}{0.059} \\approx 16.1\\%$.',
            colorToken: 'green',
          },
        ],
      },
      explanationPoints: [
        'Low base rate (rare prior) means even a 95% accurate alarm can produce false positives.',
        'Bayes balances how sensitive the clue is against how common the event actually is.',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  if (q.includes('integration') || q.includes('integral')) {
    const points = [];
    for (let x = 0; x <= 4; x += 0.5) {
      points.push({ x, y: Number((0.4 * x * x + 0.5).toFixed(2)) });
    }
    return {
      topic: 'Definite Integration (Area Under a Curve)',
      category: 'Calculus',
      summary: 'Integration sums infinitely thin vertical slices under $f(x)$ from $a$ to $b$ to measure accumulated total.',
      visualSpec: {
        type: 'graph',
        title: 'Accumulated Area Under $f(x) = 0.4x^2 + 0.5$',
        altText: 'Shaded area curve showing definite integral accumulation from x = 0 to x = 4.',
        interactiveMathType: 'integral',
        graphSpec: {
          chartType: 'area',
          xLabel: 'x',
          yLabel: 'f(x)',
          seriesName: 'Area ∫ f(x) dx',
          formulaLatex: '\\int_a^b f(x)\\,dx = \\lim_{n\\to\\infty} \\sum_{i=1}^n f(x_i)\\,\\Delta x = F(b) - F(a)',
          variableColors: [
            { symbol: '$f(x)$', meaning: 'Height / rate curve', colorToken: 'blue' },
            { symbol: '$\\Delta x / dx$', meaning: 'Infinitesimal slice width', colorToken: 'purple' },
            { symbol: '$[a, b]$', meaning: 'Start & end limits', colorToken: 'orange' },
            { symbol: '$F(b)-F(a)$', meaning: 'Total accumulated area', colorToken: 'green' },
          ],
          points,
        },
      },
      explanationPoints: [
        'Each thin rectangle has width $\\Delta x$ and height $f(x_i)$.',
        'As slice width $\\Delta x \\to 0$, the sum of rectangles equals the exact shaded area.',
        'Used in physics to get distance from velocity, or probability from PDF curves.',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  if (q.includes('python function') || (q.includes('python') && q.includes('function'))) {
    return {
      topic: 'Python Functions (`def`, Parameters & Return)',
      category: 'Programming & Python',
      summary: 'A reusable named code block (`def`) that accepts inputs (parameters), runs logic cleanly once, and sends back an output (`return`).',
      visualSpec: {
        type: 'flow',
        layoutDirection: 'horizontal',
        title: 'How a Python Function Call Executes Step by Step',
        altText: 'Horizontal flow from Call with Arguments -> Bind Parameters -> Execute Indented Body -> Return Result to Caller.',
        steps: [
          {
            stepNumber: 1,
            label: '1. Call Site',
            detail: 'Caller invokes the function by name and passes values.',
            example: '`score = average(80, 90)`',
            colorToken: 'slate',
          },
          {
            stepNumber: 2,
            label: '2. Parameter Binding',
            detail: 'Arguments assign cleanly to local parameter variables.',
            example: '`a = 80`, `b = 90` inside local scope',
            colorToken: 'blue',
          },
          {
            stepNumber: 3,
            label: '3. Function Body',
            detail: 'Indented statements compute the result once.',
            example: '`total = a + b; result = total / 2`',
            colorToken: 'purple',
          },
          {
            stepNumber: 4,
            label: '4. Return Output',
            detail: '`return` hands the computed value back to the caller.',
            example: 'Returns `85.0` -> stored in `score`',
            colorToken: 'green',
          },
        ],
      },
      explanationPoints: [
        'Without `return`, a Python function returns `None` by default.',
        'Parameters define the placeholders; arguments are the actual values passed at call time.',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  if (q.includes('binary search')) {
    return {
      topic: 'Binary Search ($O(\\log n)$ Halving)',
      category: 'Algorithms & Data Structures',
      summary: 'Finds a target inside a sorted list by checking the middle element and discarding half the search space every step.',
      matchedBuiltinLabId: 'binary-search',
      visualSpec: {
        type: 'flow',
        layoutDirection: 'branching',
        title: 'Binary Search Decision Tree ($\\text{mid} = \\lfloor(\\text{low}+\\text{high})/2\\rfloor$)',
        altText: 'Branching decision flow comparing target against middle element to stop or shrink left/right half.',
        steps: [
          {
            stepNumber: 1,
            label: 'Inspect Middle Element',
            detail: 'Compute `mid = (low + high) // 2` and compare `arr[mid]` with `target`.',
            example: 'Array `[3, 8, 14, 21, 35]`, target `21` -> `mid = 2` (`arr[2] = 14`).',
            colorToken: 'blue',
          },
          {
            stepNumber: 2,
            branchLabel: 'arr[mid] == target',
            label: 'Found! Return Index',
            detail: 'Exact match located — return `mid` immediately.',
            example: 'Done in $O(1)$ best case or $\\le \\lceil\\log_2 n\\rceil$ steps.',
            colorToken: 'green',
          },
          {
            stepNumber: 3,
            branchLabel: 'target < arr[mid]',
            label: 'Search Left Half',
            detail: 'Discard `mid` and everything right: set `high = mid - 1`.',
            example: 'Halves search window cleanly.',
            colorToken: 'purple',
          },
          {
            stepNumber: 4,
            branchLabel: 'target > arr[mid]',
            label: 'Search Right Half',
            detail: 'Discard `mid` and everything left: set `low = mid + 1`.',
            example: 'New window `[21, 35]` finds `21` next!',
            colorToken: 'orange',
          },
        ],
      },
      explanationPoints: [
        'Requires sorted input; unsorted arrays break the halving guarantee.',
        'Searching 1,000,000 sorted items takes at most $20$ comparisons ($\\log_2 10^6 \\approx 20$).',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  if (q.includes('research scientist') || q.includes('ai engineer') || q.includes('ai research engineer')) {
    return {
      topic: 'AI Engineer vs AI Research Engineer vs AI Research Scientist',
      category: 'AI Careers & Roles',
      summary: 'Three complementary AI careers differing by whether their primary output is production software, scalable experimental systems, or new scientific knowledge.',
      visualSpec: {
        type: 'comparison',
        title: 'AI Engineer vs AI Research Engineer vs AI Research Scientist',
        altText: 'Three-column colour-coded comparison across primary goal, math/research depth, daily work, and outputs.',
        comparison: {
          leftTitle: 'AI Engineer',
          rightTitle: 'AI Research Scientist',
          rows: [
            { aspect: 'Primary Output', left: 'Production AI APIs & apps', right: 'Novel algorithms & research papers' },
            { aspect: 'Math Depth', left: 'Applied ML & evaluation metrics', right: 'Deep probability, calculus, proofs' },
            { aspect: 'Success Metric', left: 'Latency, uptime, user value', right: 'Benchmarks & breakthroughs' },
          ],
          columns: [
            {
              title: 'AI Engineer',
              subtitle: 'Builds & ships reliable AI products',
              colorToken: 'blue',
              highlights: [
                { label: 'Core Focus', value: 'APIs, RAG, fine-tuning, evaluation, latency & cost control' },
                { label: 'Daily Tools', value: 'Python, FastAPI, vector DBs, Docker, cloud monitoring' },
                { label: 'Strengths', value: 'Software architecture, system reliability, UX delivery' },
              ],
              example: 'Ships a customer-facing AI tutor handling 10k req/min.',
            },
            {
              title: 'AI Research Engineer',
              subtitle: 'Bridges papers and large-scale training',
              colorToken: 'purple',
              highlights: [
                { label: 'Core Focus', value: 'Distributed training, custom CUDA/PyTorch kernels, scaling experiments' },
                { label: 'Daily Tools', value: 'PyTorch, JAX, GPU clusters, profiling, ablations' },
                { label: 'Strengths', value: 'Turning math equations into fast multi-GPU code' },
              ],
              example: 'Halves transformer training memory & reproduces new paper.',
            },
            {
              title: 'AI Research Scientist',
              subtitle: 'Invents new theories & model architectures',
              colorToken: 'orange',
              highlights: [
                { label: 'Core Focus', value: 'Formulating hypotheses, mathematical proofs, NeurIPS/ICML papers' },
                { label: 'Daily Tools', value: 'Math theory, controlled experiments, baseline comparisons' },
                { label: 'Strengths', value: 'Deep probability, optimization theory, novel algorithms' },
              ],
              example: 'Designs a new attention mechanism or alignment method.',
            },
          ],
        },
      },
      explanationPoints: [
        'AI Engineers excel at software systems; Research Scientists push theoretical boundaries; Research Engineers translate research into scalable code.',
        'All three collaborate closely in modern AI labs.',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  if (q.includes('types of research')) {
    return {
      topic: 'Types of Research (Basic, Applied, Qualitative, Quantitative)',
      category: 'Research Methodology',
      summary: 'Research methods differ by purpose (theory vs practical fix) and data type (numbers vs rich human narratives).',
      visualSpec: {
        type: 'comparison',
        title: 'Four Core Pillars of Scientific & Academic Research',
        altText: 'Comparison cards for Basic, Applied, Quantitative, and Qualitative research approaches.',
        comparison: {
          leftTitle: 'Quantitative Research',
          rightTitle: 'Qualitative Research',
          rows: [
            { aspect: 'Data Collected', left: 'Numbers, scores, measurements', right: 'Interviews, themes, observations' },
            { aspect: 'Goal', left: 'Measure correlation & statistical proof', right: 'Understand why & human context' },
            { aspect: 'Sample Tool', left: 'Experiments, surveys, $t$-tests', right: 'Case studies, open interviews' },
          ],
          columns: [
            {
              title: 'Basic & Applied Research',
              subtitle: 'Classified by Purpose (Why we ask)',
              colorToken: 'blue',
              highlights: [
                { label: 'Basic (Pure)', value: 'Expands fundamental knowledge with no immediate product (e.g. number theory).' },
                { label: 'Applied', value: 'Solves a real-world problem right now (e.g. faster cancer screening AI).' },
              ],
              example: 'Basic discovers electricity laws; Applied builds a pacemaker.',
            },
            {
              title: 'Quantitative Research',
              subtitle: 'Classified by Numeric Evidence',
              colorToken: 'purple',
              highlights: [
                { label: 'Data', value: 'Counts, measurements, test accuracy, reaction time' },
                { label: 'Analysis', value: 'Mean, $p$-values, confidence intervals, regression' },
              ],
              example: 'Testing whether study method A raises exam scores by +12%.',
            },
            {
              title: 'Qualitative Research',
              subtitle: 'Classified by Meaning & Context',
              colorToken: 'teal',
              highlights: [
                { label: 'Data', value: 'Interviews, classroom observations, written reflections' },
                { label: 'Analysis', value: 'Thematic coding, user pain points, narratives' },
              ],
              example: 'Interviewing 25 students to discover why math feels intimidating.',
            },
          ],
        },
      },
      explanationPoints: [
        'Mixed-methods research combines quantitative metrics ("what happened") with qualitative interviews ("why it happened").',
        'Descriptive vs Experimental research additionally distinguishes observing vs changing a variable.',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  if (q.includes('neural network')) {
    return {
      topic: 'Artificial Neural Networks (Forward & Backpropagation)',
      category: 'Deep Learning',
      summary: 'Stacked layers of weighted neurons learn patterns by passing inputs forward, measuring prediction error, and nudging weights backward.',
      matchedBuiltinLabId: 'neural',
      visualSpec: {
        type: 'architecture',
        title: 'Multi-Layer Neural Network Architecture',
        altText: 'Input features pass through weighted Hidden Layers with ReLU/Sigmoid activations to Output prediction and Loss feedback.',
        nodes: [
          { id: 'in', label: 'Input Layer ($x$)', role: 'Raw Features', icon: 'book', colorToken: 'slate' },
          { id: 'h1', label: 'Hidden Layer 1', role: '$w_1 x + b_1 \\to \\text{ReLU}$', icon: 'cpu', colorToken: 'blue' },
          { id: 'h2', label: 'Hidden Layer 2', role: 'Abstract Patterns', icon: 'spark', colorToken: 'purple' },
          { id: 'out', label: 'Output ($\\hat{y}$)', role: 'Prediction / Odds', icon: 'globe', colorToken: 'green' },
          { id: 'loss', label: 'Loss & Backprop', role: 'Minimize Error $L$', icon: 'chip', colorToken: 'red' },
        ],
        edges: [
          { from: 'in', to: 'h1', label: 'Weights W1' },
          { from: 'h1', to: 'h2', label: 'Weights W2' },
          { from: 'h2', to: 'out', label: 'Softmax / Linear' },
          { from: 'out', to: 'loss', label: 'Compare y vs ŷ' },
        ],
      },
      explanationPoints: [
        'Each neuron computes $z = \\sum w_i x_i + b$ followed by a non-linear activation like $\\text{ReLU}(z) = \\max(0, z)$.',
        'Backpropagation applies the chain rule $\\frac{\\partial L}{\\partial w}$ to adjust weights that caused error.',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  if (q.includes('transformer')) {
    return {
      topic: 'Transformer Architecture',
      category: 'Deep Learning & Generative AI',
      summary: 'Processes all tokens in parallel using Self-Attention so every word weighs how strongly it relates to every other word.',
      visualSpec: {
        type: 'architecture',
        title: 'Transformer Encoder-Decoder & Self-Attention Pipeline',
        altText: 'Tokens pass through Embeddings and Positional Encoding into Multi-Head Self-Attention, Feed-Forward Network, and Output Probabilities.',
        nodes: [
          { id: 'tokens', label: 'Input Tokens', role: 'Words / Subwords', icon: 'book', colorToken: 'slate' },
          { id: 'embed', label: 'Embeddings + Position', role: 'Vectors + Order', icon: 'code', colorToken: 'blue' },
          { id: 'attn', label: 'Multi-Head Attention', role: 'Q, K, V Weights', icon: 'spark', colorToken: 'purple' },
          { id: 'ffn', label: 'Feed-Forward + Norm', role: 'Feature Transform', icon: 'cpu', colorToken: 'orange' },
          { id: 'out', label: 'Softmax Output', role: 'Next Token Odds', icon: 'globe', colorToken: 'green' },
        ],
        edges: [
          { from: 'tokens', to: 'embed', label: 'Tokenize' },
          { from: 'embed', to: 'attn', label: 'Context Vectors' },
          { from: 'attn', to: 'ffn', label: 'Residual Add' },
          { from: 'ffn', to: 'out', label: 'Linear + Softmax' },
        ],
      },
      explanationPoints: [
        'Positional encoding injects word order since Transformers do not read strictly left-to-right like RNNs.',
        'Self-Attention computes $\\text{Attention}(Q,K,V) = \\text{softmax}\\left(\\frac{QK^T}{\\sqrt{d_k}}\\right)V$.',
        'Residual connections and LayerNorm keep deep stacks stable during training.',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  if (q.includes('semiconductor') || q.includes('diode')) {
    const points = [
      { x: -2.0, y: -0.05 },
      { x: -1.0, y: -0.02 },
      { x: 0.0, y: 0 },
      { x: 0.4, y: 0.1 },
      { x: 0.7, y: 2.0 },
      { x: 0.85, y: 12.0 },
      { x: 1.0, y: 28.0 },
    ];
    return {
      topic: 'Semiconductor P-N Junction Diode',
      category: 'Electronics & Communication Engineering',
      summary: 'A one-way electrical valve formed by joining P-type and N-type silicon; conducts strongly once forward bias exceeds ~0.7 V.',
      visualSpec: {
        type: 'graph',
        title: 'Diode $I$-$V$ Characteristic Curve (Silicon $\\approx 0.7\\text{ V}$ Knee)',
        altText: 'Plot of current vs voltage showing near-zero current below 0.7 V and exponential rise after threshold.',
        graphSpec: {
          chartType: 'line',
          xLabel: 'Voltage V (Volts)',
          yLabel: 'Current I (mA)',
          seriesName: 'Diode Current I(V)',
          formulaLatex: 'I = I_S \\left(e^{\\frac{V}{n V_T}} - 1\\right)',
          variableColors: [
            { symbol: '$V$', meaning: 'Applied voltage', colorToken: 'blue' },
            { symbol: '$I$', meaning: 'Diode current', colorToken: 'green' },
            { symbol: '$0.7\\text{ V}$', meaning: 'Silicon forward threshold knee', colorToken: 'amber' },
          ],
          points,
        },
      },
      explanationPoints: [
        'Forward Bias ($+ \\to P$, $- \\to N$): narrows the depletion barrier; current rises sharply past $0.7\\text{ V}$ (Si).',
        'Reverse Bias: widens the depletion zone, blocking current except tiny leakage ($I_S$).',
        'Essential in AC-to-DC rectifiers, voltage clamping, and LEDs.',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  if (q.includes('deployment')) {
    return {
      topic: 'Web Application Deployment',
      category: 'Software Engineering & Cloud',
      summary: 'Moving tested code from your personal laptop onto an always-on cloud server so anyone can open it via a public URL.',
      visualSpec: {
        type: 'architecture',
        title: 'How Deployment Connects Your Laptop to Real Users',
        altText: 'Laptop builds and pushes code to Cloud Server, which serves the live application to Friends, Recruiters, and Professors.',
        nodes: [
          { id: 'laptop', label: 'Your Laptop', role: 'Local Code & Build', icon: 'laptop', colorToken: 'slate' },
          { id: 'server', label: 'Cloud Server', role: 'Public HTTPS Host', icon: 'cloud', colorToken: 'blue' },
          { id: 'friends', label: 'Friends', role: 'Test & Feedback', icon: 'users', colorToken: 'green' },
          { id: 'recruiters', label: 'Recruiters', role: 'Portfolio Review', icon: 'users', colorToken: 'purple' },
          { id: 'professors', label: 'Professors', role: 'Project Evaluation', icon: 'users', colorToken: 'teal' },
        ],
        edges: [
          { from: 'laptop', to: 'server', label: 'Deploy (Build & Push)' },
          { from: 'server', to: 'friends', label: 'HTTPS Access' },
          { from: 'server', to: 'recruiters', label: 'HTTPS Access' },
          { from: 'server', to: 'professors', label: 'HTTPS Access' },
        ],
      },
      explanationPoints: [
        'On localhost, only your machine can see port 3000.',
        'Deployment bundles assets, sets environment secrets securely on the server, and binds a public domain.',
        'Cloud servers run 24/7 so recruiters, professors, and users can visit anytime.',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  if (q.includes('database normalization') || q.includes('normalization')) {
    return {
      topic: 'Database Normalization (1NF -> 2NF -> 3NF)',
      category: 'DBMS',
      summary: 'Organizing tables systematically to eliminate duplicate data and prevent update, insert, and delete anomalies.',
      visualSpec: {
        type: 'flow',
        layoutDirection: 'vertical',
        title: 'Progressive Normalization Pipeline (1NF to 3NF)',
        altText: 'Step-by-step progression from unnormalized table to 1NF atomic cells, 2NF full key dependency, and 3NF no transitive dependency.',
        steps: [
          { stepNumber: 1, label: 'Unnormalized', detail: 'Repeated values or comma-separated lists inside one cell cause update errors.', example: 'Courses = "DBMS, OS" in one cell.', colorToken: 'red' },
          { stepNumber: 2, label: '1NF (Atomic Values)', detail: 'Every column holds a single atomic value; every row is uniquely identified.', example: 'Split courses into separate rows.', colorToken: 'blue' },
          { stepNumber: 3, label: '2NF (No Partial Dependency)', detail: 'Every non-key column depends on the entire primary key, not part of a composite key.', example: 'Move `student_name` out of `(student_id, course_id)`.', colorToken: 'purple' },
          { stepNumber: 4, label: '3NF (No Transitive Dependency)', detail: 'Non-key attributes depend ONLY on the primary key—nothing else.', example: 'Move `dept_building` into `Departments` table.', colorToken: 'green' },
        ],
      },
      explanationPoints: [
        'Eliminates storing a student department name in 500 duplicate enrollment rows.',
        'Updates happen in one single place (single source of truth).',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  if (q.includes('process scheduling') || q.includes('operating system scheduling') || q.includes('cpu scheduling')) {
    return {
      topic: 'Operating System Process Scheduling',
      category: 'Operating Systems',
      summary: 'Cycles processes cleanly between Ready, Running, and Waiting states so the CPU stays busy, fair, and responsive.',
      visualSpec: {
        type: 'flow',
        layoutDirection: 'circular',
        title: 'OS Process Scheduling & State Transition Cycle',
        altText: 'Circular process lifecycle from Ready Queue -> Running on CPU -> Waiting (I/O) -> Ready Queue until Terminated.',
        steps: [
          {
            stepNumber: 1,
            label: 'Ready Queue',
            detail: 'Processes loaded in memory wait their turn in the scheduler queue.',
            example: 'Browser & music player sit in Ready Queue.',
            colorToken: 'blue',
          },
          {
            stepNumber: 2,
            label: 'CPU Dispatch (Running)',
            detail: 'OS scheduler picks next process using FCFS, SJF, Priority, or Round Robin.',
            example: 'Dispatcher restores PCB registers & grants 10 ms time slice.',
            colorToken: 'green',
          },
          {
            stepNumber: 3,
            label: 'Time Slice / Preempt',
            detail: 'If time quantum $q$ expires, OS pauses task & returns it to Ready Queue.',
            example: 'Keeps interactive typing snappy.',
            colorToken: 'amber',
          },
          {
            stepNumber: 4,
            label: 'Waiting (I/O Block)',
            detail: 'If process waits for disk or network, CPU switches immediately to another Ready job.',
            example: 'Reading 50 MB file -> CPU serves another app meanwhile.',
            colorToken: 'purple',
          },
        ],
      },
      explanationPoints: [
        'Context switching saves registers/PC into the Process Control Block (PCB).',
        'Round Robin keeps time quantum $q$ small enough for responsiveness without excessive switching overhead.',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  if (q.includes('human heart') || q.includes('heart')) {
    return {
      topic: 'Human Heart & Double Circulation',
      category: 'Biology & General Science',
      summary: 'A four-chamber muscular pump driving deoxygenated blood to the lungs (pulmonary loop) and oxygenated blood to the body (systemic loop).',
      visualSpec: {
        type: 'flow',
        layoutDirection: 'circular',
        title: 'Path of Blood Through the Four Heart Chambers',
        altText: 'Circular cycle from Right Atrium & Ventricle -> Lungs -> Left Atrium & Ventricle -> Body Tissues -> back to Right Atrium.',
        steps: [
          { stepNumber: 1, label: 'Right Atrium & Ventricle', detail: 'Receives oxygen-poor blood from body via vena cava and pumps to lungs.', colorToken: 'blue' },
          { stepNumber: 2, label: 'Lungs (Gas Exchange)', detail: 'Blood releases $CO_2$ and absorbs fresh $O_2$ in alveoli.', colorToken: 'cyan' },
          { stepNumber: 3, label: 'Left Atrium & Ventricle', detail: 'Thick muscular left ventricle pumps oxygen-rich blood into the aorta.', colorToken: 'red' },
          { stepNumber: 4, label: 'Body Tissues', detail: 'Delivers oxygen to muscles, brain, and organs before returning.', colorToken: 'teal' },
        ],
      },
      explanationPoints: [
        'One-way valves (tricuspid, pulmonary, mitral, aortic) prevent backward blood flow.',
        'The left ventricle wall is thickest because it pushes blood through the entire body.',
      ],
      sources: [],
      groundingUsed: false,
    };
  }

  return null;
}
