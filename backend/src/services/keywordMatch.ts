import { KeywordSeverity } from '@prisma/client';

export interface MatchableKeyword {
  id: number;
  term: string;
  matchType: string; // CONTAINS | EXACT | REGEX
  severity: KeywordSeverity;
  enabled: boolean;
}

export interface MatchResult {
  keywordId: number;
  keywordTerm: string;
  severity: KeywordSeverity;
  matchedText: string;
}

// Match a piece of text against a set of keywords.
// Returns one result per matching keyword.
export function matchKeywords(
  text: string,
  keywords: MatchableKeyword[],
): MatchResult[] {
  if (!text) return [];
  const results: MatchResult[] = [];
  const lower = text.toLowerCase();

  for (const kw of keywords) {
    if (!kw.enabled || !kw.term) continue;
    let hit = false;
    let matched = kw.term;

    switch (kw.matchType.toUpperCase()) {
      case 'EXACT':
        hit = lower === kw.term.toLowerCase();
        break;
      case 'REGEX':
        try {
          const re = new RegExp(kw.term, 'i');
          const m = re.exec(text);
          if (m) {
            hit = true;
            matched = m[0];
          }
        } catch {
          hit = false; // invalid regex -> skip
        }
        break;
      case 'CONTAINS':
      default:
        hit = lower.includes(kw.term.toLowerCase());
        break;
    }

    if (hit) {
      results.push({
        keywordId: kw.id,
        keywordTerm: kw.term,
        severity: kw.severity,
        matchedText: matched,
      });
    }
  }
  return results;
}
