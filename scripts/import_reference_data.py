"""Build compressed server-side ApplyRix reference catalogs from original datasets."""
import argparse
import csv
import gzip
import hashlib
import io
import json
import re
import unicodedata
import urllib.request
from collections import defaultdict
from pathlib import Path
from xml.etree import ElementTree
from zipfile import ZipFile

GEONAMES = "https://download.geonames.org/export/dump/"
IPEDS = "https://nces.ed.gov/ipeds/datacenter/data/HD2024.zip"
CIP = "https://nces.ed.gov/ipeds/cipcode/Files/CIPCode2020.csv"
ROR = "https://zenodo.org/api/records/24378467/files/v2.16-2026-11-19-ror-data.zip/content"
DIAL = "https://raw.githubusercontent.com/google/libphonenumber/v9.0.17/resources/PhoneNumberMetadata.xml"
ONET = "https://www.onetcenter.org/dl_files/database/db_30_3_text.zip"
CITY_COUNTRIES = ("US", "IN", "AS", "GU", "MP", "PR", "VI")
TERRITORIES = {"AS", "GU", "MP", "PR", "VI", "UM", "FM", "MH", "PW"}
SOURCES = {
    "geo-country": GEONAMES + "countryInfo.txt", "geo-admin": GEONAMES + "admin1CodesASCII.txt",
    "geo-languages": GEONAMES + "iso-languagecodes.txt", "nc2024": IPEDS,
    "cip": CIP, "ror-data": ROR, "dial": DIAL, "onet-data": ONET,
    **{"geo-" + country.lower(): GEONAMES + country + ".zip" for country in CITY_COUNTRIES},
}
EDUCATION = {
    "institution-type": ["University", "College", "Community College", "Polytechnic", "Technical Institute",
                         "Vocational School", "High School", "Other"],
    "qualification-level": ["High School", "Diploma", "Associate Degree", "Bachelor’s Degree",
                            "Postgraduate Diploma", "Master’s Degree", "Doctorate", "Professional Degree",
                            "Certificate", "Other"],
    "degree": ["High School Diploma", "GED", "Diploma", "ITI Certificate", "PG Diploma", "AA", "AS", "AAS",
               "BA", "BS", "BSc", "B.Tech", "BE", "BBA", "B.Com", "BCA", "B.Ed", "BSN", "B.Arch", "LLB",
               "MBBS", "BDS", "B.Pharm", "MA", "MS", "MSc", "MBA", "MCA", "M.Tech", "ME", "M.Com",
               "M.Ed", "MSW", "MPH", "MFA", "LLM", "M.Phil", "PhD", "JD", "MD", "DO", "DDS",
               "DMD", "DNP", "EdD", "PharmD", "Certificate", "Other"],
    "grading": ["GPA out of 4", "CGPA out of 10", "Percentage", "Letter grades", "Pass/Fail", "Other"],
    "education-status": ["Completed", "Currently studying", "Incomplete", "Other"],
    "seniority": ["Intern", "Entry level", "Associate", "Mid-level", "Senior", "Lead", "Manager",
                  "Director", "Executive", "Other"],
    "industry": ["Agriculture, Forestry, Fishing and Hunting", "Mining, Quarrying, and Oil and Gas Extraction",
                 "Utilities", "Construction", "Manufacturing", "Wholesale Trade", "Retail Trade",
                 "Transportation and Warehousing", "Information", "Finance and Insurance",
                 "Real Estate and Rental and Leasing", "Professional, Scientific, and Technical Services",
                 "Management of Companies and Enterprises", "Administrative and Support Services",
                 "Educational Services", "Health Care and Social Assistance", "Arts, Entertainment, and Recreation",
                 "Accommodation and Food Services", "Public Administration", "Other Services",
                 "Software and Technology", "Biotechnology", "Telecommunications", "Other"],
}


def normalized(value):
    value = "".join(c for c in unicodedata.normalize("NFKD", value.casefold()) if not unicodedata.combining(c))
    return re.sub(r"[^\w+#]+", " ", value).strip()


def ranked(rows):
    return sorted(rows, key=lambda row: (normalized(row["label"]), row["id"]))


def pack(root, filename, rows):
    path = root / (filename + ".json.gz")
    path.parent.mkdir(parents=True, exist_ok=True)
    content = json.dumps(rows, ensure_ascii=False, separators=(",", ":"), sort_keys=True).encode()
    path.write_bytes(gzip.compress(content, mtime=0))


def inputs(cache, refresh):
    cache.mkdir(parents=True, exist_ok=True)
    for name, url in SOURCES.items():
        path = cache / name
        if refresh or not path.exists():
            with urllib.request.urlopen(url, timeout=90) as response:
                data = response.read()
            path.write_bytes(data)
        yield name, path


