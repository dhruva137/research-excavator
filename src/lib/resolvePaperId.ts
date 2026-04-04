/**
 * Universal Research Resolver
 * Resolves various academic identifiers into a Semantic Scholar compatible ID.
 * Supports: arXiv, DOI, S2ID (hex), Semantic Scholar URLs, and raw paper IDs.
 */
export function resolvePaperId(input: string): string | null {
  if (!input) return null;
  // Strip any query parameters or timestamps added for force-refresh
  let trimmed = input.trim().split('?')[0];

  // 1. arXiv Patterns
  // Raw: 2205.14135, Prefix: arxiv:2205.14135, URL: https://arxiv.org/abs/2205.14135
  const arxivPattern = /(?:arxiv\.org\/(?:abs|pdf)\/|arxiv:)?(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?/i;
  const arxivMatch = trimmed.match(arxivPattern);
  if (arxivMatch && arxivMatch[1]) {
    return `ARXIV:${arxivMatch[1]}`;
  }

  // 2. DOI Patterns
  // Raw: 10.1145/3313831.3376591, URL: https://doi.org/10.1145/3313831.3376591
  const doiPattern = /(?:doi\.org\/|doi:)?(10\.\d{4,9}\/[-._;()\/:A-Z0-9]+)/i;
  const doiMatch = trimmed.match(doiPattern);
  if (doiMatch && doiMatch[1]) {
    return `DOI:${doiMatch[1]}`;
  }

  // 3. Semantic Scholar URL
  if (trimmed.includes('semanticscholar.org/paper')) {
    const s2UrlMatch = trimmed.match(/([0-9a-fA-F]{40})/);
    if (s2UrlMatch) return s2UrlMatch[1];
  }

  // 4. Raw Semantic Scholar ID (40-char hex)
  if (/^[0-9a-fA-F]{40}$/.test(trimmed)) {
    return trimmed;
  }

  // 5. Any Semantic Scholar paper ID format (CorpusID or shorter hex)
  // S2 accepts CorpusId:NNNNN format
  if (/^CorpusID:\d+$/i.test(trimmed)) {
    return trimmed;
  }

  // 6. Raw alphanumeric IDs (Semantic Scholar paper IDs can be various formats)
  // If it looks like a hex string of any length (at least 8 chars), try it as S2 ID
  if (/^[0-9a-fA-F]{8,}$/.test(trimmed)) {
    return trimmed;
  }

  // 7. Fallback: if it's a non-empty string that might be a paper ID, pass it through
  // This lets Semantic Scholar's API try to resolve it
  if (trimmed.length > 5 && !trimmed.includes(' ')) {
    return trimmed;
  }

  return null;
}
