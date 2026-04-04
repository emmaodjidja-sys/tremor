import { useEffect, useRef } from "react";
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

function MapEvents({ alerts, selectedAlertId }: { alerts: Alert[]; selectedAlertId: string | null }) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
  }, [map, alerts, selectedAlertId]);

  return null;
}

function severityRank(s: string): number {
  return { critical: 0, high: 1, elevated: 2, watch: 3 }[s as keyof typeof severityRank] ?? 99;
}

export function DistrictMap({ alerts, selectedAlertId, onSelectAlert, boundaries }: Props) {
  const geoJsonRef = useRef<L.GeoJSON | null>(null);

  const alertLookup = new Map<string, Alert>();
  for (const a of alerts) {
    const existing = alertLookup.get(a.geo_key);
    if (
      !existing ||
      severityRank(a.severity) < severityRank(existing.severity)
    ) {
      alertLookup.set(a.geo_key, a);
    }
  }

  function styleFeature(feature: Feature | undefined) {
    const key = feature?.properties?.geo_key as string | undefined;
    const alert = key ? alertLookup.get(key) : undefined;

    return {
      fillColor: alert ? SEVERITY_FILL[alert.severity] : "transparent",
      fillOpacity: alert ? 0.5 : 0,
      color: "#2a3148",
      weight: 1,
      opacity: 0.6,
    };
  }

  function onEachFeature(feature: Feature, layer: L.Layer) {
    const key = feature.properties?.geo_key as string | undefined;
    const alert = key ? alertLookup.get(key) : undefined;

    if (alert) {
      layer.on("click", () => onSelectAlert(alert.id));

      const name = feature.properties?.NAME_2 || feature.properties?.admin2 || key;
      (layer as L.Path).bindTooltip(
        `${name}: ${alert.severity.toUpperCase()}`,
        { sticky: true, className: "tremor-tooltip" }
      );
    }
  }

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
            ref={(ref) => { geoJsonRef.current = ref; }}
            data={boundaries}
            style={styleFeature}
            onEachFeature={onEachFeature}
          />
        )}

        <MapEvents alerts={alerts} selectedAlertId={selectedAlertId} />
      </MapContainer>

      {/* Severity legend - positioned over the map */}
      <div className="absolute bottom-3 left-3 z-[1000] rounded-panel p-2.5 border border-[var(--tremor-border)]" style={{ backgroundColor: "rgba(26, 31, 46, 0.9)" }}>
        <div className="space-y-1.5">
          {(["critical", "high", "elevated", "watch"] as const).map((s) => (
            <div key={s} className="flex items-center gap-2">
              <span
                className="w-3 h-2 rounded-panel"
                style={{ backgroundColor: SEVERITY_FILL[s] }}
              />
              <span className="text-[10px] text-[var(--tremor-text-muted)] capitalize">
                {s}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
