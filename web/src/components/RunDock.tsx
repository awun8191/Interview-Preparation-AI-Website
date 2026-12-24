import type { Difficulty } from "../lib/types";

const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export function RunDock({
  framework,
  difficulty,
  role,
  generating,
  onGenerate,
  onRequireRole,
}: {
  framework: string;
  difficulty: Difficulty;
  role: string;
  generating: boolean;
  onGenerate: () => void;
  onRequireRole: () => void;
}) {
  const ready = role.trim().length >= 2;

  return (
    <div className="run-dock" role="region" aria-label="Generate a scenario">
      <div className="run-dock-inner">
        {ready ? (
          <span className="run-dock-status" data-ready="true">
            {framework} · {DIFFICULTY_LABEL[difficulty]}
          </span>
        ) : (
          <button type="button" className="run-dock-status run-dock-action" onClick={onRequireRole}>
            Add your role or domain to continue.
          </button>
        )}
        <button
          type="button"
          className="btn btn--primary"
          onClick={onGenerate}
          disabled={!ready || generating}
        >
          {generating ? "Composing scenario" : "Generate scenario"}
          <span className="btn-icon" aria-hidden="true">
            →
          </span>
        </button>
      </div>
    </div>
  );
}
