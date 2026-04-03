import type { TrafficLightColor } from "@/lib/types";

const COLOR_MAP: Record<TrafficLightColor, string> = {
  GREEN: "bg-traffic-green",
  AMBER: "bg-traffic-amber",
  RED: "bg-traffic-red",
};

interface Props {
  color: TrafficLightColor;
  size?: "sm" | "md" | "lg";
}

export function TrafficLight({ color, size = "md" }: Props) {
  const sizeClass = { sm: "w-2 h-2", md: "w-3 h-3", lg: "w-4 h-4" }[size];

  return (
    <span
      className={`inline-block rounded-full ${COLOR_MAP[color]} ${sizeClass}`}
      role="img"
      aria-label={color.toLowerCase()}
    />
  );
}
