/**
 * Universal Research Resolver
 * Resolves various academic identifiers into a Semantic Scholar compatible ID.
 * Supports: arXiv, DOI, S2ID (hex), Semantic Scholar URLs, PubMed, and raw paper IDs.
 */
export function resolvePaperId(input: string): string | null {
  if (!input) return null;

  // Clean the input: strip whitespace, query params, fragments
  let trimmed = input.trim();
  
  // Remove query parameters (e.g. ?t=1234567890 from cache-busting)
  trimmed = trimmed.split('?')[0];
  // Remove fragments
  trimmed = trimmed.split('#')[0];
  // Remove trailing slashes
  trimmed = trimmed.replace(/\/+$/, '');

  // 1. arXiv Patterns
  // Full URL: https://arxiv.org/abs/2205.14135 or https://arxiv.org/pdf/2205.14135.pdf
  // With version: https://arxiv.org/abs/2205.14135v2
  // Prefix: arxiv:2205.14135
  // Raw: 2205.14135
  const arxivUrlPattern = /(?:https?:\/\/)?(?:www\.)?arxiv\.org\/(?:abs|pdf)\/(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?/i;
  const arxivUrlMatch = trimmed.match(arxivUrlPattern);
  if (arxivUrlMatch && arxivUrlMatch[1]) {
    return `ARXIV:${arxivUrlMatch[1]}`;
  }

  // arXiv prefix format: arxiv:2205.14135
  const arxivPrefixPattern = /^arxiv:(\d{4}\.\d{4,5})(?:v\d+)?$/i;
  const arxivPrefixMatch = trimmed.match(arxivPrefixPattern);
  if (arxivPrefixMatch && arxivPrefixMatch[1]) {
    return `ARXIV:${arxivPrefixMatch[1]}`;
  }

  // Raw arXiv ID: 2205.14135 (just the number)
  const arxivRawPattern = /^(\d{4}\.\d{4,5})(?:v\d+)?$/;
  const arxivRawMatch = trimmed.match(arxivRawPattern);
  if (arxivRawMatch && arxivRawMatch[1]) {
    return `ARXIV:${arxivRawMatch[1]}`;
  }

  // 2. DOI Patterns
  // Full URL: https://doi.org/10.1145/3313831.3376591
  // dx.doi.org variant: https://dx.doi.org/10.1145/xxx
  // Prefix: doi:10.1145/3313831.3376591
  // Raw: 10.1145/3313831.3376591
  const doiUrlPattern = /(?:https?:\/\/)?(?:www\.)?(?:dx\.)?doi\.org\/(10\.\d{4,9}\/[^\s]+)/i;
  const doiUrlMatch = trimmed.match(doiUrlPattern);
  if (doiUrlMatch && doiUrlMatch[1]) {
    return `DOI:${doiUrlMatch[1]}`;
  }

  const doiPrefixPattern = /^doi:(10\.\d{4,9}\/[^\s]+)/i;
  const doiPrefixMatch = trimmed.match(doiPrefixPattern);
  if (doiPrefixMatch && doiPrefixMatch[1]) {
    return `DOI:${doiPrefixMatch[1]}`;
  }

  const doiRawPattern = /^(10\.\d{4,9}\/[^\s]+)$/;
  const doiRawMatch = trimmed.match(doiRawPattern);
  if (doiRawMatch && doiRawMatch[1]) {
    return `DOI:${doiRawMatch[1]}`;
  }

  // 3. Semantic Scholar URL
  // https://www.semanticscholar.org/paper/Llama-2-Open-Foundation-.../HASH
  if (trimmed.includes('semanticscholar.org/paper')) {
    const s2UrlMatch = trimmed.match(/([0-9a-fA-F]{40})/);
    if (s2UrlMatch) return s2UrlMatch[1];
    // Also try matching the last path segment
    const segments = trimmed.split('/');
    const lastSeg = segments[segments.length - 1];
    if (lastSeg && lastSeg.length > 5) return lastSeg;
  }

  // 4. PubMed URLs
  // https://pubmed.ncbi.nlm.nih.gov/12345678/
  const pubmedPattern = /(?:https?:\/\/)?(?:www\.)?pubmed\.ncbi\.nlm\.nih\.gov\/(\d+)/i;
  const pubmedMatch = trimmed.match(pubmedPattern);
  if (pubmedMatch && pubmedMatch[1]) {
    return `PMID:${pubmedMatch[1]}`;
  }

  // 5. Raw Semantic Scholar ID (40-char hex)
  if (/^[0-9a-fA-F]{40}$/.test(trimmed)) {
    return trimmed;
  }

  // 6. CorpusID format
  if (/^CorpusID:\d+$/i.test(trimmed)) {
    return trimmed;
  }

  // 7. Raw hex string (at least 8 chars) — try as S2 ID
  if (/^[0-9a-fA-F]{8,}$/.test(trimmed)) {
    return trimmed;
  }

  // 8. ACL Anthology URLs
  // https://aclanthology.org/2023.acl-long.1/
  const aclPattern = /(?:https?:\/\/)?(?:www\.)?aclanthology\.org\/([^\s/]+)/i;
  const aclMatch = trimmed.match(aclPattern);
  if (aclMatch && aclMatch[1]) {
    return `ACL:${aclMatch[1]}`;
  }

  // 9. Fallback: if it's a non-empty string without spaces, pass it through
  // This lets Semantic Scholar's API try to resolve it
  if (trimmed.length > 3 && !trimmed.includes(' ')) {
    return trimmed;
  }

  return null;
}
