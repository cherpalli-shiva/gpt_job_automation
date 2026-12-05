# Career reference datasets

These catalogs are searched by the authenticated `/api/v1/reference-data/{catalog}` API and the same-origin web adapter. The browser receives at most 50 results per request and follows `next_offset` for more. The app loads geography by selected country and city shards by selected state. Institution search combines name, aliases, acronym and location. It can filter by country and state, and choosing a result copies available address fields into an editable profile record. Selecting **Other — Add institution manually** leaves the name and address editable without a directory ID.

## Coverage and provenance

The checked-in [manifest](../services/resume-enhancer/reference/manifest.json) records inputs, import counts and SHA-256 checksums for the December 5, 2026 UTC snapshot.

| Catalog | Version and actual imported coverage | Source and license |
| --- | --- | --- |
| US institutions | NCES IPEDS **HD2024**, all **6,072** directory rows. **5,934** are indexed under US, with the other rows indexed under their reported territories or associated states. Includes all sectors, levels and available campus rows, and preserves UNITID, reported names, aliases and addresses. HD2025 did not resolve at the official download URL during this import. | [NCES IPEDS use the data](https://nces.ed.gov/ipeds/use-the-data) · [HD2024 archive](https://nces.ed.gov/ipeds/datacenter/data/HD2024.zip). U.S. federal statistical data. |
| India and international institutions | ROR **v2.16**, **26,896** active education organizations outside the US and locations covered by IPEDS. **2,348** of those are in India. Combined directories contain **32,968** records across **224** countries and territories. ROR records keep ROR IDs and registry names, locations and alternate names. The dump does not provide street or postal fields for these records. | [ROR v2.16 data release](https://zenodo.org/records/24378467) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| India AISHE | **0 official AISHE records** in this release. The official directory did not yield a complete, verifiably redistributable bulk download. Aggregate reports and the search dashboard do not establish coverage or a redistribution license for institutional records. No restricted pages were harvested. ROR is a research-organization directory with selective education coverage. Affiliated colleges, polytechnics, and district-level institutions may be missing. | [AISHE](https://aishe.gov.in/) · [Public directory](https://dashboard.aishe.gov.in/hedirectory/) · [Website policies](https://aishe.gov.in/website-policies/) |
| Geographic entities and dialing codes | **252** GeoNames country and territory entries, **247** with dialing codes, and **3,865** administrative regions. All **50 US states and Washington, DC**, and all **28 Indian states and 8 union territories** are included. US inhabited territories are selectable by their own country codes. | [GeoNames export](https://www.geonames.org/export/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Supplemental dialing codes from [libphonenumber v9.0.17](https://github.com/google/libphonenumber/tree/v9.0.17) under [Apache 2.0](../services/resume-enhancer/reference/licenses/libphonenumber-APACHE-2.0.txt). |
| Cities and towns | GeoNames populated-place exports contain **183,981 US**, **549,062 India**, and **2,999** entries across American Samoa, Guam, the Northern Mariana Islands, Puerto Rico and the US Virgin Islands. Includes populated localities and hamlets as classified by GeoNames. Country, state and manual city entry are available elsewhere. | [GeoNames country dumps](https://download.geonames.org/export/dump/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Fields of study | **2,318** six-digit CIP 2020 instruction-program codes and titles, including engineering, technology, health, humanities, business and arts. | [NCES CIP](https://nces.ed.gov/ipeds/cipcode/) · [CIP 2020 CSV](https://nces.ed.gov/ipeds/cipcode/Files/CIPCode2020.csv). U.S. federal classification. |
| Occupations and languages | O*NET **30.3** provides **1,016** occupation titles and **7,807** distinct occupation and reported job-title options combined. GeoNames contributes **7,859** unique language codes. | [O*NET 30.3](https://www.onetcenter.org/dl_files/database/db_30_3_text.zip) · [O*NET license](https://www.onetcenter.org/license_db.html) · [GeoNames ISO language codes](https://download.geonames.org/export/dump/iso-languagecodes.txt) |

ApplyRix transforms GeoNames records into searchable location and language selections under CC BY 4.0. The O*NET Database is produced by the U.S. Department of Labor, Employment and Training Administration, and licensed under CC BY 4.0. ApplyRix uses a transformed subset of its occupation and reported job titles. O*NET® is a trademark of the U.S. Department of Labor. Qualification levels, common US and Indian degrees, grading systems, seniority, and work arrangements are curated choices with custom entry. Skills reuse the shared Resume Enhancer aliases.

## Reproduce or update

Run from the repository root with Python 3.12. The command downloads official source files when they are absent from the cache and writes deterministic compressed catalogs into the output directory.

```sh
python scripts/import_reference_data.py \
  --cache /tmp/applyrix-reference \
  --output /tmp/applyrix-reference-build \
  --snapshot 2026-12-05
```

Keep the raw snapshot or checksum-verified download cache for exact reproduction. GeoNames files update in place. Use `--refresh` with a fresh output directory for a new snapshot. Update the pinned source URLs when IPEDS, ROR, CIP, libphonenumber, or O*NET releases change. Compare generated counts and a selection of stable IDs, then replace the bundled reference directory on the feature branch. Carry forward the license files and update this coverage table. A verified redistributable AISHE export can be supplied via `--aishe-csv` with `aishe_id,name,state,city,street,postal_code` columns. Record its source and license before bundling it.

Versioned profile records store institution IDs and the exact selected display name and address. Reference updates do not rewrite them. The PostgreSQL schema stays at `0013_career_profiles`. The existing JSON records admit additive structured values and preserve earlier free-text location fields. ZIP and PIN checks apply to US and Indian addresses where the country is known. Other formats accept printable values without forcing a US template. An unknown month or day is never filled in to make a complete date.
