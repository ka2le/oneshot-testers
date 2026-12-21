import React, { useEffect, useRef, useState } from "react";
import { games, ringColor } from "./games";
import { Modal } from "./Workspaces";
import benchmark from "./benchmark.json";
import { ventback, VentbackResult, VentbackViewer } from "./Ventback";
import "./others.css";

export const categories = new Map([
  ["", "All"], ["3d", "3D"], ["svg", "SVG"], ["audio", "Sound"], ["code", "Code"], ["ui", "UI"],
]);

// The blind letters were assigned separately for every prompt.
const tasks = benchmark.map(({ id, title, prompt, entries }) => {
  const [type, level] = id.split("-");
  const results = Object.entries(entries).map(([slug, letter]) => {
    const game = games.find((g) => g.file === `benchmark-01/lane-tap/${slug}/index.html`);
    const base = `${import.meta.env.BASE_URL}benchmark-01/${id}/${slug}/`;
    const href = id === "ui-easy" ? game.href : base + "index.html";
    const source = { audio: base + "generate.py", code: base + "solution.mjs", ui: href }[type];
    return { slug, model: game.model, letter, base, href, source };
  });
  const subtitle = `${categories.get(type)} · ${level === "easy" ? "Easy" : "Hard"}`;
  return { id, title, prompt, type, subtitle, results };
});

export function TestFilters({ category, onChange }) {
  const choices = [...categories].map(([key, name]) => (
    <button className="fam" key={key} aria-pressed={category === key} onClick={() => {
      onChange(key);
      window.scrollTo(0, 0);
    }}>{name}</button>
  ));
  return <>
    <nav className="models" aria-label="Test category">{choices}</nav>
    <nav className="chips" aria-label="Test category"><div className="chip-row">{choices}</div></nav>
  </>;
}

function Credit({ entry }) {
  return <span className="test-credit">{entry.model} <span>· {entry.variant || entry.letter}</span></span>;
}

function ModelButtons({ task, current, onChange }) {
  return <div className="test-models" role="group" aria-label={task.title + " models"}>
    {task.results.map((entry) => (
      <button key={entry.slug} aria-pressed={current === entry} onClick={() => onChange(entry)}>
        <Credit entry={entry} />
      </button>
    ))}
  </div>;
}

function Source({ entry }) {
  const [text, setText] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch(entry.source, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      })
      .then(setText)
      .catch((err) => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [entry.source, attempt]);
  const filename = entry.source.split("/").pop();
  return <div className="test-source">
    <a href={entry.source} download>↓ {filename}</a>
    {error ? <p role="alert">Couldn’t load {entry.model} {filename} ({error}).{" "}
      <button onClick={() => { setError(""); setAttempt(attempt + 1); }}>Retry</button>
    </p> : <pre tabIndex={0} aria-label={entry.model + " " + filename}>
      <code>{text ?? "Loading…"}</code>
    </pre>}
  </div>;
}

function CodeTask({ task }) {
  const [slug, setSlug] = useState(task.results[0].slug);
  const current = task.results.find((entry) => entry.slug === slug) ?? task.results[0];
  return <>
    <ModelButtons task={task} current={current} onChange={(entry) => setSlug(entry.slug)} />
    <Source key={current.slug} entry={current} />
  </>;
}

function ResultViewer({ task, entry, onClose }) {
  const [current, setCurrent] = useState(entry);
  const image = current.base + "illustration.svg";
  return <Modal title={task.title} className="test-viewer" onClose={onClose}>
    <header className="workspace-head">
      <h2>{task.title}</h2>
      <div className="workspace-actions">
        {task.type === "svg" && <a href={image} target="_blank" rel="noopener">Open SVG ↗</a>}
        <form method="dialog"><button>Close</button></form>
      </div>
    </header>
    <ModelButtons task={task} current={current} onChange={setCurrent} />
    {task.type === "svg"
      ? <img src={image} alt={task.title + " by " + current.model} />
      : <Source key={current.slug} entry={current} />}
  </Modal>;
}

function Effect({ name, entry }) {
  const audio = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const src = entry.base + name.toLowerCase() + ".wav";
  return <div>
    <audio ref={audio} src={src} preload="none" onPlaying={() => setPlaying(true)}
      onPause={() => setPlaying(false)} onError={() => setFailed(true)} />
    <button aria-label={`Play ${name} by ${entry.model}`} className={playing ? "sounding" : ""}
      onClick={() => {
        if (failed) audio.current.load();
        setFailed(false);
        audio.current.currentTime = 0;
        audio.current.play().catch((err) => { if (err.name !== "AbortError") setFailed(true); });
      }}>
      <span aria-hidden="true">▶</span> {name}
    </button>
    {failed && <a href={src}>Playback failed · Open WAV</a>}
  </div>;
}

