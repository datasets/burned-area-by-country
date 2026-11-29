# Provenance

All files were fetched on 2026-11-29 with the User-Agent `datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)`, by `scripts/fetch.mjs` (data files and API responses) or by hand with `curl` (the three HTML pages). Every request was answered with HTTP 200. No key or login is needed. The GWIS terms (below) were read before any data was downloaded.

GWIS renames the burned area download each year (`MCD64A1_burned_area_full_dataset_2002_<last year>.zip`); `scripts/fetch.mjs` tries the newest year first, so a refresh replaces the zip, and `archive/sources.json` records the file of the latest fetch with its SHA-256. The table below is the first release (data to 2025).

| File | sha256 |
|---|---|
| `MCD64A1_burned_area_full_dataset_2002_2025.zip` | 279a356d9ef925de9d3225081012cbcc2d98e515988ead438b3294d5bdd6349f |
| `user_guide_2025.pdf` | 13fe9b3b7a9c12dd90529b9aea3084df4eeb324a96f391ca88cad49b25b7c595 |
| `GF_README.txt` | 0a0b8a8ff1c070e77d9fae8e6ea44ad5aac2d1ba26e23ed49590ee0916470027 |
| `effis-data-license.html` | 45ada44c9887dd982d7b5a4b526ab99ea9a838624e82647cd516c34a0c10c062 |
| `gwis-data-license.html` | 42efca35bd17e66670c9b3a6e72a80091c0505c4c0e151e1f593525cc754da2b |
| `gwis-technical-background-burnt-areas.html` | d637b2eed92dd8aa10dbe9df70d66d6438d36ad86221a63dc16c5331602ad57c |
| `gwis-countries.json` | 51e453837ad23ca58d1c3b63de5580a4f12186f395d86797646f2b4828c22610 |
| `gwis-api/banf-UN_AFR.json` | f68479015c24988f8fd8bd3f9502f723a0a7efbdf285542ce799dc3bdbc6a752 |
| `gwis-api/banf-UN_AME.json` | 6b5de8ebbbac48fb02127d6535c0f811798b8928defb00b16615be11dcf9736e |
| `gwis-api/banf-UN_ASI.json` | b2d9b7a1118e27b2d57a89d0bc32fba8e4e485ece74987b31720297152b6fd49 |
| `gwis-api/banf-UN_EUR.json` | 14ea9b302eea61d69c1e015ee18f5ba5945dae5f6ab4ca6d283a8d1c050c4826 |
| `gwis-api/banf-UN_OCE.json` | 0b707b1a6a2ec1cdd052f921bde7cd7145dba7cabce57c0aa0b81f6e07ebeb94 |
| `gwis-api/banf-WORLD.json` | 462fa3565e78ce03b9822b99f1fe1b2eef89bd28f0654d1d629a44ffe0bbafde |

URLs:

