import React, { useEffect, useRef, useState } from 'react';
import { GiftIcon, SparklesIcon } from './Icons.jsx';

/**
 * Interactive Scratch-to-Reveal gold-foil canvas card
 * with teaser clues underneath and an accessible instant-unwrap button.
 */
export default function ScratchCard({ recipientName, clues, budget, inclShipping, revealed, onReveal }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    if (revealed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(300, rect.width * dpr);
    canvas.height = Math.max(240, rect.height * dpr);
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);

    const w = rect.width || 480;
    const h = rect.height || 260;

    // Warm metallic brass-to-pine festive foil
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#c8923a');
    grad.addColorStop(0.5, '#dfb363');
    grad.addColorStop(1, '#b57f2a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle sparkle dots
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    for (let i = 0; i < 45; i++) {
      ctx.beginPath();
      ctx.arc((i * 73) % w, (i * 41) % h, (i % 3) + 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center prompt
    ctx.fillStyle = '#143b32';
    ctx.font = '700 22px Fraunces, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('Scratch to unwrap your match', w / 2, h / 2 - 12);
    ctx.font = '600 13px Plus Jakarta Sans, sans-serif';
    ctx.fillStyle = 'rgba(20, 59, 50, 0.8)';
    ctx.fillText(clues[0] ? `Clue: ${clues[0]}` : 'Drag cursor or finger across the foil', w / 2, h / 2 + 18);
  }, [revealed, clues]);

  function scratchAt(clientX, clientY) {
    if (revealed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const ctx = canvas.getContext('2d');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fill();

    // Estimate cleared percentage cheaply every stroke
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const step = 64;
    let total = 0;
    for (let i = 3; i < pixels.length; i += 4 * step) {
      total++;
      if (pixels[i] === 0) cleared++;
    }
    const pct = total ? Math.round((cleared / total) * 100) : 0;
    setPercent(pct);
    if (pct >= 38) {
      onReveal();
    }
  }

  return (
    <div className="stack-sm">
      <div className="scratch-shell">
        <div className="stack" style={{ alignItems: 'center', zIndex: 1 }}>
          <span className="badge badge-pine">
            <GiftIcon size={13} /> Private Assignment
          </span>
          <div className="muted text-sm">Your surprise recipient is…</div>
          <h2 style={{ fontSize: '2.6rem', color: 'var(--pine)' }}>{recipientName}!</h2>
          <div className="row-wrap" style={{ justifyContent: 'center' }}>
            {clues.map((c, idx) => (
              <span key={idx} className="badge badge-brass">
                <SparklesIcon size={12} /> {c}
              </span>
            ))}
          </div>
          <div className="text-xs subtle">
            Budget cap: <strong className="mono">₹{budget}</strong> ({inclShipping ? 'incl. shipping' : 'excl. shipping'})
          </div>
        </div>

        {!revealed && (
          <canvas
            ref={canvasRef}
            className="scratch-canvas"
            onPointerDown={(e) => {
              drawingRef.current = true;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!drawingRef.current) return;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => { drawingRef.current = false; }}
            onPointerLeave={() => { drawingRef.current = false; }}
          />
        )}
      </div>

      {!revealed && (
        <div className="row-between">
          <span className="text-xs subtle">
            {percent > 0 ? `Scratched ${percent}% — keep going!` : 'Tip: drag across the gold card, or unwrap instantly →'}
          </span>
          <button className="btn btn-brass btn-sm" onClick={onReveal}>
            <SparklesIcon size={14} /> Tap to Unwrap
          </button>
        </div>
      )}
    </div>
  );
}
