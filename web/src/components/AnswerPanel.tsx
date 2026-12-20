import { useEffect, useRef, useState } from "react";
import { MAX_RECORD_SECONDS, startRecording, type Recorder } from "../lib/audio";

type Tab = "mic" | "text";

function MicIcon() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" focusable="false">
      <rect x="5.5" y="1.5" width="5" height="8" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M3.2 7.5a4.8 4.8 0 0 0 9.6 0M8 12.3V14.5M5.5 14.5h5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TextIcon() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" focusable="false">
      <path
        d="M2.5 4h11M2.5 8h11M2.5 12h7"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AnswerPanel({
  speakerRole,
  onSpeakerRole,
  submitting,
  onSubmitText,
  onSubmitAudio,
}: {
  speakerRole: string;
  onSpeakerRole: (v: string) => void;
  submitting: boolean;
  onSubmitText: (transcript: string) => void;
  onSubmitAudio: (blob: Blob, durationSeconds: number) => void;
}) {
  const [tab, setTab] = useState<Tab>("mic");
  const [text, setText] = useState("");
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [audioURL, setAudioURL] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);
  const recRef = useRef<Recorder | null>(null);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      recRef.current?.cancel();
      if (audioURL) URL.revokeObjectURL(audioURL);
    };
  }, [audioURL]);

  async function handleRecord() {
    setRecordError(null);
    try {
      const { recorder } = await startRecording();
      recRef.current = recorder;
      startRef.current = Date.now();
      setElapsed(0);
      setRecording(true);
      timerRef.current = window.setInterval(() => {
        const s = Math.floor((Date.now() - startRef.current) / 1000);
        setElapsed(s);
        if (s >= MAX_RECORD_SECONDS) void handleStop();
      }, 250);
    } catch (e) {
      setRecordError(e instanceof Error ? e.message : "Could not start recording.");
    }
  }

  async function handleStop() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const rec = recRef.current;
    recRef.current = null;
    setRecording(false);
    if (!rec) return;
    try {
      const blob = await rec.stop();
      const secs = Math.max(1, Math.round((Date.now() - startRef.current) / 1000));
      setAudioBlob(blob);
      setAudioURL((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
      setElapsed(secs);
    } catch {
      setRecordError("Recording failed. Try again.");
    }
  }

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const spokenSeconds = Math.max(1, Math.round((wordCount / 130) * 60));
  const recordProgress = Math.min(100, (elapsed / MAX_RECORD_SECONDS) * 100);

  return (
    <div className="shell">
      <div className="core">
        <div className="core-head">
          <div>
            <span className="smallcaps">Step two</span>
            <h2 className="core-title">Deliver your answer</h2>
          </div>
        </div>

        <div className="answer-controls">
          <label className="field field-speaker">
            <span>Speaking as</span>
            <input
              value={speakerRole}
              onChange={(e) => onSpeakerRole(e.target.value)}
              placeholder="Professional"
              maxLength={120}
            />
          </label>

          <div className="field field-mode">
            <span>Answer mode</span>
            <div className="seg seg--mode" role="group" aria-label="Answer mode">
              <button type="button" aria-pressed={tab === "mic"} onClick={() => setTab("mic")}>
                <MicIcon />
                Mic
              </button>
              <button type="button" aria-pressed={tab === "text"} onClick={() => setTab("text")}>
                <TextIcon />
                Text
              </button>
            </div>
          </div>
        </div>

        {tab === "mic" ? (
          <div>
            <div className="recorder">
              {!recording ? (
                <button className="btn btn--record" onClick={handleRecord} disabled={submitting}>
                  Record
                  <span className="btn-icon" aria-hidden="true">
                    ●
                  </span>
                </button>
              ) : (
                <button className="btn btn--primary" onClick={handleStop}>
                  Stop
                  <span className="btn-icon" aria-hidden="true">
                    ■
                  </span>
                </button>
              )}
              <span className="timer" data-live={recording}>
                <span className="timer-dot" aria-hidden="true" />
                {mm}:{ss} / {String(Math.floor(MAX_RECORD_SECONDS / 60)).padStart(2, "0")}:00
              </span>
            </div>

            {(recording || audioURL) && (
              <div className="rec-track" aria-hidden="true">
                <span style={{ width: `${recordProgress}%` }} />
              </div>
            )}

            {recordError && <p className="field-error">{recordError}</p>}

            {audioURL ? (
              <div className="playback">
                <audio controls src={audioURL} />
                <div>
                  <button
                    className="btn btn--primary"
                    disabled={submitting || !audioBlob}
                    onClick={() => audioBlob && onSubmitAudio(audioBlob, elapsed)}
                  >
                    {submitting ? "Scoring" : "Submit recording"}
                    <span className="btn-icon" aria-hidden="true">
                      →
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <p className="hint hint--recorder">
                Record up to three minutes, then submit. No microphone?{" "}
                <button type="button" className="link-btn" onClick={() => setTab("text")}>
                  Switch to text
                </button>
              </p>
            )}
          </div>
        ) : (
          <div>
            <textarea
              className="writer"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your answer exactly as you would say it aloud…"
            />
            <div className="writer-foot">
              <span className="hint">
                {wordCount} words{wordCount > 0 ? ` · ≈ ${spokenSeconds}s aloud` : ""}
              </span>
              <button
                className="btn btn--primary"
                disabled={submitting || text.trim().length === 0}
                onClick={() => onSubmitText(text.trim())}
              >
                {submitting ? "Scoring" : "Submit answer"}
                <span className="btn-icon" aria-hidden="true">
                  →
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
