import React, { useEffect, useRef, useState } from "react";
import { Modal } from "./Workspaces";

const base = import.meta.env.BASE_URL + "ventback/";
export const ventback = {
  id: "ventback", title: "Ventback", type: "3d", subtitle: "3D · Animated creature",
  prompt: "Create an original, polished, animated 3D model of the Ventback from FallRPG. The adult lives among hot volcanic rocks, has insulating scales and hollow dorsal structures that release heat, and fiercely guards its nest where snow overhangs warm rock. Make this ecology legible in the animal itself. Aim for a memorable silhouette from multiple angles, believable weight and anatomy, finely resolved surfaces, clearly hollow vents, restrained effects motivated by the anatomy, and expressive seamless movement including a living idle and a defensive heat release. Preserve the first version, critique it, then implement the worthwhile fixes and verify the final model.",
  results: [
    { slug: "team", variant: "many subagents on high" },
    { slug: "solo", variant: "single thread extra high" },
  ].map((entry) => ({ ...entry, model: "GPT-6.3 Astra", base: base + entry.slug + "/" })),
};

const media = {
  model: ["View in 3D", "Ventback.glb"],
  hero: ["Portrait", "hero.png"],
  sheet: ["All angles", "sheet.png"],
  movie: ["Movie", "preview.mp4"],
  revision: ["Before & after", "revision.mp4"],
  compare: ["Compare movies", "comparison.mp4"],
};

export function VentbackResult({ entry, onInspect, children }) {
  const [failed, setFailed] = useState(false);
  const title = "Ventback · " + entry.variant;
  const hero = entry.base + "hero.png";
  return <section aria-label={title}>
    <div className="result-heading">
      {children}
      <a className="source-link" href={entry.base + "source.zip"} download={`Ventback-${entry.slug}-source.zip`}>Source ↓</a>
    </div>
    {failed ? <a href={hero}>Couldn’t load portrait · Open PNG</a> :
      <button className="test-art" onClick={() => onInspect({ entry, mode: "hero" })} aria-label={"Enlarge " + title}>
        <img src={hero} alt={title} loading="lazy" onError={() => setFailed(true)} />
      </button>}
    <div className="ventback-links">
      {["model", "movie", "sheet", "revision"].map((mode) =>
        <button key={mode} onClick={() => onInspect({ entry, mode })}>{media[mode][0]}</button>)}
    </div>
  </section>;
}

export function VentbackViewer({ task, entry, mode, onClose, ModelButtons }) {
  const [current, setCurrent] = useState(entry);
  const [failed, setFailed] = useState(false);
  const [label, file] = media[mode];
  const src = (current?.base ?? base) + file;
  const title = task.title + " · " + label;
  const image = file.endsWith(".png");
  return <Modal title={title} className="test-viewer ventback-viewer" onClose={onClose}>
    <header className="workspace-head">
      <h2>{title}</h2>
      <div className="workspace-actions">
        <a href={src} download={`Ventback-${current?.slug ?? "both"}-${file}`}>↓ {file.split(".").pop().toUpperCase()}</a>
        <form method="dialog"><button>Close</button></form>
      </div>
    </header>
    {current && (task.results.length > 1 ?
      <ModelButtons task={task} current={current} onChange={(next) => { setCurrent(next); setFailed(false); }} />
      : <p className="workspace-note">{current.model} · {current.variant}</p>)}
    {mode === "model" ? <Model key={src} entry={current} src={src} /> :
      failed ? <p role="alert">Couldn’t load {label}. <a href={src}>Open {file}</a></p> :
      image ? <img key={src} src={src} alt={label + " · " + current.variant} onError={() => setFailed(true)} /> :
      <video key={src} aria-label={title} src={src} controls playsInline autoPlay muted loop onError={() => setFailed(true)} />}
  </Modal>;
}

function Model({ entry, src }) {
  const canvas = useRef(null);
  const [viewer, setViewer] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    import("./modelViewer").then(async ({ createViewer }) => {
      if (signal.aborted) return;
      const scene = await createViewer(canvas.current, src, signal);
      if (!signal.aborted) setViewer(scene);
    }).catch((err) => { if (!signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [src, attempt]);
  return <>
    <div className="ventback-stage">
      {error ? <p role="alert">Couldn’t show Ventback in 3D ({error}).{" "}
        <button onClick={() => { setError(""); setAttempt(attempt + 1); }}>Retry</button>{" "}
        <a href={entry.base + "preview.mp4"}>Watch movie</a>
      </p> : <>
        {!viewer && <span role="status">Loading Ventback…</span>}
        <canvas tabIndex={0} ref={canvas} aria-label={"Animated Ventback · " + entry.variant}
          aria-describedby="orbit-hint" onKeyDown={(e) => {
            if (viewer?.navigate(e.key)) e.preventDefault();
          }} />
      </>}
    </div>
    {viewer && <div className="workspace-actions ventback-controls">
      <button onClick={() => { viewer.pause(!paused); setPaused(!paused); }}>{paused ? "Play" : "Pause"}</button>
      <button onClick={viewer.reset}>Reset view</button>
      <span id="orbit-hint">Drag or use arrows to rotate · Pinch, scroll or use +/− to zoom</span>
    </div>}
  </>;
}
