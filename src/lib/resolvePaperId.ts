/**
 * Universal Research Resolver
 * Resolves various academic identifiers into a Semantic Scholar compatible ID.
 * Supports: arXiv, DOI, S2ID (hex), and raw URLs.
 */
export function resolvePaperId(input: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();

  // 1. arXiv Patterns
  // Raw: 2205.14135, Prefix: arxiv:2205.14135, URL: https://arxiv.org/abs/2205.14135
  const arxivPattern = /(?:arxiv\.org\/(?:abs|pdf)\/|arxiv:)?(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?/i;
  const arxivMatch = trimmed.match(arxivPattern);
  if (arxivMatch && arxivMatch[1]) {
    return `ARXIV:${arxivMatch[1]}`;
  }

  // 2. DOI Patterns
  // Raw: 10.1145/3313831.3376591, URL: https://doi.org/10.1145/3313831.3376591
  const doiPattern = /(?:doi\.org\/|doi:)?(10\.\d{4,9}\/[-._;()/:A-Z0-9]+)/i;
  const doiMatch = trimmed.match(doiPattern);
  if (doiMatch && doiMatch[1]) {
    return `DOI:${doiMatch[1]}`;
  }

  // 3. Semantic Scholar ID / URL Patterns
  if (/^[0-9a-fA-F]{40}$/.test(trimmed)) {
    return trimmed;
  }
  
  if (trimmed.includes('semanticscholar.org/paper')) {
    // Extract 40-char hex from URL
    const s2UrlMatch = trimmed.match(/([0-9a-fA-F]{40})/);
    if (s2UrlMatch) return s2UrlMatch[1];
  }

  return null;
}
