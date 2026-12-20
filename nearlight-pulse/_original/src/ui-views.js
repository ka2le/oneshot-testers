import { laneColors } from './hit-feedback.js';

const worlds = ['#76edff', '#ffc782', '#71ffe0', '#ff9971', '#cca7ff'];
const title = track => track.title.replaceAll('&','&amp;').replaceAll('<','&lt;');

function controls(settings) {
  function range(name, label, min, max, step) {
    const value = Number(settings[name]);
    return `<label>${label}
      <input type="range" min="${min}" max="${max}" step="${step}" data-setting="${name}" value="${value}">
      <output>${name==='offset'?value+' ms':Math.round(value*100)+'%'}</output>
    </label>`;
  }
  return `<details class="settings">
    <summary>Sound &amp; timing</summary>
    <div class="settings-grid">
      ${range('music','Music',0,1,.05)}
      ${range('sfx','Effects',0,1,.05)}
      ${range('offset','Note offset',-150,150,5)}
      <p>Positive offsets move the notes later.</p>
    </div>
  </details>`;
}

function route(track, i, selected, best, chords) {
  return `<button class="route ${selected?'selected':''}" type="button" role="option"
    aria-selected="${selected}" tabindex="${selected?0:-1}" data-route="${i}" style="--world:${worlds[track.theme]}">
      <span class="route-name">${title(track)}</span>
      <span class="level">${track.difficulty}</span>
      <span class="details">${track.bpm} BPM · ${track.lanes} lanes${selected?` · ${chords} pairs`:''}</span>
      ${best===undefined?'':`<span class="record">Best ${best.toLocaleString()}</span>`}
    </button>`;
}

function legend(letter, number) {
  return `<b>${letter}</b><small>${number}</small>`;
}

export function menuView({tracks,selected,records,settings,chartStats}) {
  const track=tracks[selected];
  const guide=Array.from('ASDFGH'.slice(0,track.lanes),(letter,i)=>{
    const lane=i+(track.lanes===4?1:0);
    return `<span style="--lane:${laneColors[lane]}">${legend(letter,i+1)}</span>`;
  }).join('');
  return `<main class="menu">
    <h1>NEAR<span>LIGHT</span></h1>
    <div class="routes" role="listbox" aria-label="Choose a flight">
      ${tracks.map((t,i)=>route(t,i,i===selected,records[t.id],chartStats[i].chordCount)).join('')}
    </div>
    <div class="launch">
      <p>Press a letter, number or lane when a note hits the line.</p>
      <div class="guide">${guide}</div>
      <button class="primary" id="launch">Fly ${title(track)}</button>
    </div>
    ${controls(settings)}
  </main>`;
}

export function playView(track, lanes) {
  return `<canvas id="highway" aria-hidden="true"></canvas>
    <div class="hud">
      <div class="progress"><i id="progress"></i></div>
      <div class="health-wrap">
        <span>Hull</span>
        <div class="health"><i id="health"></i></div>
      </div>
      <div class="score-wrap"><span>${title(track)}</span><strong id="score">000000</strong></div>
      <div class="combo"><span>Combo</span><strong id="feedback"></strong></div>
      <button id="pause" aria-label="Pause flight"></button>
    </div>
    <div class="touch-lanes">
      ${lanes.map(l=>`<button data-lane="${l.id}" data-number="${l.number.slice(-1)}" aria-label="Lane ${l.letter} or ${l.number.slice(-1)}" style="--lane:${laneColors[l.id]}">${legend(l.letter,l.number.slice(-1))}</button>`).join('')}
    </div>`;
}

function actions(paused) {
  return `<div class="actions">
    <button class="primary" id="${paused?'resume':'retry'}">${paused?'Resume':'Fly again'}</button>
    <div>
      ${paused?'<button class="quiet" id="retry">Restart</button>':''}
      <button class="quiet" id="menu">Choose flight</button>
    </div>
  </div>`;
}

export function pauseView(track) {
  return `<div class="overlay" role="dialog" aria-modal="true" aria-labelledby="outcome">
    <div class="panel">
      <div class="destination">${title(track)}</div>
      <h2 id="outcome">Paused</h2>
      ${actions(true)}
    </div>
  </div>`;
}

export function resultView({track,failed,score,accuracy,bestCombo,records}) {
  return `<main class="overlay result ${failed?'failed':''}">
    <div class="panel">
      <div class="destination">${title(track)}</div>
      <h2 id="outcome">${failed?'Hull lost':'Flight clear'}</h2>
      <div class="result-score">${score.toLocaleString()}<small>Score</small></div>
      <div class="result-stats">
        <div>${accuracy}%<small>Hit rate</small></div>
        <div>×${bestCombo}<small>Best combo</small></div>
        ${records[track.id] > score ? `<div class="best-score">${records[track.id].toLocaleString()}<small>Best score</small></div>` : ''}
      </div>
      ${actions(false)}
    </div>
  </main>`;
}
