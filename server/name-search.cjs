const normalize = value => String(value || "")
  .normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, " ")
  .trim();

function editDistanceWithin(a, b, maximum) {
  if (Math.abs(a.length - b.length) > maximum) return false;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const current = [i];
    let smallest = i;
    for (let j = 1; j <= b.length; j++) {
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      smallest = Math.min(smallest, current[j]);
    }
    if (smallest > maximum) return false;
    previous = current;
  }
  return previous[b.length] <= maximum;
}

function nameMatchScore(query, names) {
  const needle = normalize(query);
  if (needle.length < 2) return null;
  let best = null;
  for (const raw of names) {
    const candidate = normalize(raw);
    if (!candidate) continue;
    let score = null;
    if (candidate === needle) score = 0;
    else if (candidate.startsWith(needle)) score = 1;
    else if (candidate.includes(needle)) score = 2;
    else {
      const maximum = needle.length >= 6 ? 2 : 1;
      if (candidate.split(" ").some(part => editDistanceWithin(needle, part, maximum))) score = 3;
    }
    if (score !== null) best = best === null ? score : Math.min(best, score);
  }
  return best;
}

module.exports = { nameMatchScore };
