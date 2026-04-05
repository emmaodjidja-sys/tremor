import { useEffect, useRef, useCallback } from "react";
import { MapContainer, TileLayer, GeoJSON, useMap } from "react-leaflet";
import type { FeatureCollection, Feature } from "geojson";
import L from "leaflet";
import type { Alert } from "@/lib/types";
import "leaflet/dist/leaflet.css";

const SEVERITY_FILL: Record<string, string> = {
  critical: "#dc2626",
  high: "#c4704b",
  elevated: "#d4a04a",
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

function FlyToSelected({
  alerts,
  selectedAlertId,
  geoJsonRef,
}: {
  alerts: Alert[];
  selectedAlertId: string | null;
  geoJsonRef: React.RefObject<L.GeoJSON | null>;
}) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
  }, [map]);

  useEffect(() => {
    if (!selectedAlertId || !geoJsonRef.current) return;

    const selectedAlert = alerts.find((a) => a.id === selectedAlertId);
    if (!selectedAlert) return;

    // Find the matching layer and fly to it
    geoJsonRef.current.eachLayer((layer) => {
      const feature = (layer as L.GeoJSON & { feature: Feature }).feature;
      if (feature?.properties?.geo_key === selectedAlert.geo_key) {
        const bounds = (layer as L.Polygon).getBounds();
        map.flyToBounds(bounds, { padding: [60, 60], duration: 0.5, maxZoom: 8 });

        // Highlight it
        (layer as L.Path).setStyle({
          weight: 3,
          color: "#c4704b",
          fillOpacity: 0.7,
        });
      } else {
        // Reset others
        const key = feature?.properties?.geo_key as string | undefined;
        const alert = key ? alerts.find((a) => a.geo_key === key) : undefined;
        if (alert) {
          (layer as L.Path).setStyle({
            fillColor: SEVERITY_FILL[alert.severity],
            fillOpacity: 0.45,
            color: "#2a3148",
            weight: 1,
          });
        }
      }
    });
  }, [selectedAlertId, alerts, map, geoJsonRef]);

  return null;
}

function severityRank(s: string): number {
  const ranks: Record<string, number> = { critical: 0, high: 1, elevated: 2, watch: 3 };
  return ranks[s] ?? 99;
}

export function DistrictMap({ alerts, selectedAlertId, onSelectAlert, boundaries }: Props) {
  const geoJsonRef = useRef<L.GeoJSON | null>(null);

  const alertLookup = new Map<string, Alert>();
  for (const a of alerts) {
    const existing = alertLookup.get(a.geo_key);
    if (!existing || severityRank(a.severity) < severityRank(existing.severity)) {
      alertLookup.set(a.geo_key, a);
    }
  }

  const styleFeature = useCallback(
    (feature: Feature | undefined) => {
      const key = feature?.properties?.geo_key as string | undefined;
      const alert = key ? alertLookup.get(key) : undefined;

      return {
        fillColor: alert ? SEVERITY_FILL[alert.severity] : "transparent",
        fillOpacity: alert ? 0.45 : 0,
        color: alert ? "#2a3148" : "#1e2435",
        weight: alert ? 1.5 : 0.5,
        opacity: alert ? 0.8 : 0.3,
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [alerts]
  );

  const onEachFeature = useCallback(
    (feature: Feature, layer: L.Layer) => {
      const key = feature.properties?.geo_key as string | undefined;
      const alert = key ? alertLookup.get(key) : undefined;

      if (alert) {
        layer.on("click", () => onSelectAlert(alert.id));

        layer.on("mouseover", () => {
          (layer as L.Path).setStyle({ fillOpacity: 0.7, weight: 2 });
        });
        layer.on("mouseout", () => {
          if (alert.id !== selectedAlertId) {
            (layer as L.Path).setStyle({ fillOpacity: 0.45, weight: 1.5 });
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
      } else {
        // Non-alert districts get subtle tooltip
        const name = feature.properties?.NAME_2 || key;
        const country = feature.properties?.country || "";
        if (name) {
          (layer as L.Path).bindTooltip(
            `${name}, ${country}`,
            { sticky: true, className: "tremor-tooltip", direction: "top", offset: [0, -8] }
          );
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [alerts, selectedAlertId, onSelectAlert]
  );

  return (
    <div className="relative w-full h-full">
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        className="w-full h-full"
        style={{ background: "#1a1f2e" }}
        zoomControl={false}
        attributionControl={false}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png"
          maxZoom={18}
        />
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png"
          maxZoom={18}
        />

        {boundaries && (
          <GeoJSON
            ref={(ref) => {
              geoJsonRef.current = ref;
            }}
            data={boundaries}
            style={styleFeature}
            onEachFeature={onEachFeature}
          />
        )}

        <FlyToSelected
          alerts={alerts}
          selectedAlertId={selectedAlertId}
          geoJsonRef={geoJsonRef}
        />
      </MapContainer>

      {/* Severity legend */}
      <div
        className="absolute bottom-3 left-3 z-[1000] p-2.5 border border-[var(--tremor-border)]"
        style={{ backgroundColor: "rgba(26, 31, 46, 0.92)" }}
      >
        <p className="text-[8px] font-mono tracking-wider text-[var(--tremor-text-muted)] uppercase mb-1.5">
          Severity
        </p>
        <div className="space-y-1">
          {(["critical", "high", "elevated", "watch"] as const).map((s) => (
            <div key={s} className="flex items-center gap-2">
              <span className="w-3 h-1.5" style={{ backgroundColor: SEVERITY_FILL[s] }} />
              <span className="text-[9px] text-[var(--tremor-text-muted)] capitalize">{s}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Alert count overlay */}
      <div
        className="absolute top-3 left-3 z-[1000] px-2.5 py-1.5 border border-[var(--tremor-border)]"
        style={{ backgroundColor: "rgba(26, 31, 46, 0.92)" }}
      >
        <span className="text-[10px] font-mono text-[var(--tremor-text-muted)]">
          {alerts.length} active alert{alerts.length !== 1 ? "s" : ""} across {new Set(alerts.map((a) => a.country)).size} countries
        </span>
      </div>
    </div>
  );
}
