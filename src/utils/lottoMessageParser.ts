export type LottoMessageToken =
  | { type: 'text'; value: string }
  | { type: 'ball'; number: number };

const LOTTO_NUMBER_TAG_REGEX = /(?<!\w)#([1-9]|[1-3][0-9]|4[0-5])\b/g;

/**
 * Splits a plain-text chat message into safe text tokens and Lotto ball tokens (#1 ~ #45).
 * Designed to be rendered directly as React nodes without innerHTML (XSS-safe).
 */
export function parseLottoMessageTokens(text: string): LottoMessageToken[] {
  if (!text) return [];

  const tokens: LottoMessageToken[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(LOTTO_NUMBER_TAG_REGEX)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      tokens.push({
        type: 'text',
        value: text.slice(lastIndex, matchIndex),
      });
    }

    const parsedNum = Number(match[1]);
    if (Number.isInteger(parsedNum) && parsedNum >= 1 && parsedNum <= 45) {
      tokens.push({ type: 'ball', number: parsedNum });
    } else {
      tokens.push({ type: 'text', value: match[0] });
    }

    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < text.length) {
    tokens.push({
      type: 'text',
      value: text.slice(lastIndex),
    });
  }

  return tokens;
}

/**
 * Returns Tailwind CSS classes for official Korean Lotto 6/45 ball color ranges:
 * 1~10: yellow, 11~20: blue, 21~30: red, 31~40: gray, 41~45: green.
 */
export function getLottoBallColorClass(num: number): string {
  if (num >= 1 && num <= 10) {
    return 'bg-amber-400 text-slate-950 ring-amber-500/40 dark:bg-amber-400 dark:text-slate-950';
  }
  if (num >= 11 && num <= 20) {
    return 'bg-blue-500 text-white ring-blue-400/40';
  }
  if (num >= 21 && num <= 30) {
    return 'bg-rose-500 text-white ring-rose-400/40';
  }
  if (num >= 31 && num <= 40) {
    return 'bg-slate-500 text-white ring-slate-400/40 dark:bg-slate-600';
  }
  if (num >= 41 && num <= 45) {
    return 'bg-emerald-500 text-white ring-emerald-400/40';
  }
  return 'bg-surface text-main ring-glass-border';
}
