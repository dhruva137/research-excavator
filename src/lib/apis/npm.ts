/**
 * Npm Search API
 * Checks for mature JS/TS packages by keyword.
 */
export async function searchNpm(keyword: string) {
  try {
    const url = `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(keyword)}&size=3`;
    const res = await fetch(url);
    if (!res.ok) return null;
    
    const data = await res.json();
    return data.objects.map((o: any) => ({
      name: o.package.name,
      version: o.package.version,
      downloads: o.score.detail.popularity * 100, // Estimated popularity
      summary: o.package.description,
      url: o.package.links.npm
    }));
  } catch (err) {
    return null;
  }
}
