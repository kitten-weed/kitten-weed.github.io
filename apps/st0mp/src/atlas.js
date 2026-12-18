/* ST0MP atlas loader. Reads the generated data/atlas.json (4,458 Polyfork files). */
export async function loadAtlas() {
  const res = await fetch('./data/atlas.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error(`atlas.json ${res.status}`);
  const data = await res.json();
  const cityById = new Map(data.cities.map((c) => [c.id, c]));
  const threatById = new Map(data.threats.map((t) => [t.id, t]));
  const fileInfo = new Map();
  for (const f of data.files) {
    fileInfo.set(f[0], { slug: f[0], title: f[1], room: f[2], role: f[3] });
  }
  const cityOrder = data.cities.map((c) => c.id);
  return {
    raw: data,
    cities: data.cities,
    cityOrder,
    cityById,
    threatById,
    threats: data.threats,
    total: data.total,
    fileInfo,
    getCity(id) { return cityById.get(id) || data.cities[0]; },
    getThreat(id) { return threatById.get(id); },
    info(slug) { return fileInfo.get(slug) || { slug, title: slug, room: '?', role: '?' }; },
  };
}
