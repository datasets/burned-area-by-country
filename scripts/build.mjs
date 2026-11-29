// Builds data/burned-area-by-country.csv and data/burned-area-by-region.csv from
// the archived GWIS MODIS (MCD64A1) monthly burned area download.
//
// The source has one row per GADM level-1 region and month, with burned area in
// hectares in five land cover classes. We sum regions to countries (GADM level
// 0) and months to calendar years, and countries to continents and the world.
//
// Checks (the build fails if any fails):
// - the source header is the one we expect, and no value is negative or missing;
// - every country has every month of every year exactly once per region;
// - world and continent totals equal GWIS's own published totals (archived API
//   responses) within 1 ha;
// - in every output row the five land cover columns sum to the total within 3 ha
//   (each is rounded to whole hectares separately).
//
// Usage: node scripts/build.mjs   (needs `unzip` on the PATH)
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ARCHIVE = join(ROOT, 'archive');
const sources = JSON.parse(readFileSync(join(ARCHIVE, 'sources.json'), 'utf8'));
const { first_year: Y0, last_year: Y1 } = sources;
const LC = ['forest', 'savannas', 'shrublands_grasslands', 'croplands', 'other'];
const HEADER = ['year', 'month', 'gid_0', 'country', 'gid_1', 'region', ...LC];
const CONTINENTS = { UN_AFR: 'Africa', UN_AME: 'Americas', UN_ASI: 'Asia', UN_EUR: 'Europe', UN_OCE: 'Oceania' };

function fail(msg) { console.error(`BUILD CHECK FAILED: ${msg}`); process.exit(1); }

