export function parseArxivId(input: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  
  // Patterns to match:
  // 1. Raw ID: 2205.14135 or 2205.14135v1
  // 2. Prefix: arxiv:2205.14135
  // 3. URLs: https://arxiv.org/abs/2205.14135v2 or http://arxiv.org/pdf/2205.14135.pdf

  const pattern = /(?:arxiv\.org\/(?:abs|pdf)\/|arxiv:)?(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?/i;
  
  const match = trimmed.match(pattern);
  if (match && match[1]) {
    return match[1];
  }
  return null;
}