def geo_locations(files, output):
    dial_metadata = ElementTree.parse(files["dial"])
    dialing = {node.attrib["id"]: node.attrib["countryCode"] for node in dial_metadata.iter("territory")}
    countries = []
    for line in files["geo-country"].read_text().splitlines():
        if not line or line.startswith("#"):
            continue
        row = line.split("\t")
        code = row[0]
        prefixes = [part.strip().lstrip("+").replace("-", "") for part in row[12].split(",")]
        phones = ["+" + part for part in prefixes if part.isdigit()]
        if not phones and code in dialing:
            phones = ["+" + dialing[code]]
        countries.append({"id": code, "label": row[4], "aliases": [code, row[1]], "phones": list(dict.fromkeys(phones))})
    country_names = {row["id"]: row["label"] for row in countries}
    pack(output, "countries", ranked(countries))

    regions = defaultdict(list)
    for line in files["geo-admin"].read_text().splitlines():
        code, label, ascii_name, _ = line.split("\t")
        country = code.split(".", 1)[0]
        if country in country_names:
            regions[country].append({"id": code, "label": label, "aliases": [ascii_name] if ascii_name != label else []})
    for country, entries in regions.items():
        pack(output, "regions/" + country, ranked(entries))

    city_counts = {}
    for country in CITY_COUNTRIES:
        city_regions = defaultdict(list)
        known_regions = {region["id"] for region in regions[country]}
        with ZipFile(files["geo-" + country.lower()]) as archive, archive.open(country + ".txt") as source:
            for raw in source:
                row = raw.decode("utf-8").strip().split("\t")
                if row[6] != "P" or row[7] in {"PPLH", "PPLQ", "PPLW"}:
                    continue
                region = country + "." + row[10]
                if region not in known_regions:
                    region = country + ".other"
                entry = {"id": row[0], "label": row[1], "population": int(row[14] or 0)}
                if row[2] and row[2] != row[1]:
                    entry["aliases"] = [row[2]]
                city_regions[region].append(entry)
        for region, entries in city_regions.items():
            entries.sort(key=lambda row: (-row["population"], normalized(row["label"]), row["id"]))
            pack(output, "cities/" + region, entries)
        city_counts[country] = sum(map(len, city_regions.values()))
    languages = {}
    for line in files["geo-languages"].read_text().splitlines()[1:]:
        row = line.split("\t")
        if len(row) >= 4 and re.fullmatch(r"[a-z]{3}", row[0]) and row[-1]:
            entry = languages.setdefault(row[0], {"id": row[0], "label": row[-1], "aliases": []})
            if row[-1] != entry["label"] and row[-1] not in entry["aliases"]:
                entry["aliases"].append(row[-1])
    pack(output, "catalogs/language", ranked(languages.values()))
    return {
        "countries": len(countries), "dialing_countries": sum(bool(row["phones"]) for row in countries),
        "regions": sum(map(len, regions.values())), "us_states_dc": len(regions["US"]),
        "india_states_union_territories": len(regions["IN"]), "cities": city_counts, "languages": len(languages),
    }, country_names, regions


def archive_csv(path, token, delimiter=","):
    with ZipFile(path) as archive:
        entry = next(name for name in archive.namelist() if name.endswith(token))
        with io.TextIOWrapper(archive.open(entry), encoding="utf-8-sig", newline="") as source:
            yield from csv.DictReader(source, delimiter=delimiter)


def institution_parts(row, row_type, country, region, street="", postal=""):
    return {"id": row[0], "label": row[1], "aliases": row[2], "source": row_type, "country_code": country,
            "region_code": region, "state": row[3], "city": row[4], "street": street, "postal_code": postal}