function parseLine(line) {
  const out = []; let cur = ''; let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

const csvCell = (v) => (/[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));

// 1. Read the source CSV straight out of the zip.
const text = execFileSync('unzip', ['-p', join(ARCHIVE, sources.zip)], { maxBuffer: 512 * 1024 * 1024 }).toString('utf8');
const lines = text.split(/\r?\n/).filter((l) => l.length);
const header = parseLine(lines[0]);
if (header.join(',') !== HEADER.join(',')) fail(`unexpected header ${header.join(',')}`);

const countries = new Map(); // gid_0 -> { name, years: Map(year -> [5 sums]) }
const seen = new Set();
const monthsPerCountry = new Map();
for (let i = 1; i < lines.length; i++) {
  const f = parseLine(lines[i]);
  if (f.length !== HEADER.length) fail(`line ${i + 1}: ${f.length} fields`);
  const [ys, ms, gid0, cname, gid1] = f;
  const year = Number(ys); const month = Number(ms);
  if (!Number.isInteger(year) || year < Y0 || year > Y1) fail(`line ${i + 1}: year ${ys}`);
  if (!Number.isInteger(month) || month < 1 || month > 12) fail(`line ${i + 1}: month ${ms}`);
  if (!/^[A-Z]{3}$/.test(gid0)) fail(`line ${i + 1}: gid_0 ${gid0}`);
  const key = `${year}|${month}|${gid1}`;
  if (seen.has(key)) fail(`duplicate row ${key}`);
  seen.add(key);
  const vals = f.slice(6).map((v) => {
    const n = Number(v);
    if (v === '' || !Number.isFinite(n) || n < 0) fail(`line ${i + 1}: bad value "${v}"`);
    return n;
  });
  let c = countries.get(gid0);
  if (!c) { c = { name: cname, years: new Map(), regions: new Set() }; countries.set(gid0, c); }
  if (c.name !== cname) fail(`${gid0} has two names: ${c.name}, ${cname}`);
  c.regions.add(gid1);
  if (!c.years.has(year)) c.years.set(year, [0, 0, 0, 0, 0]);
  const acc = c.years.get(year);
  vals.forEach((v, k) => { acc[k] += v; });
  const mk = `${gid0}|${gid1}`;
  monthsPerCountry.set(mk, (monthsPerCountry.get(mk) || 0) + 1);
}
const expectedMonths = (Y1 - Y0 + 1) * 12;
for (const [k, n] of monthsPerCountry) if (n !== expectedMonths) fail(`${k} has ${n} months, expected ${expectedMonths}`);

// 2. Continents from GWIS's own country list.
const gwisCountries = JSON.parse(readFileSync(join(ARCHIVE, 'gwis-countries.json'), 'utf8'));
const continentOf = new Map(gwisCountries.map((c) => [c.iso3, CONTINENTS[c.continent_code] || '']));
const noContinent = [...countries.keys()].filter((g) => !continentOf.get(g));

// 3. Country rows.
const round = (x) => Math.round(x);
const countryRows = [];
const regionSums = new Map(); // `${region}|${year}` -> [5]
const addTo = (key, vals) => {
  if (!regionSums.has(key)) regionSums.set(key, [0, 0, 0, 0, 0]);
  const a = regionSums.get(key); vals.forEach((v, k) => { a[k] += v; });
};
for (const [gid0, c] of [...countries].sort((a, b) => a[0].localeCompare(b[0]))) {
  const continent = continentOf.get(gid0) || '';
  for (let y = Y0; y <= Y1; y++) {
    const v = c.years.get(y);
    if (!v) fail(`${gid0} missing year ${y}`);
    const total = v.reduce((s, x) => s + x, 0);
    countryRows.push([gid0, c.name, continent, y, round(total), ...v.map(round)]);
    addTo(`World|${y}`, v);
    if (continent) addTo(`${continent}|${y}`, v);
  }
}

// 4. World and continent rows, checked against GWIS's published totals.
const regionRows = [];
for (const [code, region] of [['WORLD', 'World'], ...Object.entries(CONTINENTS)]) {
  const api = JSON.parse(readFileSync(join(ARCHIVE, 'gwis-api', `banf-${code}.json`), 'utf8')).banfyear;
  const apiByYear = new Map(api.map((r) => [r.year, r]));
  for (let y = Y0; y <= Y1; y++) {
    const v = regionSums.get(`${region}|${y}`);
    const total = v.reduce((s, x) => s + x, 0);
    const a = apiByYear.get(y);
    if (!a) fail(`GWIS API has no ${code} total for ${y}`);
    if (Math.abs(a.lc_tot - total) > 1) fail(`${region} ${y}: our ${total.toFixed(1)} ha vs GWIS ${a.lc_tot} ha`);
    LC.forEach((_, k) => {
      if (Math.abs(a[`lc${k + 1}`] - v[k]) > 1) fail(`${region} ${y} ${LC[k]}: our ${v[k]} vs GWIS ${a[`lc${k + 1}`]}`);
    });
    regionRows.push([region, y, round(total), ...v.map(round)]);
  }
}

// 5. Rounded parts add up to the rounded total.
for (const r of countryRows) { const s = r.slice(5).reduce((a, b) => a + b, 0); if (Math.abs(s - r[4]) > 3) fail(`parts vs total ${r.slice(0, 4)}`); }
for (const r of regionRows) { const s = r.slice(3).reduce((a, b) => a + b, 0); if (Math.abs(s - r[2]) > 3) fail(`parts vs total ${r.slice(0, 2)}`); }

const cols = ['burned_area_ha', ...LC.map((k) => `${k}_ha`)];
writeFileSync(join(ROOT, 'data', 'burned-area-by-country.csv'),
  [['country_code', 'country', 'continent', 'year', ...cols].join(','), ...countryRows.map((r) => r.map(csvCell).join(','))].join('\n') + '\n');
writeFileSync(join(ROOT, 'data', 'burned-area-by-region.csv'),
  [['region', 'year', ...cols].join(','), ...regionRows.map((r) => r.map(csvCell).join(','))].join('\n') + '\n');

console.log(`${countries.size} countries x ${Y1 - Y0 + 1} years = ${countryRows.length} country rows; ${regionRows.length} region rows`);
console.log(`World and continent totals match GWIS's published totals within 1 ha for ${Y0}-${Y1}`);
if (noContinent.length) console.log(`No GWIS continent (counted in World only): ${noContinent.join(', ')}`);
