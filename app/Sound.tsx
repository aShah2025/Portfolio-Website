"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { pianoPlayer, PIECES } from "./pianoPlayer";

const subscribe = (update: () => void) => pianoPlayer.subscribe(update);
const playing = () => pianoPlayer.playing;
const silent = () => false;

export function Sound({ compact = false }: { compact?: boolean }) {
  const on = useSyncExternalStore(subscribe, playing, silent);
  const [failed, setFailed] = useState(false);
  const piece = PIECES[0];
  const label = on ? "Pause Chopin" : "Play Chopin";
  const toggle = async () => {
    setFailed(false);
    if (on) { pianoPlayer.stop(); return; }
    try {
      await pianoPlayer.play(piece.id, pianoPlayer.offset);
    } catch {
      pianoPlayer.stop();
      setFailed(true);
    }
  };
  useEffect(() => () => { if (compact) pianoPlayer.stop(); }, [compact]);
  return (
    <div className={compact ? "sound" : "piano-ctl"}>
      <button type="button" aria-pressed={on} onClick={toggle}
        aria-label={compact ? label : `${label}, ${piece.title}`} title={`${label} · ${piece.title}`}>
        <span className="equalizer" aria-hidden="true"><i/><i/><i/><i/><i/></span>
        {compact ? <span className="sound-label">{on ? "Sound on" : "Sound off"}</span> : <span>{piece.composer}, {piece.title}</span>}
      </button>
      {failed && <small role="status">Audio unavailable. Try again.</small>}
      {!compact && <small>{piece.credit}. Salamander Grand Piano samples, CC BY 3.0.</small>}
    </div>
  );
}
