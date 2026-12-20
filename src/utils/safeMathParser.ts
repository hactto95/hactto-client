/**
 * Zero-eval recursive descent arithmetic expression parser.
 * Supports: numbers (int/float), unary +/-, binary +, -, *, /, parentheses (), postfix %.
 */

export type MathParseResult =
  | { ok: true; value: number }
  | { ok: false; error: string };

type Token =
  | { type: 'number'; value: number }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '%' }
  | { type: 'lparen' }
  | { type: 'rparen' };

const MAX_EXPRESSION_LENGTH = 120;
const MAX_PAREN_DEPTH = 10;

function tokenize(
  input: string,
): { ok: true; tokens: Token[] } | { ok: false; error: string } {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === ',') {
      i++;
      continue;
    }

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = '';
      let dotCount = 0;
      while (
        i < input.length &&
        ((input[i] >= '0' && input[i] <= '9') || input[i] === '.')
      ) {
        if (input[i] === '.') dotCount++;
        if (dotCount > 1) {
          return { ok: false, error: '잘못된 소수점 형식입니다.' };
        }
        numStr += input[i];
        i++;
      }
      if (numStr === '.') {
        return { ok: false, error: '유효하지 않은 숫자입니다.' };
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) {
        return { ok: false, error: '계산 가능한 숫자 범위를 초과했습니다.' };
      }
      tokens.push({ type: 'number', value });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    if (ch === '×') {
      tokens.push({ type: 'op', value: '*' });
      i++;
      continue;
    }

    if (ch === '÷') {
      tokens.push({ type: 'op', value: '/' });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    return {
      ok: false,
      error: `허용되지 않는 문자가 포함되어 있습니다: "${ch}"`,
    };
  }

  return { ok: true, tokens };
}

export function evaluateSafeMathExpression(raw: string): MathParseResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: '수식을 입력해 주세요.' };
  }
  if (trimmed.length > MAX_EXPRESSION_LENGTH) {
    return {
      ok: false,
      error: `수식은 최대 ${MAX_EXPRESSION_LENGTH}자까지 입력할 수 있습니다.`,
    };
  }

  const lex = tokenize(trimmed);
  if (!lex.ok) return lex;
  const { tokens } = lex;
  if (tokens.length === 0) {
    return { ok: false, error: '수식을 입력해 주세요.' };
  }

  let pos = 0;
  let depth = 0;

  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (true) {
      const tok = peek();
      if (
        tok &&
        tok.type === 'op' &&
        (tok.value === '+' || tok.value === '-')
      ) {
        consume();
        const right = parseTerm();
        left = tok.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseUnary();
    while (true) {
      const tok = peek();
      if (
        tok &&
        tok.type === 'op' &&
        (tok.value === '*' || tok.value === '/')
      ) {
        consume();
        const right = parseUnary();
        if (tok.value === '/') {
          if (right === 0) {
            throw new Error('0으로 나눌 수 없습니다.');
          }
          left = left / right;
        } else {
          left = left * right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parseUnary(): number {
    const tok = peek();
    if (tok && tok.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      consume();
      const val = parseUnary();
      return tok.value === '-' ? -val : val;
    }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && tok.value === '%') {
        consume();
        val = val / 100;
      } else {
        break;
      }
    }
    return val;
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) {
      throw new Error('수식이 완전하지 않습니다.');
    }
    if (tok.type === 'number') {
      consume();
      return tok.value;
    }
    if (tok.type === 'lparen') {
      depth++;
      if (depth > MAX_PAREN_DEPTH) {
        throw new Error(
          `괄호는 최대 ${MAX_PAREN_DEPTH}단계까지 중첩할 수 있습니다.`,
        );
      }
      consume();
      const val = parseExpression();
      const next = peek();
      if (!next || next.type !== 'rparen') {
        throw new Error('닫히지 않은 괄호가 있습니다.');
      }
      consume();
      depth--;
      return val;
    }
    throw new Error('올바르지 않은 수식 구문입니다.');
  }

  try {
    const value = parseExpression();
    if (pos < tokens.length) {
      return { ok: false, error: '수식 끝에 불필요한 기호가 남아 있습니다.' };
    }
    if (!Number.isFinite(value)) {
      return { ok: false, error: '계산 결과가 유효한 숫자가 아닙니다.' };
    }
    return { ok: true, value };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : '수식을 계산할 수 없습니다.',
    };
  }
}

export function formatFormulaValue(
  value: number,
  format: 'number' | 'krw' | 'percent',
): string {
  if (format === 'krw') {
    return `${Math.round(value).toLocaleString('ko-KR')}원`;
  }
  if (format === 'percent') {
    const rounded = Math.round(value * 100) / 100;
    return `${rounded.toLocaleString('ko-KR')}%`;
  }
  const rounded = Math.round(value * 10000) / 10000;
  return rounded.toLocaleString('ko-KR');
}
