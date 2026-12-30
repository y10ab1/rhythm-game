// Build songs/manifest.json: analyses every built-in song with the same
// analyzer + chart generator the game uses, and stores display metadata
// (BPM, length, note counts, level per difficulty).
//   node tools/build_manifest.mjs
import { analyzeAudio, ANALYSIS_SR, previewStart } from '../js/analyzer.js';
import { generateChart, DIFFICULTIES } from '../js/chart.js';
import { parseMidi, midiToSong } from '../js/midi.js';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const songsDir = path.join(root, 'songs');

const SONGS = [
  { id: 'xingkong-de-guitu', title: '星空的歸途', artist: '孤夜 Gouya', genre: 'Original · Luci', file: 'xingkong-de-guitu.mp3', color: '#8fa8ff' },
  { id: 'skyline-run', title: 'Skyline Run', artist: 'Lyria 3.5', genre: 'Nu-Disco', file: 'skyline-run.mp3', color: '#50ff78' },
  { id: 'starlight-stage', title: 'Starlight Stage', artist: 'Lyria 3.5', genre: 'K-Pop Dance', file: 'starlight-stage.mp3', color: '#ffd6f0' },
  { id: 'rainy-window', title: 'Rainy Window', artist: 'Lyria 3.5', genre: 'Lo-fi Hip Hop', file: 'rainy-window.mp3', color: '#9fb7c9' },
  { id: 'neon-drift', title: 'Neon Drift', artist: 'Lyria 3.5', genre: 'Synthwave', file: 'neon-drift.mp3', color: '#50b4ff' },
  { id: 'fiesta-caliente', title: 'Fiesta Caliente', artist: 'Lyria 3.5', genre: 'Reggaeton', file: 'fiesta-caliente.mp3', color: '#ff8a3d' },
  { id: 'sunset-boulevard', title: 'Sunset Boulevard', artist: 'Lyria 3.5', genre: 'City Pop', file: 'sunset-boulevard.mp3', color: '#ff7eb6' },
  { id: 'groove-machine', title: 'Groove Machine', artist: 'Lyria 3.5', genre: 'Funk / Disco', file: 'groove-machine.mp3', color: '#c38bff' },
  { id: 'velvet-swing', title: 'Velvet Swing', artist: 'Lyria 3.5', genre: 'Electro Swing', file: 'velvet-swing.mp3', color: '#d4a85a' },
  { id: 'crimson-horizon', title: 'Crimson Horizon', artist: 'Lyria 3.5', genre: 'Symphonic Rock', file: 'crimson-horizon.mp3', color: '#e0364f' },
  { id: 'sakura-shrine', title: 'Sakura Shrine', artist: 'Lyria 3.5', genre: 'Wa-Fusion EDM', file: 'sakura-shrine.mp3', color: '#ffa8c8' },
  { id: 'aurora-gate', title: 'Aurora Gate', artist: 'Lyria 3.5', genre: 'Trance', file: 'aurora-gate.mp3', color: '#6effb4' },
  { id: 'voltage-rush', title: 'Voltage Rush', artist: 'Lyria 3.5', genre: 'Electro House', file: 'voltage-rush.mp3', color: '#ffc832' },
  { id: 'pixel-quest', title: 'Pixel Quest', artist: 'Lyria 3.5', genre: 'Chiptune', file: 'pixel-quest.mp3', color: '#3dffe0' },
  { id: 'turbo-heart', title: 'Turbo Heart', artist: 'Lyria 3.5', genre: 'Eurobeat', file: 'turbo-heart.mp3', color: '#4d7cff' },
  { id: 'neon-riot', title: 'Neon Riot', artist: 'Lyria 3.5', genre: 'Pop-Punk / J-Rock', file: 'neon-riot.mp3', color: '#ff3d8a' },
  { id: 'hyper-circuit', title: 'Hyper Circuit', artist: 'Lyria 3.5', genre: 'Drum & Bass', file: 'hyper-circuit.mp3', color: '#ff5050' },
];

const out = [];
for (const s of SONGS) {
  const file = path.join(songsDir, s.file);
  let an;
  if (s.file.endsWith('.mid')) {
    const buf = fs.readFileSync(file);
    an = midiToSong(parseMidi(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))).analysis;
  } else {
    const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', String(ANALYSIS_SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 });
    an = await analyzeAudio(new Float32Array(pcm.buffer, pcm.byteOffset, pcm.byteLength / 4), ANALYSIS_SR);
  }
  // lead melody from tools/lead/extract_lead.py, when it has been run for this song
  const leadFile = `${s.id}.lead.json`;
  const hasLead = fs.existsSync(path.join(songsDir, leadFile));
  if (hasLead) an.lead = JSON.parse(fs.readFileSync(path.join(songsDir, leadFile), 'utf8'));
  const levels = {};
  for (const d of DIFFICULTIES) {
    const { stats } = generateChart(an, d);
    levels[d] = { level: stats.level, notes: stats.count };
  }
  const entry = { ...s, kind: s.file.endsWith('.mid') ? 'midi' : 'audio', ...(hasLead ? { lead: leadFile } : {}), bpm: Math.round(an.bpm), duration: Math.round(an.duration), preview: previewStart(an), levels };
  console.log(entry.title, entry.bpm, entry.duration, JSON.stringify(levels));
  out.push(entry);
}
fs.writeFileSync(path.join(songsDir, 'manifest.json'), JSON.stringify(out, null, 2) + '\n');
