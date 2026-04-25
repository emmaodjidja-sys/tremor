#!/usr/bin/env python3
"""
Download GADM admin2 boundaries for West/Central African countries.
Produces a simplified boundaries.json for the TREMOR dashboard.
Uses GADM 4.1 which includes both NAME_1 (admin1) and NAME_2 (admin2) fields.
"""

import json
import urllib.request
import re
import sys
import os
import math

COUNTRIES = {
    "BFA": "Burkina Faso",
    "MLI": "Mali",
    "NER": "Niger",
    "NGA": "Nigeria",
    "CMR": "Cameroon",
    "TCD": "Chad",
    "TGO": "Togo",
    "BEN": "Benin",
    "GHA": "Ghana",
    "CIV": "Cote d'Ivoire",
    "MRT": "Mauritania",
    "SEN": "Senegal",
    "GIN": "Guinea",
}

ISO_TO_PREFIX = {
    "BFA": "BF",
    "MLI": "ML",
    "NER": "NE",
    "NGA": "NG",
    "CMR": "CM",
    "TCD": "TD",
    "TGO": "TG",
    "BEN": "BJ",
    "GHA": "GH",
    "CIV": "CI",
    "MRT": "MR",
    "SEN": "SN",
    "GIN": "GN",
}


def fix_camelcase(name):
    """Fix GADM's CamelCase/no-space names back to proper names.
    e.g. 'BoucleduMouhoun' -> 'Boucle du Mouhoun'
         'BurkinaFaso' -> 'Burkina Faso'
         'CentreNord' -> 'Centre Nord'
    """
    if not name:
        return name
    # Step 1: Insert space before uppercase letters that follow lowercase letters
    # e.g. 'BurkinaFaso' -> 'Burkina Faso', 'CentreNord' -> 'Centre Nord'
    result = re.sub(r'([a-zéèêëàâôùûî])([A-Z])', r'\1 \2', name)

    # Step 2: Fix French prepositions/conjunctions that got concatenated with
    # the following word (no uppercase boundary to split on).
    # e.g. 'Boucledu Mouhoun' -> 'Boucle du Mouhoun'
    # e.g. 'Logoneet Chari' -> 'Logone et Chari'
    # e.g. 'Valléedu Bandama' -> 'Vallée du Bandama'
    # Be careful not to break words like 'Boucle' (don't split on 'le')
    # Only split when the preposition is at the END of a word, followed by space
    # Require 3+ chars before to avoid splitting short words
    result = re.sub(r'(\w{3,})(du|et|de|el) ', r'\1 \2 ', result)

    # Step 3: Fix capitalized prepositions in the middle of names
    result = re.sub(r' Du ', ' du ', result)
    result = re.sub(r' De ', ' de ', result)
    result = re.sub(r' Des ', ' des ', result)
    result = re.sub(r' La ', ' la ', result)
    result = re.sub(r' Le ', ' le ', result)
    result = re.sub(r' Et ', ' et ', result)
    result = re.sub(r' El ', ' el ', result)
    return result


def simplify_coords(coords, tolerance=0.01):
    """Douglas-Peucker simplification for a list of [lon, lat] points."""
    if len(coords) <= 2:
        return coords

    dmax = 0
    index = 0
    start = coords[0]
    end = coords[-1]

    for i in range(1, len(coords) - 1):
        d = point_line_distance(coords[i], start, end)
        if d > dmax:
            index = i
            dmax = d

    if dmax > tolerance:
        left = simplify_coords(coords[:index + 1], tolerance)
        right = simplify_coords(coords[index:], tolerance)
        return left[:-1] + right
    else:
        return [coords[0], coords[-1]]


def point_line_distance(point, start, end):
    """Calculate perpendicular distance from point to line."""
    if start[0] == end[0] and start[1] == end[1]:
        return math.sqrt((point[0] - start[0]) ** 2 + (point[1] - start[1]) ** 2)

    dx = end[0] - start[0]
    dy = end[1] - start[1]
    t = ((point[0] - start[0]) * dx + (point[1] - start[1]) * dy) / (dx * dx + dy * dy)
    t = max(0, min(1, t))
    proj_x = start[0] + t * dx
    proj_y = start[1] + t * dy
    return math.sqrt((point[0] - proj_x) ** 2 + (point[1] - proj_y) ** 2)