function Result({ task, entry, onInspect }) {
  const [failed, setFailed] = useState(false);
  const label = task.title + " by " + entry.model;
  if (task.type === "svg") {
    const src = entry.base + "illustration.svg";
    return <div>
      <div className="result-heading"><Credit entry={entry} /></div>
      {failed ? <a href={src}>Couldn’t load {label} · Open SVG</a> :
        <button className="test-art" onClick={onInspect} aria-label={"Enlarge " + label}>
          <img src={src} loading="lazy" alt={label} onError={() => setFailed(true)}
            width={task.id === "svg-hard" ? 1600 : 1200} height={task.id === "svg-hard" ? 1000 : 800} />
        </button>}
    </div>;
  }
  return <div>
    <div className="result-heading">
      <Credit entry={entry} />
      <button className="source-link" aria-label={"Source code for " + label} onClick={onInspect}>Code</button>
    </div>
    {task.type === "ui" ? (
      <a className="test-launch" href={entry.href} aria-label={(task.id === "ui-easy" ? "Play " : "Open ") + label}>
        <img src={entry.base + "preview.jpg"} width="390" height="770" loading="lazy" alt="" />
        {task.id === "ui-easy" ? "Play Lane Tap" : "Open Ace Card"}
      </a>
    ) : task.id === "audio-hard" ? <>
      <audio controls preload="none" src={entry.base + "forest.wav"} aria-label={label} onError={() => setFailed(true)} />
      {failed && <a href={entry.base + "forest.wav"}>Playback failed · Open WAV</a>}
    </> : <div className="test-effects">
      {["Coin", "Spell", "Explosion"].map((name) => <Effect key={name} name={name} entry={entry} />)}
    </div>}
  </div>;
}

function Test({ task }) {
  const [prompt, setPrompt] = useState(false);
  const [inspected, setInspected] = useState(null);
  const is3D = task.type === "3d";
  return <article className="card test" aria-label={task.title} style={{ "--c": ringColor(task.title) }}>
    <header className="cover">
      <div>
        <h2>{task.title}</h2>
        <span className="sub">{task.subtitle}{task.id === "audio-hard" && " · 2 min music loop"}</span>
      </div>
      <div className="workspace-actions">
        {is3D && task.results.length > 1 &&
          <button className="ghost" onClick={() => setInspected({ mode: "compare" })}>Compare movies</button>}
        <button className="ghost" aria-expanded={prompt} aria-controls={task.id}
          onClick={() => setPrompt(!prompt)}>Prompt {prompt ? "−" : "+"}</button>
      </div>
    </header>
    <p id={task.id} className="test-prompt" hidden={!prompt}>{task.prompt}</p>
    {task.type === "code" ? <CodeTask task={task} /> :
      <div className={`test-results results-${task.type}`}>
        {task.results.map((entry) => is3D
          ? <VentbackResult key={entry.slug} entry={entry} onInspect={setInspected}>
              <Credit entry={entry} />
            </VentbackResult>
          : <Result key={entry.slug} task={task} entry={entry} onInspect={() => setInspected(entry)} />)}
      </div>}
    {inspected && (is3D
      ? <VentbackViewer {...inspected} task={task} ModelButtons={ModelButtons} onClose={() => setInspected(null)} />
      : <ResultViewer task={task} entry={inspected} onClose={() => setInspected(null)} />)}
  </article>;
}

export function Others({ category, search }) {
  const playing = useRef(null);
  const query = search.trim().toLowerCase();
  const matches = [ventback, ...tasks].filter((task) => !category || task.type === category).map((task) => {
    const terms = [task.title, task.subtitle, task.prompt, task.id].join(" ");
    const results = task.results.filter(({ model, variant }) =>
      [terms, model, variant].join(" ").toLowerCase().includes(query));
    return { ...task, results };
  }).filter((task) => task.results.length);
  return <div className="tests" onPlayCapture={(event) => {
    if (playing.current !== event.target) playing.current?.pause();
    playing.current = event.target;
  }}>
    {matches.map((task, i) => <React.Fragment key={task.id}>
      {task.type !== "3d" && (!i || matches[i - 1].type === "3d") &&
        <span className="test-context">Benchmark 01 · High effort</span>}
      <Test task={task} />
    </React.Fragment>)}
    {!matches.length && <p className="empty">Nothing found.</p>}
  </div>;
}
