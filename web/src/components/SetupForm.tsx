import type { RefObject } from "react";
import type { Difficulty, Framework } from "../lib/types";
import { FrameworkPicker } from "./FrameworkPicker";

export function SetupForm({
  framework,
  onFramework,
  role,
  onRole,
  difficulty,
  onDifficulty,
  theme,
  onTheme,
  roleInputRef,
}: {
  framework: Framework;
  onFramework: (f: Framework, trigger: HTMLElement) => void;
  role: string;
  onRole: (v: string) => void;
  difficulty: Difficulty;
  onDifficulty: (d: Difficulty) => void;
  theme: string;
  onTheme: (v: string) => void;
  roleInputRef?: RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="shell">
      <div className="core core--setup">
        <div className="core-head">
          <div>
            <span className="smallcaps">Step one</span>
            <h2 className="core-title">Choose your arena</h2>
          </div>
        </div>

        <FrameworkPicker value={framework} onChange={onFramework} />

        <div className="fields fields--setup">
          <label className="field">
            <span>
              Your role or domain
              <span className="field-req" aria-hidden="true">
                *
              </span>
            </span>
            <input
              ref={roleInputRef}
              value={role}
              onChange={(e) => onRole(e.target.value)}
              placeholder="e.g. Backend Engineer"
              maxLength={120}
              required
              aria-required="true"
            />
          </label>
          <label className="field">
            <span>Difficulty</span>
            <select value={difficulty} onChange={(e) => onDifficulty(e.target.value as Difficulty)}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </label>
          <label className="field">
            <span>Focus theme (optional)</span>
            <input
              value={theme}
              onChange={(e) => onTheme(e.target.value)}
              placeholder="e.g. Production outage"
              maxLength={160}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
