import React, { useEffect, useRef, useState } from "react";
import { Disc3, Play, Pause, SkipBack, SkipForward, Upload, ListMusic, Volume2 } from "lucide-react";
import "./style.css";

type Station = { name: string; url: string; logo: string; group: string };
const sample: Station[] = [
  { name: "Radio Paradise", url: "https://stream.radioparadise.com/aac-320", logo: "", group: "ECLECTIC · 320 KBPS" },
  { name: "SomaFM — Groove Salad", url: "https://ice2.somafm.com/groovesalad-256-mp3", logo: "", group: "CHILL · 256 KBPS" },
  { name: "FIP Jazz", url: "https://icecast.radiofrance.fr/fipjazz-hifi.aac", logo: "", group: "JAZZ · HI-FI" }
];
function parseM3U(text: string): Station[] {
  const result: Station[] = []; let name = "", logo = "", group = "";
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (line.startsWith("#EXTINF")) {
      name = line.match(/,(.*)$/)?.[1]?.trim() || "Без названия";
      logo = line.match(/(?:tvg-logo|logo)="([^"]+)"/i)?.[1] || "";
      group = line.match(/group-title="([^"]+)"/i)?.[1] || "";
    } else if (/^https?:\/\//i.test(line)) {
      result.push({ name: name || line, logo, group, url: line }); name = ""; logo = ""; group = "";
    }
  }
  return result;
}
export default function App() {
  const [stations, setStations] = useState<Station[]>(sample);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [volume, setVolume] = useState(72);
  const [status, setStatus] = useState("ГОТОВ К ВОСПРОИЗВЕДЕНИЮ");
  const audio = useRef<HTMLAudioElement | null>(null);
  const picker = useRef<HTMLInputElement | null>(null);
  const current = stations[index];

  useEffect(() => {
    try { const saved = localStorage.getItem("vinyl-radio-playlist"); if (saved) { const parsed = JSON.parse(saved) as Station[]; if (parsed.length) setStations(parsed); } } catch {}
    const player = new Audio(); player.preload = "none"; audio.current = player;
    player.addEventListener("playing", () => { setPlaying(true); setStatus("ЭФИР · ВОСПРОИЗВЕДЕНИЕ"); });
    player.addEventListener("pause", () => setPlaying(false));
    player.addEventListener("error", () => { setPlaying(false); setStatus("ПОТОК НЕДОСТУПЕН"); });
    return () => { player.pause(); audio.current = null; };
  }, []);
  useEffect(() => { if (audio.current) audio.current.volume = volume / 100; }, [volume]);
  const playStation = async (target: number) => {
    if (!stations.length) return;
    const next = (target + stations.length) % stations.length;
    setIndex(next); setStatus("ПОДКЛЮЧЕНИЕ К ПОТОКУ…");
    if (!audio.current) audio.current = new Audio();
    audio.current.pause(); audio.current.src = stations[next].url;
    try { await audio.current.play(); } catch { setPlaying(false); setStatus("НЕ УДАЛОСЬ ЗАПУСТИТЬ ПОТОК"); }
  };
  const toggle = async () => {
    if (!audio.current) audio.current = new Audio();
    if (playing) { audio.current.pause(); setStatus("ПАУЗА"); }
    else if (audio.current.src) { try { await audio.current.play(); } catch { setStatus("ОШИБКА ПОТОКА"); } }
    else await playStation(index);
  };
  const importFile = async (file?: File) => {
    if (!file) return;
    const parsed = parseM3U(await file.text());
    if (!parsed.length) { setStatus("В M3U НЕ НАЙДЕНЫ HTTP/HTTPS СТАНЦИИ"); return; }
    audio.current?.pause(); setStations(parsed); setIndex(0);
    localStorage.setItem("vinyl-radio-playlist", JSON.stringify(parsed));
    setListOpen(false); setStatus("ЗАГРУЖЕНО СТАНЦИЙ: " + parsed.length);
  };
  return <main className="app">
    <header className="header"><div className="brand"><Disc3 size={24}/><div><b>VINYL RADIO</b><small>ANALOG SOUL · DIGITAL SOUND</small></div></div><span className="live"><i/> {playing ? "В ЭФИРЕ" : "ОЖИДАНИЕ"}</span></header>
    <section className="deck"><div className="deckMeta"><span>ПРЯМОЙ ПРИВОД · СТАБИЛИЗАЦИЯ</span><span>33⅓ ОБ/МИН</span></div>
      <div className="surface"><span className="engrave">V I N Y L</span>
        <div className="recordArea"><div className={playing ? "record spin" : "record"}><div className="label"><small>VINYL RADIO</small><strong>{current?.name?.slice(0,1).toUpperCase() || "V"}</strong><small>STEREO · HI-FI</small></div></div><i className="spindle"/></div>
        <div className="arm"><i/><b/></div><div className="display"><small>СЕЙЧАС В ЭФИРЕ</small><strong>{current?.name || "Выберите станцию"}</strong><span>{current?.group || "ИМПОРТИРУЙТЕ M3U"}</span><em>{status}</em></div><div className="speed">33<small>ОБ/МИН</small></div>
      </div><div className="deckMeta"><span>АЛЮМИНИЕВОЕ ОСНОВАНИЕ</span><span>HI-FI · STEREO</span></div>
    </section>
    <section className="now"><div className="art">{current?.logo ? <img src={current.logo} alt="Обложка"/> : <Disc3 size={28}/>}</div><div className="station"><small>ТЕКУЩАЯ СТАНЦИЯ</small><h1>{current?.name || "Нет станции"}</h1><p>{current?.group || "Интернет-радио"}</p></div><span className="counter">{String(index+1).padStart(2,"0")} / {String(stations.length).padStart(2,"0")}</span></section>
    <section className="controls"><button onClick={() => playStation(index-1)} aria-label="Предыдущая"><SkipBack/></button><button className="play" onClick={toggle} aria-label="Воспроизвести или пауза">{playing ? <Pause fill="currentColor"/> : <Play fill="currentColor"/>}</button><button onClick={() => playStation(index+1)} aria-label="Следующая"><SkipForward/></button></section>
    <section className="tools"><div className="volume"><Volume2 size={17}/><input aria-label="Громкость" type="range" min="0" max="100" value={volume} onChange={e => setVolume(Number(e.target.value))}/><span>{volume}%</span></div><div className="actions"><button onClick={() => setListOpen(v => !v)}><ListMusic size={16}/> СТАНЦИИ</button><button onClick={() => picker.current?.click()}><Upload size={16}/> ИМПОРТ M3U</button><input ref={picker} type="file" accept=".m3u,.m3u8" hidden onChange={e => importFile(e.target.files?.[0])}/></div></section>
    {listOpen && <section className="list"><header>ПЛЕЙЛИСТ <span>{stations.length} СТАНЦИЙ</span></header>{stations.map((s,i) => <button key={s.url+i} onClick={() => playStation(i)}><small>{String(i+1).padStart(2,"0")}</small><span><b>{s.name}</b><em>{s.group || s.url}</em></span>{i===index && playing ? "●" : <Play size={14}/>}</button>)}</section>}
    <footer className="footer">VINYL RADIO · 1.0 <span>СОХРАНЯЙТЕ ЛЮБИМЫЕ ВОЛНЫ</span></footer>
  </main>;
}
