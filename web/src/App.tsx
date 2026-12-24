import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import "./index.css";
import { Landing } from "./components/Landing";
import { PracticeWorkspace } from "./components/PracticeWorkspace";
import { linkProps, useRoute } from "./lib/router";
import { useTheme } from "./lib/theme";
import { useOverlay } from "./lib/useOverlay";

const MENU_BREAKPOINT = 800;

function ThemeToggle({ theme, onToggle }: { theme: string; onToggle: () => void }) {
  return (
    <div className="seg seg--compact" role="group" aria-label="Colour theme">
      <button
        type="button"
        aria-pressed={theme === "light"}
        onClick={() => theme !== "light" && onToggle()}
      >
        Daylight
      </button>
      <button
        type="button"
        aria-pressed={theme === "dark"}
        onClick={() => theme !== "dark" && onToggle()}
      >
        Dusk
      </button>
    </div>
  );
}

export function App() {
  const { route, framework } = useRoute();
  const { theme, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const { trapFocus } = useOverlay<HTMLDivElement>({
    open: menuOpen,
    onClose: closeMenu,
    panelRef: drawerRef,
    triggerRef: menuButtonRef,
    initialFocusRef: closeButtonRef,
  });

  useEffect(() => {
    closeMenu();
  }, [route, closeMenu]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > MENU_BREAKPOINT) setMenuOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <div className="app-shell">
      <div className="app">
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>

        <header className="masthead">
          <a className="wordmark" {...linkProps("/")} aria-label="The Plan, overview">
            <span className="wordmark-mark">The Plan</span>
            <span className="wordmark-note">Rehearsal room</span>
          </a>

          <div className="masthead-nav">
            <nav className="masthead-links" aria-label="Primary">
              <a
                className="nav-link"
                aria-current={route === "/" ? "page" : undefined}
                {...linkProps("/")}
              >
                Overview
              </a>
              <a
                className="nav-link"
                aria-current={route === "/practice" ? "page" : undefined}
                {...linkProps("/practice")}
              >
                Practice
              </a>
            </nav>
            <ThemeToggle theme={theme} onToggle={toggle} />
            {route === "/" && (
              <a className="btn btn--primary btn--nav" {...linkProps("/practice")}>
                Start practising
                <span className="btn-icon" aria-hidden="true">
                  →
                </span>
              </a>
            )}
          </div>

          <button
            type="button"
            className="menu-toggle"
            ref={menuButtonRef}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            onClick={() => setMenuOpen(true)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                d="M4 8h16M4 16h16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </header>

        <div
          id="site-menu"
          className="drawer"
          data-open={menuOpen}
          inert={!menuOpen}
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          ref={drawerRef}
          onKeyDown={trapFocus}
        >
          <div className="drawer-top">
            <button
              type="button"
              className="drawer-close"
              ref={closeButtonRef}
              aria-label="Close menu"
              onClick={closeMenu}
            >
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            <span className="wordmark">
              <span className="wordmark-mark">The Plan</span>
              <span className="wordmark-note">Rehearsal room</span>
            </span>
          </div>

          <nav className="drawer-nav" aria-label="Mobile">
            <a className="drawer-link" style={{ "--i": 0 } as CSSProperties} {...linkProps("/")}>
              <span className="drawer-link-label">Overview</span>
              <span className="drawer-link-note">
                What this is, and the eleven methodologies
              </span>
            </a>
            <a
              className="drawer-link"
              style={{ "--i": 1 } as CSSProperties}
              {...linkProps("/practice")}
            >
              <span className="drawer-link-label">Start practising</span>
              <span className="drawer-link-note">Pick a framework and deliver an answer</span>
            </a>
          </nav>

          <div className="drawer-foot">
            <span className="drawer-foot-label">Room light</span>
            <ThemeToggle theme={theme} onToggle={toggle} />
          </div>
        </div>

        <main id="main-content" className="site-main" tabIndex={-1}>
          {route === "/" ? (
            <Landing />
          ) : (
            <PracticeWorkspace key={framework ?? "default"} initialFramework={framework} />
          )}
        </main>
      </div>

      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-copy">
            <span className="footer-mark">The Plan</span>
            <span>Rehearse the room before you walk into it.</span>
          </div>
          <span className="footer-meta">Executive communication practice</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
