"use client";

import { useState } from "react";

type Step = {
  id: string;
  system: string;
  user: string;
};

type Flavor = {
  id: string;
  name: string;
  steps: Step[];
};

const initialFlavors: Flavor[] = [
  {
    id: "1",
    name: "pizza burger",
    steps: [
      { id: "s1", system: "You are an image analyst.", user: "Describe what you see in this image in detail." },
      { id: "s2", system: "You are a comedian.", user: "Based on this description, write something funny." },
      { id: "s3", system: "", user: "Make it even funnier." },
    ],
  },
  {
    id: "2",
    name: "Melancholic, aesthetically beautiful, quietly devastating humor",
    steps: [],
  },
  {
    id: "3",
    name: "gelat",
    steps: [],
  },
];

export default function DashboardPage() {
  const [flavors, setFlavors] = useState<Flavor[]>(initialFlavors);
  const [newFlavor, setNewFlavor] = useState("");
  const [activeFlavorId, setActiveFlavorId] = useState<string | null>("1");
  const [newSystem, setNewSystem] = useState("");
  const [newUser, setNewUser] = useState("");
  const [captions, setCaptions] = useState<string[]>([
    "Camus would approve — revolt, grin, repeat.",
    "Everyone here is pretending to know what they're doing.",
    "This was supposed to be the fun part.",
  ]);
  const [theme, setTheme] = useState<"light" | "system" | "dark">("system");

  const activeFlavor = flavors.find((f) => f.id === activeFlavorId) ?? null;

  function addFlavor() {
    if (!newFlavor.trim()) return;
    const id = Date.now().toString();
    setFlavors((prev) => [...prev, { id, name: newFlavor.trim(), steps: [] }]);
    setNewFlavor("");
  }

  function deleteFlavor(id: string) {
    setFlavors((prev) => prev.filter((f) => f.id !== id));
    if (activeFlavorId === id) setActiveFlavorId(null);
  }

  function addStep() {
    if (!activeFlavor || !newUser.trim()) return;
    const step: Step = {
      id: Date.now().toString(),
      system: newSystem.trim(),
      user: newUser.trim(),
    };
    setFlavors((prev) =>
      prev.map((f) =>
        f.id === activeFlavor.id ? { ...f, steps: [...f.steps, step] } : f
      )
    );
    setNewSystem("");
    setNewUser("");
  }

  function deleteStep(stepId: string) {
    if (!activeFlavor) return;
    setFlavors((prev) =>
      prev.map((f) =>
        f.id === activeFlavor.id
          ? { ...f, steps: f.steps.filter((s) => s.id !== stepId) }
          : f
      )
    );
  }

  function moveStep(stepId: string, dir: "up" | "down") {
    if (!activeFlavor) return;
    const steps = [...activeFlavor.steps];
    const idx = steps.findIndex((s) => s.id === stepId);
    if (dir === "up" && idx === 0) return;
    if (dir === "down" && idx === steps.length - 1) return;
    const swap = dir === "up" ? idx - 1 : idx + 1;
    [steps[idx], steps[swap]] = [steps[swap], steps[idx]];
    setFlavors((prev) =>
      prev.map((f) => (f.id === activeFlavor.id ? { ...f, steps } : f))
    );
  }

  const themeClass =
    theme === "dark" ? "dark" : theme === "light" ? "light" : "";

  return (
    <div className={themeClass} style={{ minHeight: "100vh", background: "var(--bg-page)" }}>
      <style>{`
        :root {
          --bg-page: #F5F4F0;
          --bg-surface: #FFFFFF;
          --bg-muted: #F0EEE9;
          --border: rgba(0,0,0,0.08);
          --border-hover: rgba(0,0,0,0.18);
          --text-primary: #1A1A18;
          --text-secondary: #6B6B67;
          --text-tertiary: #9E9E99;
          --purple-bg: #EEEDFE;
          --purple-mid: #7F77DD;
          --purple-deep: #3C3489;
          --purple-badge-text: #3C3489;
          --coral: #F0997B;
          --teal: #5DCAA5;
          --blue: #85B7EB;
          --danger-bg: #FCEBEB;
          --danger-text: #A32D2D;
          --danger-border: #F09595;
        }
        .dark {
          --bg-page: #141413;
          --bg-surface: #1E1E1C;
          --bg-muted: #252523;
          --border: rgba(255,255,255,0.08);
          --border-hover: rgba(255,255,255,0.18);
          --text-primary: #F0EFE9;
          --text-secondary: #A0A09A;
          --text-tertiary: #6B6B67;
          --purple-bg: #26215C;
          --purple-mid: #7F77DD;
          --purple-deep: #AFA9EC;
          --purple-badge-text: #CECBF6;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }

        .topbar {
          background: var(--bg-surface);
          border-bottom: 0.5px solid var(--border);
          padding: 18px 28px 16px;
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          position: sticky;
          top: 0;
          z-index: 10;
        }
        .logo-dots { display: flex; gap: 5px; margin-bottom: 6px; }
        .dot { width: 8px; height: 8px; border-radius: 50%; }
        .logo-title { font-size: 28px; font-weight: 500; color: var(--text-primary); letter-spacing: -0.8px; line-height: 1; }

        .theme-switcher {
          display: flex; gap: 2px;
          background: var(--bg-muted);
          border: 0.5px solid var(--border);
          border-radius: 8px; padding: 3px;
          margin-bottom: 3px;
        }
        .theme-btn {
          font-size: 11px; padding: 4px 10px; border-radius: 6px;
          border: none; cursor: pointer; background: transparent;
          color: var(--text-secondary); transition: all 0.15s;
          font-family: inherit;
        }
        .theme-btn.active {
          background: var(--bg-surface); color: var(--text-primary);
          font-weight: 500; border: 0.5px solid var(--border);
        }

        .content { padding: 28px; max-width: 720px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }

        .add-row { display: flex; gap: 10px; }
        .flavor-input {
          flex: 1; height: 42px;
          border: 0.5px solid var(--border-hover);
          border-radius: 12px; padding: 0 16px; font-size: 14px;
          background: var(--bg-surface); color: var(--text-primary);
          outline: none; font-family: inherit;
          transition: border-color 0.15s;
        }
        .flavor-input:focus { border-color: var(--purple-mid); }
        .add-btn {
          height: 42px; padding: 0 20px; border-radius: 12px;
          border: none; background: var(--purple-deep);
          color: #EEEDFE; font-size: 13px; font-weight: 500;
          cursor: pointer; white-space: nowrap;
          display: flex; align-items: center; gap: 6px;
          font-family: inherit; transition: opacity 0.15s;
        }
        .add-btn:hover { opacity: 0.85; }

        .section-label {
          font-size: 11px; font-weight: 500; color: var(--text-tertiary);
          letter-spacing: 0.08em; text-transform: uppercase;
        }

        .flavors-list { display: flex; flex-direction: column; gap: 6px; }
        .flavor-card {
          background: var(--bg-surface);
          border: 0.5px solid var(--border);
          border-radius: 12px; padding: 12px 16px;
          display: flex; align-items: center; justify-content: space-between; gap: 12px;
          cursor: pointer; transition: border-color 0.15s;
        }
        .flavor-card:hover { border-color: var(--border-hover); }
        .flavor-card.active { border: 1.5px solid var(--purple-mid); background: var(--purple-bg); }
        .flavor-card.active .flavor-name { color: var(--purple-deep); }

        .flavor-left { display: flex; align-items: center; gap: 10px; flex: 1; min-width: 0; }
        .flavor-icon { font-size: 15px; color: var(--text-tertiary); flex-shrink: 0; }
        .flavor-card.active .flavor-icon { color: var(--purple-mid); }
        .flavor-name { font-size: 14px; font-weight: 500; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .step-badge {
          font-size: 11px; font-weight: 500;
          background: #CECBF6; color: var(--purple-badge-text);
          border-radius: 20px; padding: 2px 9px; flex-shrink: 0;
        }

        .flavor-actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
        .steps-btn {
          height: 30px; padding: 0 14px; border-radius: 8px;
          border: 0.5px solid var(--border-hover);
          background: transparent; color: var(--text-secondary);
          font-size: 12px; font-weight: 500; cursor: pointer;
          display: flex; align-items: center; gap: 5px;
          font-family: inherit; transition: all 0.15s;
        }
        .steps-btn.active { background: var(--purple-deep); border-color: var(--purple-deep); color: #EEEDFE; }
        .del-btn {
          width: 30px; height: 30px; border-radius: 8px;
          border: 0.5px solid var(--border);
          background: transparent; color: var(--text-tertiary);
          font-size: 14px; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.15s;
        }
        .del-btn:hover { border-color: var(--danger-border); color: var(--danger-text); background: var(--danger-bg); }

        .steps-panel {
          background: var(--bg-surface);
          border: 0.5px solid var(--border);
          border-radius: 12px; overflow: hidden;
        }
        .steps-header {
          padding: 14px 18px;
          border-bottom: 0.5px solid var(--border);
          display: flex; align-items: center; justify-content: space-between;
        }
        .steps-title { font-size: 14px; font-weight: 500; color: var(--text-primary); }
        .steps-editing { font-size: 12px; color: var(--text-tertiary); }
        .steps-editing span { color: var(--purple-mid); font-weight: 500; }
        .gen-btn {
          height: 34px; padding: 0 16px; border-radius: 8px;
          border: none; background: var(--purple-mid); color: #fff;
          font-size: 12px; font-weight: 500; cursor: pointer;
          display: flex; align-items: center; gap: 6px;
          font-family: inherit; transition: opacity 0.15s;
        }
        .gen-btn:hover { opacity: 0.85; }

        .steps-body { padding: 16px 18px; display: flex; flex-direction: column; gap: 12px; }
        .quick-add { display: flex; gap: 8px; }
        .quick-input {
          flex: 1; height: 34px;
          border: 0.5px solid var(--border-hover);
          border-radius: 8px; padding: 0 12px; font-size: 13px;
          background: var(--bg-muted); color: var(--text-primary);
          font-family: inherit; outline: none; transition: border-color 0.15s;
        }
        .quick-input:focus { border-color: var(--purple-mid); }
        .add-step-btn {
          height: 34px; padding: 0 14px; border-radius: 8px;
          border: 0.5px solid var(--border-hover);
          background: transparent; color: var(--text-secondary);
          font-size: 12px; font-weight: 500; cursor: pointer;
          white-space: nowrap; font-family: inherit; transition: all 0.15s;
        }
        .add-step-btn:hover { background: var(--bg-muted); }

        .step-card { border: 0.5px solid var(--border); border-radius: 8px; overflow: hidden; }
        .step-head {
          padding: 8px 12px; background: var(--bg-muted);
          display: flex; align-items: center; justify-content: space-between;
          border-bottom: 0.5px solid var(--border);
        }
        .step-num { font-size: 12px; font-weight: 500; color: var(--text-secondary); }
        .step-sort { display: flex; gap: 4px; }
        .sort-btn {
          width: 24px; height: 24px;
          border: 0.5px solid var(--border); border-radius: 6px;
          background: transparent; color: var(--text-tertiary);
          font-size: 12px; cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          transition: all 0.15s;
        }
        .sort-btn:hover { border-color: var(--border-hover); color: var(--text-secondary); }
        .sort-btn.danger:hover { border-color: var(--danger-border); color: var(--danger-text); background: var(--danger-bg); }

        .step-cols { display: grid; grid-template-columns: 1fr 1fr; }
        .step-col { padding: 10px 12px; }
        .step-col + .step-col { border-left: 0.5px solid var(--border); }
        .col-label { font-size: 10px; font-weight: 500; color: var(--text-tertiary); letter-spacing: 0.07em; text-transform: uppercase; margin-bottom: 6px; }
        .col-text { font-size: 13px; color: var(--text-secondary); line-height: 1.5; }

        .captions-section { border: 0.5px solid var(--border); border-radius: 8px; overflow: hidden; }
        .captions-label { font-size: 12px; font-weight: 500; color: var(--text-secondary); padding: 10px 14px; border-bottom: 0.5px solid var(--border); }
        .caption-item { display: flex; align-items: flex-start; gap: 12px; padding: 10px 14px; border-bottom: 0.5px solid var(--border); }
        .caption-item:last-child { border-bottom: none; }
        .cap-num {
          width: 22px; height: 22px; border-radius: 50%;
          background: var(--bg-muted); border: 0.5px solid var(--border);
          font-size: 11px; font-weight: 500; color: var(--text-tertiary);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; margin-top: 1px;
        }
        .cap-text { font-size: 13px; color: var(--text-primary); line-height: 1.5; }

        .empty-state { text-align: center; padding: 32px 16px; color: var(--text-tertiary); font-size: 13px; }
      `}</style>

      {/* Top bar */}
      <div className="topbar">
        <div>
          <div className="logo-dots">
            <div className="dot" style={{ background: "#F0997B" }} />
            <div className="dot" style={{ background: "#5DCAA5" }} />
            <div className="dot" style={{ background: "#85B7EB" }} />
          </div>
          <h1 className="logo-title">Humor Flavors</h1>
        </div>
        <div className="theme-switcher">
          {(["light", "system", "dark"] as const).map((t) => (
            <button
              key={t}
              className={`theme-btn${theme === t ? " active" : ""}`}
              onClick={() => setTheme(t)}
            >
              {t === "light" ? "☀ Light" : t === "system" ? "System" : "☽ Dark"}
            </button>
          ))}
        </div>
      </div>

      <div className="content">
        {/* Add flavor */}
        <div className="add-row">
          <input
            className="flavor-input"
            type="text"
            placeholder="New flavor description…"
            value={newFlavor}
            onChange={(e) => setNewFlavor(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addFlavor()}
          />
          <button className="add-btn" onClick={addFlavor}>
            + Add flavor
          </button>
        </div>

        <p className="section-label">Your flavors</p>

        {/* Flavor list */}
        <div className="flavors-list">
          {flavors.map((flavor) => (
            <div
              key={flavor.id}
              className={`flavor-card${activeFlavorId === flavor.id ? " active" : ""}`}
              onClick={() =>
                setActiveFlavorId(
                  activeFlavorId === flavor.id ? null : flavor.id
                )
              }
            >
              <div className="flavor-left">
                <span className="flavor-icon">✦</span>
                <span className="flavor-name">{flavor.name}</span>
                {flavor.steps.length > 0 && (
                  <span className="step-badge">
                    {flavor.steps.length} step{flavor.steps.length !== 1 ? "s" : ""}
                  </span>
                )}
              </div>
              <div className="flavor-actions" onClick={(e) => e.stopPropagation()}>
                <button
                  className={`steps-btn${activeFlavorId === flavor.id ? " active" : ""}`}
                  onClick={() =>
                    setActiveFlavorId(
                      activeFlavorId === flavor.id ? null : flavor.id
                    )
                  }
                >
                  {activeFlavorId === flavor.id ? "✓ Steps" : "Steps"}
                </button>
                <button className="del-btn" onClick={() => deleteFlavor(flavor.id)}>
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Steps panel */}
        {activeFlavor && (
          <div className="steps-panel">
            <div className="steps-header">
              <div>
                <p className="steps-title">Steps</p>
                <p className="steps-editing">
                  Editing <span>{activeFlavor.name}</span>
                </p>
              </div>
              <button className="gen-btn">▷ Generate captions</button>
            </div>

            <div className="steps-body">
              {/* Quick add */}
              <div className="quick-add">
                <input
                  className="quick-input"
                  type="text"
                  placeholder="System prompt (optional)…"
                  value={newSystem}
                  onChange={(e) => setNewSystem(e.target.value)}
                />
                <input
                  className="quick-input"
                  type="text"
                  placeholder="User prompt…"
                  style={{ flex: 1.5 }}
                  value={newUser}
                  onChange={(e) => setNewUser(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addStep()}
                />
                <button className="add-step-btn" onClick={addStep}>
                  + Add step
                </button>
              </div>

              {/* Step cards */}
              {activeFlavor.steps.length === 0 && (
                <p className="empty-state">No steps yet. Add one above.</p>
              )}
              {activeFlavor.steps.map((step, idx) => (
                <div key={step.id} className="step-card">
                  <div className="step-head">
                    <span className="step-num">Step {idx + 1}</span>
                    <div className="step-sort">
                      <button
                        className="sort-btn"
                        onClick={() => moveStep(step.id, "up")}
                        title="Move up"
                      >
                        ↑
                      </button>
                      <button
                        className="sort-btn"
                        onClick={() => moveStep(step.id, "down")}
                        title="Move down"
                      >
                        ↓
                      </button>
                      <button
                        className="sort-btn danger"
                        onClick={() => deleteStep(step.id)}
                        title="Delete step"
                      >
                        🗑
                      </button>
                    </div>
                  </div>
                  <div className="step-cols">
                    <div className="step-col">
                      <p className="col-label">System</p>
                      <p className="col-text">{step.system || <span style={{ opacity: 0.4 }}>—</span>}</p>
                    </div>
                    <div className="step-col">
                      <p className="col-label">User</p>
                      <p className="col-text">{step.user}</p>
                    </div>
                  </div>
                </div>
              ))}

              {/* Generated captions */}
              {captions.length > 0 && (
                <div className="captions-section">
                  <p className="captions-label">Generated captions</p>
                  {captions.map((cap, i) => (
                    <div key={i} className="caption-item">
                      <span className="cap-num">{i + 1}</span>
                      <p className="cap-text">{cap}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}