import { useEffect, useRef, useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { MapContainer, TileLayer, GeoJSON, useMap, CircleMarker, Polyline } from "react-leaflet";
import type { FeatureCollection, Feature } from "geojson";
import L from "leaflet";
import type { Alert } from "@/lib/types";
import "leaflet/dist/leaflet.css";

const SEVERITY_FILL: Record<string, string> = {
  critical: "#ff2a2a",
  high: "#f59e0b",
  elevated: "#facc15",
  watch: "#6b7280",
};

const DEFAULT_CENTER: [number, number] = [12.5, 2.0];
const DEFAULT_ZOOM = 5;

interface Props {
  alerts: Alert[];
  selectedAlertId: string | null;
  onSelectAlert: (id: string) => void;
  boundaries?: FeatureCollection | null;
}

// Compute centroid of a polygon feature
function featureCentroid(feature: Feature): [number, number] | null {
  const geom = feature.geometry;
  if (geom.type === "Polygon") {
    const ring = geom.coordinates[0];
    let lat = 0, lng = 0;
    for (const [x, y] of ring) { lng += x; lat += y; }
    return [lat / ring.length, lng / ring.length];
  }
  if (geom.type === "MultiPolygon") {
    const ring = geom.coordinates[0][0];
    let lat = 0, lng = 0;
    for (const [x, y] of ring) { lng += x; lat += y; }
    return [lat / ring.length, lng / ring.length];
  }
  return null;
}

function FlyToSelected({
  alerts, selectedAlertId, geoJsonRef,
}: {
  alerts: Alert[];
  selectedAlertId: string | null;
  geoJsonRef: React.RefObject<L.GeoJSON | null>;
}) {
  const map = useMap();

  useEffect(() => { map.invalidateSize(); }, [map]);

  useEffect(() => {
    if (!selectedAlertId || !geoJsonRef.current) return;
    const selectedAlert = alerts.find((a) => a.id === selectedAlertId);
    if (!selectedAlert) return;

    let cancelled = false;

    // Re-style every layer synchronously (safe — no projection math).
    const restyleAll = () => {
      geoJsonRef.current?.eachLayer((layer) => {
        const feature = (layer as L.GeoJSON & { feature: Feature }).feature;
        const key = feature?.properties?.geo_key as string | undefined;
        if (key === selectedAlert.geo_key) {
          (layer as L.Path).setStyle({
            weight: 2,
            color: SEVERITY_FILL[selectedAlert.severity],
            fillOpacity: 0.6,
          });
        } else {
          const alert = key ? alerts.find((a) => a.geo_key === key) : undefined;
          if (alert) {
            (layer as L.Path).setStyle({
              fillColor: SEVERITY_FILL[alert.severity],
              fillOpacity: alert.severity === "critical" ? 0.5 : 0.3,
              color: "rgba(255,255,255,0.1)",
              weight: 0.5,
            });
          }
        }
      });
    };

    restyleAll();

    // Fly to the matched layer — but only once the map container has a
    // valid size. On first mount (especially in demo mode where alerts are
    // available synchronously) the container can still be 0×0, which makes
    // Leaflet's flyToBounds produce (NaN, NaN) LatLngs and crash.
    const tryFly = () => {
      if (cancelled || !geoJsonRef.current) return;
      const size = map.getSize();
      if (size.x === 0 || size.y === 0) {
        // Not laid out yet — nudge and retry next frame.
        map.invalidateSize();
        requestAnimationFrame(tryFly);
        return;
      }
      let targetBounds: L.LatLngBounds | null = null;
      geoJsonRef.current.eachLayer((layer) => {
        const feature = (layer as L.GeoJSON & { feature: Feature }).feature;
        if (feature?.properties?.geo_key === selectedAlert.geo_key) {
          targetBounds = (layer as L.Polygon).getBounds();
        }
      });
      if (targetBounds && (targetBounds as L.LatLngBounds).isValid()) {
        map.flyToBounds(targetBounds, { padding: [80, 80], duration: 0.4, maxZoom: 8 });
      }
    };

    const raf = requestAnimationFrame(tryFly);
    return () => { cancelled = true; cancelAnimationFrame(raf); };
  }, [selectedAlertId, alerts, map, geoJsonRef]);

  return null;
}

function severityRank(s: string): number {
  const ranks: Record<string, number> = { critical: 0, high: 1, elevated: 2, watch: 3 };
  return ranks[s] ?? 99;
}

export function DistrictMap({ alerts, selectedAlertId, onSelectAlert, boundaries }: Props) {
  const { t } = useTranslation();
  const geoJsonRef = useRef<L.GeoJSON | null>(null);
  const [alertCentroids, setAlertCentroids] = useState<Map<string, [number, number]>>(new Map());

  const alertLookup = new Map<string, Alert>();
  for (const a of alerts) {
    const existing = alertLookup.get(a.geo_key);
    if (!existing || severityRank(a.severity) < severityRank(existing.severity)) {
      alertLookup.set(a.geo_key, a);
    }
  }

  // Compute centroids when boundaries load
  useEffect(() => {
    if (!boundaries) return;
    const centroids = new Map<string, [number, number]>();
    for (const feature of boundaries.features) {
      const key = feature.properties?.geo_key as string;
      if (key && alertLookup.has(key)) {
        const c = featureCentroid(feature);
        if (c) centroids.set(key, c);
      }
    }
    setAlertCentroids(centroids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundaries, alerts]);

  const styleFeature = useCallback((feature: Feature | undefined) => {
    const key = feature?.properties?.geo_key as string | undefined;
    const alert = key ? alertLookup.get(key) : undefined;
    return {
      fillColor: alert ? SEVERITY_FILL[alert.severity] : "transparent",
      fillOpacity: alert ? (alert.severity === "critical" ? 0.5 : 0.3) : 0,
      color: alert ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.03)",
      weight: alert ? (alert.severity === "critical" ? 1.5 : 1) : 0.3,
      opacity: 1,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alerts]);

  const onEachFeature = useCallback((feature: Feature, layer: L.Layer) => {
    const key = feature.properties?.geo_key as string | undefined;
    const alert = key ? alertLookup.get(key) : undefined;

    if (alert) {
      layer.on("click", () => onSelectAlert(alert.id));
      layer.on("mouseover", () => { (layer as L.Path).setStyle({ fillOpacity: 0.7, weight: 2 }); });
      layer.on("mouseout", () => {
        if (alert.id !== selectedAlertId) {
          (layer as L.Path).setStyle({ fillOpacity: alert.severity === "critical" ? 0.5 : 0.3, weight: alert.severity === "critical" ? 1.5 : 1 });
        }
      });

      const name = feature.properties?.NAME_2 || key;
      const country = feature.properties?.country || "";
      (layer as L.Path).bindTooltip(
        `<div style="line-height:1.4">
          <strong>${name}</strong><br/>
          <span style="opacity:0.7">${country}</span><br/>
          <span style="color:${SEVERITY_FILL[alert.severity]}">${alert.severity.toUpperCase()}</span>
          <span style="opacity:0.5;margin-left:4px">${alert.composite_types} types</span>
        </div>`,
        { sticky: true, className: "tremor-tooltip", direction: "top", offset: [0, -8] }
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alerts, selectedAlertId, onSelectAlert]);

  // Find selected alert centroid for reticle
  const selectedAlert = alerts.find((a) => a.id === selectedAlertId);
  const reticleCenter = selectedAlert ? alertCentroids.get(selectedAlert.geo_key) : undefined;

  // Compute spillover lines for selected alert
  const spilloverLines: Array<{ from: [number, number]; to: [number, number]; label: string }> = [];
  if (selectedAlert && reticleCenter) {
    for (const sp of selectedAlert.spillover_districts) {
      // Search boundaries for spillover district
      if (boundaries) {
        for (const f of boundaries.features) {
          if (f.properties?.NAME_2 === sp.admin2 && f.properties?.country === sp.country) {
            const c = featureCentroid(f);
            if (c) {
              spilloverLines.push({ from: reticleCenter, to: c, label: sp.admin2 });
            }
            break;
          }
        }
      }
    }
  }

  return (
    <div className="relative w-full h-full">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        className="w-full h-full"
        style={{ background: "#050505" }}
        zoomControl={false}
        attributionControl={false}
      >
        <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png" maxZoom={18} />
        <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png" maxZoom={18} />

        {boundaries && (
          <GeoJSON
            ref={(ref) => { geoJsonRef.current = ref; }}
            data={boundaries}
            style={styleFeature}
            onEachFeature={onEachFeature}
          />
        )}

        {/* Pulsing glow markers on critical alerts */}
        {alerts.filter((a) => a.severity === "critical").map((a) => {
          const center = alertCentroids.get(a.geo_key);
          if (!center) return null;
          return (
            <CircleMarker
              key={`glow-${a.id}`}
              center={center}
              radius={18}
              pathOptions={{
                color: "#ff2a2a",
                fillColor: "#ff2a2a",
                fillOpacity: 0.15,
                weight: 1,
                opacity: 0.6,
              }}
              interactive={false}
            />
          );
        })}

        {/* Spillover arcs for selected alert */}
        {spilloverLines.map((line, i) => (
          <Polyline
            key={`spill-${i}`}
            positions={[line.from, line.to]}
            pathOptions={{
              color: "#f59e0b",
              weight: 1,
              opacity: 0.5,
              dashArray: "6 4",
            }}
          />
        ))}

        <FlyToSelected alerts={alerts} selectedAlertId={selectedAlertId} geoJsonRef={geoJsonRef} />
      </MapContainer>

      {/* Selected alert info overlay */}
      {reticleCenter && selectedAlert && (
        <div
          className="absolute font-mono text-[10px] bg-tactical-900/90 px-3 py-2 border border-white/10 whitespace-nowrap"
          style={{ top: "12px", right: "12px", zIndex: 500 }}
        >
          <span className="text-white/40">LOC</span>{" "}
          <span className="text-white/80">{selectedAlert.admin2.toUpperCase()}, {selectedAlert.country.substring(0, 2).toUpperCase()}</span>
          <span className="mx-2 text-white/20">|</span>
          <span className="text-white/40">SEV</span>{" "}
          <span style={{ color: selectedAlert.severity === "critical" ? "#ff2a2a" : "#f59e0b" }}>
            {selectedAlert.severity.toUpperCase()}
          </span>
        </div>
      )}

      {/* Alert count overlay */}
      <div className="absolute top-3 left-3 z-[1000] hud-panel px-3 py-1.5 rounded">
        <span className="text-[10px] font-mono text-white/60 uppercase tracking-widest">
          {alerts.length} {t("map.active")} {new Set(alerts.map((a) => a.country)).size} {t("map.countries")}
        </span>
      </div>

      {/* Severity legend */}
      <div className="absolute bottom-3 left-3 z-[1000] hud-panel p-2.5 rounded">
        <p className="text-[8px] font-mono tracking-widest text-white/40 uppercase mb-1.5">{t("map.severity")}</p>
        <div className="space-y-1">
          {(["critical", "high", "elevated", "watch"] as const).map((s) => (
            <div key={s} className="flex items-center gap-2">
              <span className="w-3 h-1.5" style={{ backgroundColor: SEVERITY_FILL[s] }} />
              <span className="text-[9px] font-mono text-white/50 uppercase">{s}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
