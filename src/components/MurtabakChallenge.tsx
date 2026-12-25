"use client";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { asset } from "@/lib/asset";
import { useStage } from "@/lib/hooks";
import { Sounds } from "@/lib/sound";
import { track } from "@/lib/track";
import type { GamePhase, GameStage, GameState } from "@/three/game";
import { WhatsAppCTA } from "./WhatsAppCTA";

const STEPS: { id: GamePhase; label: string; help: string; assist: string }[] = [
  { id: "stretch", label: "Stretch", help: "Drag the four corners outward until the dough reaches the dashed line.", assist: "Stretch a corner" },
  { id: "fill", label: "Fill", help: "Drag three scoops from the bowl to the ring in the middle.", assist: "Add a scoop" },
  { id: "fold", label: "Fold", help: "Drag each side to the middle: left, right, back, then front.", assist: "Fold the next side" },
  { id: "cook", label: "Cook", help: "Tap when the bar reaches the golden zone. Do it once for each side.", assist: "Flip it" },
];
const LEVELS = [
  { min: 92, name: "Master Chef", line: "You've mastered the art of making murtabak." },
  { min: 75, name: "Griddle Hand", line: "Good hands. A little more practice and the stall is yours." },
  { min: 50, name: "Dough Apprentice", line: "It holds together, and that is half the job." },
  { min: 0, name: "Hungry Beginner", line: "Every cook starts somewhere. Have another go." },
];
const SWEET = [0.72 / 1.35, 0.98 / 1.35];
const idle: GameState = { phase: "ready", score: 0, progress: 0, side: 1, heat: 0, folded: 0, message: "", tone: "info" };

function GameResults({ score, onReplay }: { score: number; onReplay: () => void }) {
  const level = LEVELS.find((l) => score >= l.min)!;
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => { ref.current?.focus({ preventScroll: true }); }, []);
  return (
    <div className="results">
      <p className="score"><b>{score}</b> out of 100</p>
      <h3 ref={ref} tabIndex={-1}>Congratulations, {level.name}!</h3>
      <p>{level.line}</p>
      <p className="taste">Now, taste the real thing.</p>
      <div className="actions">
        <a className="btn btn-gold" href="#menu">Explore our menu</a>
        <WhatsAppCTA place="game" className="btn btn-line">Order via WhatsApp</WhatsAppCTA>
        <button className="btn btn-line" onClick={onReplay}>Play again</button>
      </div>
    </div>
  );
}

export function MurtabakChallenge() {
  const host = useRef<HTMLDivElement>(null);
  const sounds = useRef<Sounds | null>(null);
  const holding = useRef(false);
  const [game, setGame] = useState<GameState>(idle);
  const [sound, setSound] = useState(false);

  const { stage, status } = useStage<GameStage>(host, async (el) => {
    const { GameStage } = await import("@/three/game");
    const s = new GameStage(el);
    s.onState = (n) => setGame(n);
    s.onSound = (n) => sounds.current?.play(n);
    s.reset();
    return s;
  }, { margin: 500 });

  useEffect(() => {
    sounds.current = new Sounds();
    const s = sounds.current;
    return () => s.dispose();
  }, []);
  useEffect(() => { if (game.phase === "done") track("game_complete", { score: game.score }); }, [game.phase, game.score]);

  const point = (e: PointerEvent): [number, number] => {
    const r = host.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)];
  };
  const step = STEPS.findIndex((s) => s.id === game.phase);
  const playing = step >= 0;
  const start = () => {
    stage.current?.start();
    host.current?.focus({ preventScroll: true });
    host.current?.parentElement?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  };

  return (
    <section id="challenge" className="challenge">
      <div className="flap" data-flap aria-hidden="true" />
      <div className="wrap challenge-head">
        <h2 className="display">Play before you eat</h2>
        <p>Make a murtabak in under a minute. Stretch it, fill it, fold it, then flip it at the right moment.</p>
      </div>
      <div className={`game ${playing ? "is-playing" : ""} phase-${game.phase}`}>
        <img className="game-still" src={asset("/assets/film/02-filling.webp")} alt="" width={1600} height={900} loading="lazy" />
        <div
          ref={host}
          className={`canvas-host game-canvas ${status === "ready" ? "is-on" : ""}`}
          tabIndex={playing ? 0 : -1}
          role="application"
          aria-label="Murtabak making game. Press Space or Enter for the next move."
          onPointerDown={(e) => {
            if (!playing || !stage.current) return;
            if (stage.current.down(...point(e))) {
              holding.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
            }
          }}
          onPointerMove={(e) => holding.current && stage.current?.move(...point(e))}
          onPointerUp={() => { holding.current = false; stage.current?.up(); }}
          onPointerCancel={() => { holding.current = false; stage.current?.up(); }}
          onKeyDown={(e) => {
            if (e.key !== " " && e.key !== "Enter") return;
            e.preventDefault();
            if (!e.repeat) stage.current?.assist();
          }}
        />
        <div className="game-top">
          <ol className="steps">
            {STEPS.map((s, i) => (
              <li key={s.id} className={i < step || game.phase === "done" ? "is-done" : i === step ? "is-now" : ""} aria-current={i === step ? "step" : undefined}>{s.label}</li>
            ))}
          </ol>
          <div className="game-tools">
            {(playing || game.phase === "done") && <span className="points" aria-label={`Score ${game.score}`}>{game.score}</span>}
            <button aria-pressed={sound} onClick={() => { sounds.current?.setEnabled(!sound); setSound(!sound); }}>{sound ? "Sound on" : "Sound off"}</button>
            {playing && <button onClick={start}>Restart</button>}
          </div>
        </div>

        {game.phase === "ready" && (
          <div className="game-card">
            {status === "off" ? (
              <>
                <h3>The game needs 3D graphics</h3>
                <p>This browser has them switched off. The menu is still right here.</p>
                <a className="btn btn-gold" href="#menu">Explore our menu</a>
              </>
            ) : (
              <>
                <h3>Murtabak Challenge</h3>
                <p>Four steps, about 40 seconds. Drag with a finger or mouse, or use the button under the table.</p>
                <button className="btn btn-gold" onClick={start} disabled={status !== "ready"}>{status === "ready" ? "Start cooking" : "Warming the griddle…"}</button>
              </>
            )}
          </div>
        )}

        {playing && (
          <div className="game-bottom">
            <p className={`say tone-${game.tone}`} role="status">{game.message || STEPS[step].help}</p>
            {game.phase === "cook" && (
              <div className="heat" style={{ "--heat": Math.min(1, game.heat / 1.35), "--a": SWEET[0], "--b": SWEET[1] } as CSSProperties} role="img" aria-label={`Side ${game.side} of 2`}>
                <span className="zone">Golden</span><span className="needle" />
              </div>
            )}
            <button className="btn btn-gold" onClick={() => stage.current?.assist()}>{STEPS[step].assist}</button>
          </div>
        )}
        {game.phase === "done" && <GameResults score={game.score} onReplay={start} />}
      </div>
    </section>
  );
}
