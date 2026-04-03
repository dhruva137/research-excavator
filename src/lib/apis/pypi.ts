/**
 * PyPI Search API
 * Checks for mature Python packages by keyword.
 */
export async function searchPypi(keyword: string) {
  try {
    const url = `https://pypi.org/pypi/${encodeURIComponent(keyword.toLowerCase())}/json`;
    const res = await fetch(url);
    if (!res.ok) return null;
    
    const data = await res.json();
    return {
      name: data.info.name,
      version: data.info.version,
      downloads: -1, // PyPI JSON API doesn't provide dls, but existence of JSON means it's a real pkg
      summary: data.info.summary,
      url: data.info.package_url
    };
  } catch (err) {
    return null;
  }
}
