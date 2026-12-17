"use client";

import { useEffect, useRef } from "react";

// Farben passend zur Seite: Akzent-Rot, Koralle, Dunkelblau, Grau plus zwei Festfarben
const FARBEN = ["#E8503E", "#F97066", "#1A1A2E", "#6B7280", "#FFC53D", "#4F7DF3"];

type Teilchen = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  winkel: number;
  drehung: number;
  breite: number;
  hoehe: number;
  farbe: string;
  form: "streifen" | "punkt";
  flattern: number;
  leben: number;
  lebensdauer: number;
};

function erzeuge(x: number, y: number, anzahl: number, richtung: number, streuung: number, kraft: number): Teilchen[] {
  return Array.from({ length: anzahl }, () => {
    const w = richtung + (Math.random() - 0.5) * streuung;
    const v = kraft * (0.55 + Math.random() * 0.6);
    return {
      x,
      y,
      vx: Math.cos(w) * v,
      vy: Math.sin(w) * v,
      winkel: Math.random() * Math.PI * 2,
      drehung: (Math.random() - 0.5) * 0.35,
      breite: 6 + Math.random() * 6,
      hoehe: 10 + Math.random() * 8,
      farbe: FARBEN[Math.floor(Math.random() * FARBEN.length)],
      form: Math.random() < 0.8 ? "streifen" : "punkt",
      flattern: Math.random() * Math.PI * 2,
      leben: 0,
      lebensdauer: 160 + Math.random() * 90,
    };
  });
}

export default function Konfetti() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    // Wer weniger Bewegung eingestellt hat, bekommt kein Konfetti
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let teilchen: Teilchen[] = [];
    let frame = 0;

    const groesse = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const schritt = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      teilchen = teilchen.filter((t) => t.leben < t.lebensdauer && t.y < window.innerHeight + 40);

      for (const t of teilchen) {
        t.leben += 1;
        t.vx *= 0.985;
        t.vy = t.vy * 0.985 + 0.22; // Luftwiderstand und Schwerkraft
        t.flattern += 0.12;
        t.x += t.vx + Math.sin(t.flattern) * 0.6;
        t.y += t.vy;
        t.winkel += t.drehung;

        const rest = 1 - t.leben / t.lebensdauer;
        ctx.globalAlpha = Math.min(1, rest * 3);
        ctx.fillStyle = t.farbe;
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.rotate(t.winkel);
        if (t.form === "streifen") {
          // Kippen um die eigene Achse: die Höhe pendelt, das wirkt wie flatterndes Papier
          ctx.fillRect(-t.breite / 2, -t.hoehe / 2, t.breite, t.hoehe * Math.cos(t.flattern));
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, t.breite / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      frame = teilchen.length > 0 ? requestAnimationFrame(schritt) : 0;
    };

    const zuenden = (neu: Teilchen[]) => {
      teilchen.push(...neu);
      if (!frame) frame = requestAnimationFrame(schritt);
    };

    // Beim Laden: zwei Kanonen links und rechts unten, schräg nach innen oben
    const startSalve = () => {
      const b = window.innerWidth;
      const h = window.innerHeight;
      const kraft = Math.max(14, Math.min(22, h / 38));
      zuenden([
        ...erzeuge(0, h, 90, -Math.PI / 3, 0.7, kraft),
        ...erzeuge(b, h, 90, (-2 * Math.PI) / 3, 0.7, kraft),
      ]);
    };

    // Bei jedem Klick: kleiner Ausbruch genau an der Klickstelle
    const beiKlick = (e: PointerEvent) => {
      zuenden(erzeuge(e.clientX, e.clientY, 45, -Math.PI / 2, Math.PI * 1.6, 11));
    };

    groesse();
    window.addEventListener("resize", groesse);
    window.addEventListener("pointerdown", beiKlick);
    const verzoegerung = window.setTimeout(startSalve, 250);

    return () => {
      window.clearTimeout(verzoegerung);
      window.removeEventListener("resize", groesse);
      window.removeEventListener("pointerdown", beiKlick);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 h-full w-full"
    />
  );
}
