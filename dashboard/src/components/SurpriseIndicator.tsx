interface Props {
  score: number | null;
  isNovel: boolean;
}

export function SurpriseIndicator({ score, isNovel }: Props) {
  if (score === null) return null;

  const label =
    score >= 0.8 ? "Very high" : score >= 0.6 ? "High" : score >= 0.4 ? "Moderate" : "Low";

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-mono">
      <span className="text-[var(--tremor-text-muted)]">{score.toFixed(2)}</span>
      {isNovel && (
        <span className="px-1.5 py-0.5 text-[10px] font-medium bg-tremor-gold/10 text-tremor-gold border border-tremor-gold/20 rounded-panel">
          NOVEL
        </span>
      )}
      <span className="sr-only">{label} surprise</span>
    </span>
  );
}
