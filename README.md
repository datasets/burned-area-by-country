Annual burned area in hectares by country and land cover, 2002–2025, from NASA MODIS via EU JRC GWIS. Includes agricultural and prescribed burns, misses many small fires, and measures burned area rather than wildfire damage.

## Coverage and sources

How much land burned each year in 228 countries and territories covered by the GWIS download, and in each continent and the world, from 2002 to 2025, as detected by NASA's MODIS satellite burned area product (MCD64A1). Area is in hectares (1 hectare = 0.01 km²), split into five land cover classes: forest, savannas, shrublands/grasslands, croplands and other. DataHub sums these tables from the monthly regional download published by the EU Joint Research Centre's Global Wildfire Information System (GWIS).

This is satellite-detected burned area: every burn the satellite maps, including agricultural burning, prescribed burns and savanna fires, and not only wildfires. It is not a measure of wildfire damage, and it misses many small fires (see Caveats).

## What stands out

Satellites detected 332.9 million hectares of burned land worldwide in 2025. That is 16.2% below the 2002-2025 average of 397.4 million hectares, and the second-lowest year in the 24-year record, after 2022 (330.5 million). The 2016-2025 average (356.7 million hectares a year) is 19% below the 2002-2011 average (439.4 million).

In 2025 Australia had the most burned area (50.6 million hectares, 15.2% of the world total), followed by Angola (34.8 million), the Democratic Republic of the Congo (31.0 million), South Sudan (26.6 million) and Zambia (22.8 million). Africa accounted for 67.7% of the world's burned area, 88.5% of it in the savanna and shrubland/grassland classes.

## Data

`data/burned-area-by-country.csv`: one row per country or territory and year, 228 countries and territories × 24 years (5,472 rows).

- `country_code`: GADM v3.6 level-0 code, which is the ISO 3166-1 alpha-3 code except XAD (Akrotiri and Dhekelia), XKO (Kosovo) and XNC (Northern Cyprus).
- `country`: name preserved from GWIS's archived monthly download; names can differ from GWIS's country-list API. `continent`: GWIS's continent (Africa, Americas, Asia, Europe, Oceania); empty for Northern Cyprus, which GWIS counts in the world total but in no continent.
- `year`: calendar year.
- `burned_area_ha`: total burned area in the year, hectares.
- `forest_ha`, `savannas_ha`, `shrublands_grasslands_ha`, `croplands_ha`, `other_ha`: burned area in each land cover class, hectares.

`data/burned-area-by-region.csv`: the same columns for the world and the five continents, 6 × 24 years (144 rows). These are summed from unrounded values, so adding up the rounded country rows can differ from them by a few hectares.

All values are rounded to whole hectares. The land cover columns are rounded separately, so they can add up to the total plus or minus 3 hectares. A year with no detected burning is 0. 37 countries and territories have 0 in every year, where MODIS detected no burned pixels: mostly small islands and small states, plus Bahrain, Qatar, the United Arab Emirates, Western Sahara and Luxembourg.

**How it is built.** GWIS publishes monthly burned area by land cover for every GADM level-1 region (state, province). `scripts/build.mjs` sums regions to countries and months to calendar years, and countries to continents (using GWIS's own country-to-continent list) and the world. Each build checks that the world and continent totals, by land cover class, equal the totals GWIS publishes in its Country Profile application within 1 hectare for every year. They match.

**Land cover classes** come from GWIS, which maps the MODIS MCD12Q1 v061 land cover product (IGBP scheme) to five classes: forest (IGBP classes 1-5), savannas (8 woody savannas, 9 savannas), shrublands/grasslands (6 closed shrublands, 7 open shrublands, 10 grasslands), croplands (12 croplands, 14 cropland/natural vegetation mosaics) and other (11 permanent wetlands, 13 urban, 15 snow and ice, 16 barren, 17 water, unclassified).

## Caveats

- **Burned area, not wildfires.** MCD64A1 maps any land surface that burned, whatever the cause: deliberate agricultural and pasture burning, prescribed burns, and savanna and grassland fires, as well as wildfires. In 2025, 74.9% of the world's burned area was savanna or shrubland/grassland in Africa or Australia. A large burned area is not the same as large damage, and a small one does not mean no damaging fires.
- **Small fires are undercounted.** MCD64A1 has a 500 m grid (463 m in practice; one pixel is about 21 hectares). The GWIS user guide cites a global validation of MODIS Collection 6 MCD64A1 against higher-resolution imagery that found a 40.2% commission error and a 72.6% omission error (Boschetti et al. 2019): much burned land, especially small and cropland fires, is not detected. These are global estimates from a Collection 6 validation using Landsat observations acquired in March 2014-March 2015, not measured error rates for each country-year or a correction factor for 2025. Omission means reference burned area was missed; commission means mapped burned area was incorrectly classified. The study found a net global undercount, but individual country-year values are not guaranteed lower bounds. Comparisons should account for differences in detection accuracy by region and land cover. Use the series for comparisons over time and between large areas, not as an exact count.
- **Clouds and gaps.** Persistent cloud and other observation gaps leave some pixels unmapped in some months; burns under them are not counted.
- **Country coverage.** The download contains 228 countries and territories. Some territories, including the Maldives, Kiribati, Monaco and the Falkland Islands, have no rows in this download. The archived GWIS world totals match the sum of the included areas. Boundaries are GADM v3.6, not official boundaries, and some disputed areas are listed separately (Kosovo, Northern Cyprus, Akrotiri and Dhekelia).
- **Revisions.** Values may change in later GWIS releases. These tables come from one archived monthly burned-area download. The archived documentation does not establish that every year has identical inputs and processing. GWIS's fire counts from its separate GlobFire fire-event database are not included here.

## Source and licence

European Commission, Joint Research Centre, Global Wildfire Information System (GWIS), Country Profile application: "MODIS Global Monthly Burned Area", monthly burned area (ha) by land cover class for all countries and GADM level-1 regions, 2002-2025, derived from the MCD64A1 burned area product. Download: https://gwis.jrc.ec.europa.eu/downloads/country.profile/MCD64A1_burned_area_full_dataset_2002_2025.zip (from https://gwis.jrc.ec.europa.eu/apps/country.profile/). Method: GWIS Country Profile user guide 2025, https://gwis.jrc.ec.europa.eu/downloads/country.profile/user_guide_2025.pdf. The underlying satellite product is NASA's MODIS burned area product MCD64A1 (Giglio, L., Boschetti, L., Roy, D.P., Humber, M.L. and Justice, C.O., 2018. The Collection 6 MODIS burned area mapping algorithm and product. Remote Sensing of Environment, 217, 72-85), https://modis-land.gsfc.nasa.gov/burn.html.

Licence: CC BY 4.0. The GWIS data licence (https://gwis.jrc.ec.europa.eu/about-gwis/data-license) says: "Unless otherwise indicated (e.g. in individual copyright notices), content owned by the EU on this website is licensed under the Creative Commons Attribution 4.0 International (CC BY 4.0) licence." Credit: "Data: EU JRC Global Wildfire Information System (GWIS), from NASA MODIS MCD64A1; CC BY 4.0." Changes made: monthly regional values summed to annual country, continent and world totals and rounded to whole hectares.

This dataset is updated annually: a monthly job checks GWIS for a new download (GWIS adds each complete year, which needs about two months of MODIS processing; the 2025 file is dated August 2026), rebuilds the CSVs with `scripts/build.mjs` and checks the totals against GWIS's published figures. Data in this version run to 2025, retrieved 29 November 2026.
