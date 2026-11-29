// Fetches the GWIS (EU JRC Global Wildfire Information System) country-profile
// burned area download and the GWIS statistics used to cross-check the build.
//
// The download is "MODIS Global Monthly Burned Area": monthly burned area (ha) by
// land cover class for every GADM level-1 region, 2002 to the latest complete
// year, derived from NASA's MODIS MCD64A1 burned area product. GWIS renames the
// file each year (MCD64A1_burned_area_full_dataset_2002_<lastyear>.zip), so this
// script looks for the newest year first and keeps the one it finds.
//
// Usage: node scripts/fetch.mjs
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, unlinkSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const UA = 'datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ARCHIVE = join(ROOT, 'archive');
const DL = 'https://gwis.jrc.ec.europa.eu/downloads/country.profile';
const API = 'https://cprof.effis.emergency.copernicus.eu/api/v3';
const FIRST_YEAR = 2002;
const REGIONS = ['WORLD', 'UN_AFR', 'UN_AME', 'UN_ASI', 'UN_EUR', 'UN_OCE'];

async function get(url, { optional = false } = {}) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    if (res.status === 404 || res.status === 403) {
      if (optional) return null;
      throw new Error(`${url}: HTTP ${res.status}`);
    }
    if (attempt === 3) {
      if (optional) return null;
      throw new Error(`${url}: HTTP ${res.status}`);
    }
    await new Promise((r) => setTimeout(r, 5000 * attempt));
  }
}

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const sourcesPath = join(ARCHIVE, 'sources.json');
const previous = existsSync(sourcesPath) ? JSON.parse(readFileSync(sourcesPath, 'utf8')) : null;
const minYear = previous ? previous.last_year : 2025;

// 1. The newest burned area download.
let zip = null;
let lastYear = null;
for (let y = new Date().getUTCFullYear(); y >= minYear; y--) {
  const name = `MCD64A1_burned_area_full_dataset_${FIRST_YEAR}_${y}.zip`;
  zip = await get(`${DL}/${name}`, { optional: true });
  if (zip) { lastYear = y; break; }
}
if (!zip) throw new Error(`No GWIS MCD64A1 download found for ${FIRST_YEAR}_${minYear} or later`);
const zipName = `MCD64A1_burned_area_full_dataset_${FIRST_YEAR}_${lastYear}.zip`;
for (const f of readdirSync(ARCHIVE)) {
  if (/^MCD64A1_burned_area_full_dataset_.*\.zip$/.test(f) && f !== zipName) unlinkSync(join(ARCHIVE, f));
}
writeFileSync(join(ARCHIVE, zipName), zip);
console.log(`${zipName}: ${zip.length} bytes`);

// 2. Documentation that travels with the download (kept if it fails).
const readme = await get(`${DL}/GF_README.txt`, { optional: true });
if (readme) writeFileSync(join(ARCHIVE, 'GF_README.txt'), readme);
for (let y = lastYear; y >= 2025; y--) {
  const guide = await get(`${DL}/user_guide_${y}.pdf`, { optional: true });
  if (guide) {
    for (const f of readdirSync(ARCHIVE)) if (/^user_guide_\d{4}\.pdf$/.test(f) && f !== `user_guide_${y}.pdf`) unlinkSync(join(ARCHIVE, f));
    writeFileSync(join(ARCHIVE, `user_guide_${y}.pdf`), guide);
    break;
  }
}

// 3. GWIS's own country list (continent codes) and its yearly totals for the
//    world and the five continents, from the API behind the GWIS Country
//    Profile app. The build checks its sums against these.
const countries = await get(`${API}/countries?env=PROD`);
writeFileSync(join(ARCHIVE, 'gwis-countries.json'), countries);
mkdirSync(join(ARCHIVE, 'gwis-api'), { recursive: true });
for (const r of REGIONS) {
  const url = `${API}/banf?level=AOI&value=${r}&year=${lastYear}&yearFrom=${FIRST_YEAR}&yearTo=${lastYear}&datasource=modis&env=PROD`;
  const body = await get(url);
  JSON.parse(body.toString('utf8'));
  writeFileSync(join(ARCHIVE, 'gwis-api', `banf-${r}.json`), body);
  await new Promise((res) => setTimeout(res, 1000));
}

const zipHash = sha256(zip);
const unchanged = previous && previous.zip === zipName && previous.zip_sha256 === zipHash;
writeFileSync(sourcesPath, JSON.stringify({
  zip: zipName,
  zip_url: `${DL}/${zipName}`,
  zip_sha256: zipHash,
  first_year: FIRST_YEAR,
  last_year: lastYear,
  api: API,
  retrieved: unchanged ? previous.retrieved : new Date().toISOString().slice(0, 10),
}, null, 2) + '\n');
console.log(unchanged ? 'Download unchanged since last fetch' : `Fetched GWIS data ${FIRST_YEAR}-${lastYear}`);
