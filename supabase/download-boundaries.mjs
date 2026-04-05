import { writeFileSync } from "fs";

const COUNTRIES = {
  BFA: "Burkina Faso",
  MLI: "Mali",
  NER: "Niger",
  NGA: "Nigeria",
  CMR: "Cameroon",
  TCD: "Chad",
  TGO: "Togo",
  BEN: "Benin",
  GHA: "Ghana",
  CIV: "Ivory Coast",
  MRT: "Mauritania",
  SEN: "Senegal",
  GIN: "Guinea",
};

const ISO2 = {
  BFA: "BF", MLI: "ML", NER: "NE", NGA: "NG", CMR: "CM", TCD: "TD",
  TGO: "TG", BEN: "BJ", GHA: "GH", CIV: "CI", MRT: "MR", SEN: "SN", GIN: "GN",
};

async function getDownloadUrl(iso3) {
  const resp = await fetch(`https://www.geoboundaries.org/api/current/gbOpen/${iso3}/ADM2/`);
  if (!resp.ok) {
    console.error(`  API failed for ${iso3}: ${resp.status}`);
    return null;
  }
  const data = await resp.json();
  return data.gjDownloadURL || data.simplifiedGeometryGeoJSON || null;
}

async function downloadGeoJSON(url) {
  const resp = await fetch(url);
  if (!resp.ok) throw new Error(`Download failed: ${resp.status}`);
  return resp.json();
}

function simplifyCoords(coords, tolerance = 0.02) {
  // Douglas-Peucker-like simplification for coordinate arrays
  if (coords.length <= 4) return coords;

  const result = [coords[0]];
  let lastKept = coords[0];

  for (let i = 1; i < coords.length - 1; i++) {
    const dx = coords[i][0] - lastKept[0];
    const dy = coords[i][1] - lastKept[1];
    if (Math.sqrt(dx * dx + dy * dy) > tolerance) {
      result.push(coords[i]);
      lastKept = coords[i];
    }
  }

  result.push(coords[coords.length - 1]);
  return result;
}

function simplifyGeometry(geometry, tolerance = 0.02) {
  if (geometry.type === "Polygon") {
    return {
      type: "Polygon",
      coordinates: geometry.coordinates.map(ring => simplifyCoords(ring, tolerance)),
    };
  }
  if (geometry.type === "MultiPolygon") {
    return {
      type: "MultiPolygon",
      coordinates: geometry.coordinates.map(polygon =>
        polygon.map(ring => simplifyCoords(ring, tolerance))
      ),
    };
  }
  return geometry;
}

async function main() {
  const allFeatures = [];
  const iso3List = Object.keys(COUNTRIES);

  for (const iso3 of iso3List) {
    const country = COUNTRIES[iso3];
    const iso2 = ISO2[iso3];
    console.log(`Processing ${country} (${iso3})...`);

    try {
      const url = await getDownloadUrl(iso3);
      if (!url) {
        console.error(`  No download URL for ${iso3}, skipping`);
        continue;
      }
      console.log(`  Downloading from ${url.substring(0, 80)}...`);

      const geojson = await downloadGeoJSON(url);
      console.log(`  Got ${geojson.features.length} features`);

      for (const feature of geojson.features) {
        const admin1 = feature.properties.shapeName_1 || feature.properties.ADM1_NAME || feature.properties.shapeGroup || "";
        const admin2 = feature.properties.shapeName || feature.properties.ADM2_NAME || feature.properties.shapeName_2 || "Unknown";

        // Build geo_key matching TREMOR format
        const cleanAdmin1 = admin1.replace(/[^a-zA-Z0-9]/g, "");
        const cleanAdmin2 = admin2.replace(/[^a-zA-Z0-9]/g, "");
        const geoKey = `${iso2}-${cleanAdmin1}-${cleanAdmin2}`;

        const simplified = simplifyGeometry(feature.geometry, 0.015);

        allFeatures.push({
          type: "Feature",
          properties: {
            geo_key: geoKey,
            NAME_1: admin1,
            NAME_2: admin2,
            country: country,
            iso3: iso3,
          },
          geometry: simplified,
        });
      }
    } catch (err) {
      console.error(`  Error for ${iso3}: ${err.message}`);
    }
  }

  const collection = {
    type: "FeatureCollection",
    features: allFeatures,
  };

  const json = JSON.stringify(collection);
  const sizeMB = (json.length / 1024 / 1024).toFixed(1);
  console.log(`\nTotal features: ${allFeatures.length}`);
  console.log(`File size: ${sizeMB} MB`);

  writeFileSync("dashboard/public/boundaries.json", json);
  console.log("Written to dashboard/public/boundaries.json");
}

main().catch(console.error);
