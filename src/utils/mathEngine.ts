export interface QuadraticSolution {
  discriminant: number;
  vertexX: number;
  vertexY: number;
  roots: number[];
  rootType: 'two_real' | 'one_real' | 'complex';
}

export function solveLinear(m: number, b: number, x: number): { y: number; xIntercept: number | null } {
  const y = Number((m * x + b).toFixed(4));
  const xIntercept = Math.abs(m) < 1e-9 ? null : Number((-b / m).toFixed(4));
  return { y, xIntercept };
}

export function solveQuadratic(a: number, b: number, c: number): QuadraticSolution {
  if (Math.abs(a) < 1e-9) {
    const lin = solveLinear(b, c, 0);
    return {
      discriminant: b * b,
      vertexX: 0,
      vertexY: c,
      roots: lin.xIntercept !== null ? [lin.xIntercept] : [],
      rootType: lin.xIntercept !== null ? 'one_real' : 'complex',
    };
  }
  const discriminant = Number((b * b - 4 * a * c).toFixed(6));
  const vertexX = Number((-b / (2 * a)).toFixed(4));
  const vertexY = Number((a * vertexX * vertexX + b * vertexX + c).toFixed(4));

  if (discriminant > 1e-9) {
    const sqrtD = Math.sqrt(discriminant);
    const r1 = Number(((-b - sqrtD) / (2 * a)).toFixed(4));
    const r2 = Number(((-b + sqrtD) / (2 * a)).toFixed(4));
    return { discriminant, vertexX, vertexY, roots: [r1, r2].sort((u, v) => u - v), rootType: 'two_real' };
  }
  if (Math.abs(discriminant) <= 1e-9) {
    return { discriminant: 0, vertexX, vertexY, roots: [vertexX], rootType: 'one_real' };
  }
  return { discriminant, vertexX, vertexY, roots: [], rootType: 'complex' };
}

export function normalPdf(x: number, mean: number, stdDev: number): number {
  const sigma = Math.max(0.05, stdDev);
  const coeff = 1 / (sigma * Math.sqrt(2 * Math.PI));
  const exponent = -0.5 * Math.pow((x - mean) / sigma, 2);
  return coeff * Math.exp(exponent);
}