def simplify_geometry(geometry, tolerance=0.01):
    """Simplify a GeoJSON geometry using Douglas-Peucker."""
    if geometry["type"] == "Polygon":
        new_rings = []
        for ring in geometry["coordinates"]:
            simplified = simplify_coords(ring, tolerance)
            if len(simplified) < 4:
                simplified = ring[:4] if len(ring) >= 4 else ring
            simplified = [[round(c[0], 3), round(c[1], 3)] for c in simplified]
            new_rings.append(simplified)
        return {"type": "Polygon", "coordinates": new_rings}
    elif geometry["type"] == "MultiPolygon":
        new_polys = []
        for polygon in geometry["coordinates"]:
            new_rings = []
            for ring in polygon:
                simplified = simplify_coords(ring, tolerance)
                if len(simplified) < 4:
                    simplified = ring[:4] if len(ring) >= 4 else ring
                simplified = [[round(c[0], 3), round(c[1], 3)] for c in simplified]
                new_rings.append(simplified)
            new_polys.append(new_rings)
        return {"type": "MultiPolygon", "coordinates": new_polys}
    return geometry


def fetch_gadm(iso):
    """Fetch GADM admin2 JSON for a country. Falls back to admin1 if admin2 unavailable."""
    for level in [2, 1]:
        url = f"https://geodata.ucdavis.edu/gadm/gadm4.1/json/gadm41_{iso}_{level}.json"
        print(f"  Fetching: {url}")
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
        try:
            with urllib.request.urlopen(req, timeout=120) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                print(f"  Success: {len(data.get('features', []))} features (admin{level})")
                return data, level
        except Exception as e:
            print(f"  Failed (admin{level}): {e}")
    return None, None


def process_country(iso, country_name):
    """Download and process GADM boundaries for one country."""
    print(f"\nProcessing {country_name} ({iso})...")

    data, level = fetch_gadm(iso)
    if not data or "features" not in data:
        print(f"  WARNING: No GADM data for {country_name}")
        return []

    prefix = ISO_TO_PREFIX.get(iso, iso[:2])
    features = []
    sys.setrecursionlimit(10000)  # Douglas-Peucker can recurse deeply

    for feat in data["features"]:
        props = feat.get("properties", {})

        if level == 2:
            name_1 = fix_camelcase(props.get("NAME_1", ""))
            name_2 = fix_camelcase(props.get("NAME_2", ""))
        else:
            name_1 = fix_camelcase(props.get("NAME_1", ""))
            name_2 = name_1  # Use admin1 name for both if no admin2

        geo_key = f"{prefix}-{name_1}-{name_2}"

        geom = feat.get("geometry")
        if geom:
            geom = simplify_geometry(geom, tolerance=0.008)

        new_feat = {
            "type": "Feature",
            "properties": {
                "geo_key": geo_key,
                "NAME_1": name_1,
                "NAME_2": name_2,
                "country": country_name,
            },
            "geometry": geom,
        }
        features.append(new_feat)

    print(f"  Got {len(features)} features for {country_name}")
    return features


def main():
    all_features = []

    for iso, country_name in COUNTRIES.items():
        features = process_country(iso, country_name)
        all_features.extend(features)

    print(f"\n{'='*60}")
    print(f"Total features: {len(all_features)}")

    result = {
        "type": "FeatureCollection",
        "features": all_features,
    }

    output_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dashboard", "public", "boundaries.json")
    with open(output_path, "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False)

    file_size = os.path.getsize(output_path)
    print(f"Saved to: {output_path}")
    print(f"File size: {file_size / 1024 / 1024:.2f} MB")

    if file_size > 5 * 1024 * 1024:
        print("File > 5MB. Re-simplifying with higher tolerance...")
        for feat in all_features:
            if feat.get("geometry"):
                feat["geometry"] = simplify_geometry(feat["geometry"], tolerance=0.02)

        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False)
        file_size = os.path.getsize(output_path)
        print(f"New file size: {file_size / 1024 / 1024:.2f} MB")

    # Print sample geo_keys for verification
    print("\nSample geo_keys:")
    seen_countries = set()
    for f in all_features:
        c = f["properties"]["country"]
        if c not in seen_countries:
            seen_countries.add(c)
            print(f"  {f['properties']['geo_key']}  ({c})")

    print("\nDone!")


if __name__ == "__main__":
    main()