- `MCD64A1_burned_area_full_dataset_2002_2025.zip`: https://gwis.jrc.ec.europa.eu/downloads/country.profile/MCD64A1_burned_area_full_dataset_2002_2025.zip, linked from the Country Profile app's Documents/Downloads section (https://gwis.jrc.ec.europa.eu/apps/country.profile/) as "MODIS Global Monthly Burned Area": "Monthly burned area [ha] by landcover class for years 2002-2025 for all countries and sub-country administrative units (GADM level 0 and level 1 administrative units). The dataset is in tabular format (csv) and is derived from the MCD64A1 burned area product." One CSV inside (65.7 MB, dated 25 August 2026): columns `year, month, gid_0, country, gid_1, region, forest, savannas, shrublands_grasslands, croplands, other`; 1,039,680 rows, one per GADM level-1 region (gid_1) and month, 2002-01 to 2025-12, no duplicates, no negative or missing values. There are no level-0 rows: country totals are sums of regions.
- `user_guide_2025.pdf`: https://gwis.jrc.ec.europa.eu/downloads/country.profile/user_guide_2025.pdf. Section 9 documents the inputs (MCD64A1; MCD12Q1 v061 land cover with the class crosswalk in Table 1; GADM v3.6 boundaries) and processing.
- `GF_README.txt`: https://gwis.jrc.ec.europa.eu/downloads/country.profile/GF_README.txt (README for GWIS's GlobFire fire-perimeter release; kept for the note on MCD64A1 Collection 6.1 and the 463 m grid; GlobFire fire counts are not used here).
- `gwis-technical-background-burnt-areas.html`: https://gwis.jrc.ec.europa.eu/about-gwis/technical-background/burnt-areas.
- `gwis-data-license.html`: https://gwis.jrc.ec.europa.eu/about-gwis/data-license. `effis-data-license.html`: https://forest-fire.emergency.copernicus.eu/about-effis/data-license (same text; the Country Profile API is served from the EFFIS domain).
- `gwis-countries.json`: https://cprof.effis.emergency.copernicus.eu/api/v3/countries?env=PROD, GWIS's country list with each country's UN continent code, used for the `continent` column.
- `gwis-api/banf-<AOI>.json`: https://cprof.effis.emergency.copernicus.eu/api/v3/banf?level=AOI&value=<AOI>&year=2025&yearFrom=2002&yearTo=2025&datasource=modis&env=PROD for WORLD, UN_AFR, UN_AME, UN_ASI, UN_EUR and UN_OCE: the JSON the Country Profile app draws its charts from. `banfyear[].lc_tot` is yearly burned area (ha) and `lc1`-`lc5` the land cover classes (forest, savannas, shrublands/grasslands, croplands, other). The build checks our sums against these. (These responses also hold GlobFire fire counts and sizes, `ba_count` and `ba_area_ha`, and a "No data" percentage, `unmapped`; none is used.)

Notes:

- The CSV's 228 `gid_0` codes are GADM v3.6 codes (ISO 3166-1 alpha-3 except XAD, XKO, XNC). GWIS's country list contains 251 entries: 24 have no rows in the monthly download, while Northern Cyprus (XNC) appears in the download but not in the country list.
- The continent aggregates match GWIS's archived totals within floating-point error. Northern Cyprus (XNC) is absent from GWIS's country-to-continent list; its raw total is 7,706.247 ha over 2002-2025. We leave its `continent` empty and include it only in World, reproducing the archived GWIS aggregates.
- The user guide (9.1.1) says the statistics use "MODIS Collection 6" MCD64A1; the GlobFire README says its 2026 release uses Collection 6.1. We cite the user guide and the zip's own description and do not assert a collection number for the burned area table.
- Source hectare values are generally expressed to 0.001 ha, sometimes with floating-point serialization tails. The build sums them using JavaScript floating-point numbers and rounds outputs to whole hectares; values at half-hectare thresholds can differ by 1 ha from exact-decimal aggregation.

## Licence

From the GWIS data licence page, https://gwis.jrc.ec.europa.eu/about-gwis/data-license (archived copy above), quoted verbatim:

> Copyright © European Union, 1995-2025
>
> The Commission's reuse policy is implemented by the Commission Decision of 12 December 2011 on the reuse of Commission documents.
>
> Unless otherwise indicated (e.g. in individual copyright notices), content owned by the EU on this website is licensed under the Creative Commons Attribution 4.0 International (CC BY 4.0) licence. This means that reuse is allowed, provided appropriate credit is given and changes are indicated.
>
> You may be required to clear additional rights if a specific content depicts identifiable private individuals or includes third-party works. To use or reproduce content that is not owned by the EU, you may need to seek permission directly from the right-holders. Software or documents covered by industrial property rights, such as patents, trade marks, registered designs, logos and names, are excluded from the Commission's reuse policy and are not licensed to you.

The GWIS "Data and services" page (https://gwis.jrc.ec.europa.eu/applications/data-and-services) says: "By using the data provided you acknowledge the following terms of use under this license", linking to the same page. The download carries no separate copyright notice. The statistics are the JRC's own product, computed from NASA's MCD64A1 and MCD12Q1 satellite products and GADM v3.6 boundaries. GADM's own licence limits redistribution of its boundary files; no boundaries are redistributed here, only the JRC's area sums with the country names and codes GWIS publishes alongside them. Nothing in the terms forbids automated download or redistribution. We label the licence CC-BY-4.0. Changes made: monthly regional values summed to annual country, continent and world totals, rounded to whole hectares; continent added from GWIS's country list.