// Abramowitz & Stegun erf approximation for deterministic CDF calculation
function erf(z: number): number {
  const sign = z >= 0 ? 1 : -1;
  const x = Math.abs(z);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const t = 1 / (1 + p * x);
  const y = 1 - (((((a5 * t + a4) * t) + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  return sign * y;
}

export function normalCdf(x: number, mean: number, stdDev: number): number {
  const sigma = Math.max(0.05, stdDev);
  return 0.5 * (1 + erf((x - mean) / (sigma * Math.SQRT2)));
}

export function calculateBayesPosterior(
  priorA: number,
  likelihoodBGivenA: number,
  likelihoodBGivenNotA: number
): { posteriorAGivenB: number; evidenceB: number } {
  const pA = Math.min(1, Math.max(0, priorA));
  const pBGivenA = Math.min(1, Math.max(0, likelihoodBGivenA));
  const pBGivenNotA = Math.min(1, Math.max(0, likelihoodBGivenNotA));
  const evidenceB = pBGivenA * pA + pBGivenNotA * (1 - pA);
  if (evidenceB <= 0) {
    return { posteriorAGivenB: 0, evidenceB: 0 };
  }
  return {
    posteriorAGivenB: Number(((pBGivenA * pA) / evidenceB).toFixed(6)),
    evidenceB: Number(evidenceB.toFixed(6)),
  };
}

export function activationValue(
  type: 'sigmoid' | 'relu' | 'tanh' | 'leaky_relu',
  x: number
): number {
  switch (type) {
    case 'sigmoid':
      return 1 / (1 + Math.exp(-x));
    case 'relu':
      return Math.max(0, x);
    case 'tanh':
      return Math.tanh(x);
    case 'leaky_relu':
      return x >= 0 ? x : 0.1 * x;
  }
}

export function gradientDescentStep(
  x: number,
  learningRate: number,
  fn: 'quadratic' | 'quartic' = 'quadratic'
): { nextX: number; grad: number; loss: number } {
  // f(x) = (x - 2)^2 + 1  or  f(x) = 0.25*x^4 - 2*x^2 + 4
  if (fn === 'quadratic') {
    const loss = Math.pow(x - 2, 2) + 1;
    const grad = 2 * (x - 2);
    const nextX = x - learningRate * grad;
    return { nextX: Number(nextX.toFixed(4)), grad: Number(grad.toFixed(4)), loss: Number(loss.toFixed(4)) };
  }
  const loss = 0.25 * Math.pow(x, 4) - 2 * Math.pow(x, 2) + 4;
  const grad = Math.pow(x, 3) - 4 * x;
  const nextX = x - learningRate * grad;
  return { nextX: Number(nextX.toFixed(4)), grad: Number(grad.toFixed(4)), loss: Number(loss.toFixed(4)) };
}

export interface SortStep {
  array: number[];
  comparing: [number, number] | null;
  swapped: boolean;
  sortedIndices: number[];
  description: string;
}

export function generateBubbleSortSteps(input: number[]): SortStep[] {
  const arr = [...input];
  const steps: SortStep[] = [
    { array: [...arr], comparing: null, swapped: false, sortedIndices: [], description: 'Initial unsorted array' },
  ];
  const n = arr.length;
  const sorted: number[] = [];

  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - i - 1; j++) {
      const needsSwap = arr[j] > arr[j + 1];
      steps.push({
        array: [...arr],
        comparing: [j, j + 1],
        swapped: false,
        sortedIndices: [...sorted],
        description: `Compare ${arr[j]} and ${arr[j + 1]}`,
      });
      if (needsSwap) {
        [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];
        steps.push({
          array: [...arr],
          comparing: [j, j + 1],
          swapped: true,
          sortedIndices: [...sorted],
          description: `Swap ${arr[j + 1]} and ${arr[j]} because left > right`,
        });
      }
    }
    sorted.push(n - 1 - i);
  }
  if (n > 0) sorted.push(0);
  steps.push({
    array: [...arr],
    comparing: null,
    swapped: false,
    sortedIndices: Array.from({ length: n }, (_, k) => k),
    description: 'Array is completely sorted',
  });
  return steps;
}

export interface BinarySearchStep {
  low: number;
  mid: number;
  high: number;
  midVal: number;
  found: boolean;
  note: string;
}

export function generateBinarySearchSteps(sortedArr: number[], target: number): BinarySearchStep[] {
  const steps: BinarySearchStep[] = [];
  let low = 0;
  let high = sortedArr.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const midVal = sortedArr[mid];
    if (midVal === target) {
      steps.push({ low, mid, high, midVal, found: true, note: `Found ${target} at index ${mid}` });
      return steps;
    }
    if (midVal < target) {
      steps.push({ low, mid, high, midVal, found: false, note: `${midVal} < ${target}: discard left half` });
      low = mid + 1;
    } else {
      steps.push({ low, mid, high, midVal, found: false, note: `${midVal} > ${target}: discard right half` });
      high = mid - 1;
    }
  }
  steps.push({ low, mid: -1, high, midVal: NaN, found: false, note: `${target} not present in array` });
  return steps;
}

export type LogicGateType = 'AND' | 'OR' | 'NOT' | 'NAND' | 'NOR' | 'XOR' | 'XNOR';

export function evaluateLogicGate(gate: LogicGateType, a: boolean, b = false): boolean {
  switch (gate) {
    case 'AND': return a && b;
    case 'OR': return a || b;
    case 'NOT': return !a;
    case 'NAND': return !(a && b);
    case 'NOR': return !(a || b);
    case 'XOR': return a !== b;
    case 'XNOR': return a === b;
  }
}

export function transformMatrix2D(
  matrix: [[number, number], [number, number]],
  point: [number, number]
): [number, number] {
  const [x, y] = point;
  return [
    Number((matrix[0][0] * x + matrix[0][1] * y).toFixed(4)),
    Number((matrix[1][0] * x + matrix[1][1] * y).toFixed(4)),
  ];
}