def institutional_directories(files, output, countries, regions, aishe_csv):
    by_country = defaultdict(list)
    american_regions = {node["id"].split(".")[1]: node["label"] for node in regions["US"]}
    ipeds = 0
    for row in archive_csv(files["nc2024"], ".csv"):
        label = row["INSTNM"].strip()
        abbr = row["STABBR"].strip()
        country = abbr if abbr in TERRITORIES else "US"
        aliases = [x.strip() for x in re.split(r"[|;]", row["IALIAS"] or "") if x.strip()]
        by_country[country].append(institution_parts(
            ("ipeds:" + row["UNITID"], label, aliases, american_regions.get(abbr, "") if country == "US" else "",
             row["CITY"].strip()), "IPEDS", country, "US." + abbr if abbr in american_regions else "",
            row["ADDR"].strip(), row["ZIP"].strip()))
        ipeds += 1

    geo_regions = {country: {normalized(entry["label"]): entry for entry in entries}
                   for country, entries in regions.items()}
    india_aliases = {"national capital territory of delhi": "delhi", "nct of delhi": "delhi",
                     "new delhi": "delhi", "orissa": "odisha", "uttaranchal": "uttarakhand",
                     "andaman and nicobar islands": "andaman and nicobar"}
    ror_total = 0
    for row in archive_csv(files["ror-data"], ".csv"):
        region_prefix = "locations.geonames_details."
        if row["status"] != "active" or "education" not in re.split(r"[^a-z]+", row["types"]):
            continue
        # Use the primary site rather than pairing a name with a different listed location.
        first = lambda field: row[region_prefix + field].split(";")[0].split("|")[0].strip()
        country, state, city = first("country_code"), first("country_subdivision_name"), first("name")
        if country not in countries or country in TERRITORIES | {"US"}:
            continue
        normalized_state = normalized(state)
        if country == "IN":
            normalized_state = india_aliases.get(normalized_state, normalized_state)
        region = geo_regions.get(country, {}).get(normalized_state, {})
        display = row["names.types.ror_display"].strip()
        if not display:
            continue
        aliases = []
        for key in ("alias", "acronym", "label"):
            tagged = re.split(r"(?:[;|]\s*)+(?=[\w_-]+:)", row["names.types." + key])
            aliases.extend(text.split(": ", 1)[-1].strip() for text in tagged if text.strip())
        by_country[country].append(institution_parts(
            ("ror:" + row["id"].rsplit("/", 1)[-1], display, sorted(set(aliases) - {display}),
             region.get("label", state), city), "ROR", country, region.get("id", "")))
        ror_total += 1

    aishe_total = 0
    if aishe_csv:
        with aishe_csv.open(encoding="utf-8-sig", newline="") as source:
            seen = set()
            for row in csv.DictReader(source):
                official_id, label = row["aishe_id"].strip(), row["name"].strip()
                if not official_id or official_id in seen or not label:
                    continue
                seen.add(official_id)
                state = row.get("state", "").strip()
                region = geo_regions.get("IN", {}).get(india_aliases.get(normalized(state), normalized(state)), {})
                by_country["IN"].append(institution_parts(
                    ("aishe:" + official_id, label, [], region.get("label", state), row.get("city", "").strip()),
                    "AISHE", "IN", region.get("id", ""), row.get("street", "").strip(), row.get("postal_code", "").strip()))
                aishe_total += 1
    for country, entries in by_country.items():
        pack(output, "institutions/" + country, ranked(entries))
    return {"ipeds": ipeds, "aishe": aishe_total, "ror": ror_total, "india": len(by_country["IN"]),
            "directory_countries": len(by_country), "total": sum(map(len, by_country.values()))}


def option_catalogs(files, output):
    with files["cip"].open(encoding="utf-8-sig", newline="") as source:
        majors = []
        for row in csv.DictReader(source):
            code = row["CIPCode"].strip('="')
            if not re.fullmatch(r"\d{2}\.\d{4}", code) or row["Action"].casefold() == "deleted":
                continue
            majors.append({"id": code, "label": row["CIPTitle"].strip().rstrip(".")})
    pack(output, "catalogs/field-of-study", ranked(majors))
    titles = {}
    for row in archive_csv(files["onet-data"], "Occupation Data.txt", "\t"):
        label, code = row["Title"], row["O*NET-SOC Code"]
        titles[normalized(label)] = {"id": code, "label": label}
    official_occupations = len(titles)
    for index, row in enumerate(archive_csv(files["onet-data"], "Sample of Reported Titles.txt", "\t")):
        label = row["Reported Job Title"].strip()
        if label:
            titles.setdefault(normalized(label), {"id": row["O*NET-SOC Code"] + ":" + str(index), "label": label})
    pack(output, "catalogs/occupation", ranked(titles.values()))
    for catalog, labels in EDUCATION.items():
        pack(output, "catalogs/" + catalog, [{"id": str(index + 1), "label": label} for index, label in enumerate(labels)])
    return {"cip": len(majors), "onet_occupations": official_occupations, "job_titles": len(titles)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, required=True)
    parser.add_argument("--output", type=Path, default=Path("services/resume-enhancer/reference"))
    parser.add_argument("--refresh", action="store_true")
    parser.add_argument("--snapshot", required=True, help="Source collection date in YYYY-MM-DD.")
    parser.add_argument("--aishe-csv", type=Path, help="Authorized redistributable official AISHE export.")
    args = parser.parse_args()
    files = dict(inputs(args.cache, args.refresh))
    geography, countries, regions = geo_locations(files, args.output)
    counts = {"geography": geography, "institutions": institutional_directories(files, args.output, countries, regions, args.aishe_csv),
              "catalogs": option_catalogs(files, args.output)}
    manifest = {}
    for name, path in sorted(files.items()):
        with path.open("rb") as file:
            manifest[name] = {"url": SOURCES[name], "sha256": hashlib.file_digest(file, "sha256").hexdigest()}
    if args.aishe_csv:
        with args.aishe_csv.open("rb") as file:
            manifest["aishe"] = {"sha256": hashlib.file_digest(file, "sha256").hexdigest()}
    data = {"snapshot": args.snapshot, "counts": counts, "sources": manifest}
    (args.output / "manifest.json").write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(counts, indent=2))


if __name__ == "__main__":
    main()
