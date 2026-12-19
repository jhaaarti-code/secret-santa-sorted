import React, { useState } from 'react';
import {
  GiftIcon,
  ShieldIcon,
  SparklesIcon,
  ChatIcon,
  LockIcon,
  RefreshIcon,
  ArrowRightIcon,
  TrophyIcon,
} from '../components/Icons.jsx';

const SNOWFLAKES = Array.from({ length: 18 }, (_, i) => ({
  left: `${(i * 6.1 + 3) % 98}%`,
  size: `${3 + (i % 4)}px`,
  duration: `${8 + (i % 6) * 2}s`,
  delay: `-${(i * 1.4) % 10}s`,
  opacity: 0.35 + (i % 3) * 0.2,
}));

export default function HomePage({ activeEvent, navigate, onJoinByCode }) {
  const [code, setCode] = useState('');

  function handleJoinSubmit(e) {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return;
    onJoinByCode(cleaned);
  }

  return (
    <div className="stack-lg">
      {/* Hero */}
      <section className="hero">
        <div className="snow-layer" aria-hidden="true">
          {SNOWFLAKES.map((s, i) => (
            <span
              key={i}
              className="snowflake"
              style={{
                left: s.left,
                width: s.size,
                height: s.size,
                animationDuration: s.duration,
                animationDelay: s.delay,
                opacity: s.opacity,
              }}
            />
          ))}
        </div>

        <div className="grid grid-asym" style={{ alignItems: 'center', position: 'relative', zIndex: 2 }}>
          <div className="stack">
            <span className="hero-eyebrow">
              <SparklesIcon size={13} /> Winter Hackathon · Team Tangerine
            </span>
            <h1>Make gifting magical, without the awkward logistics.</h1>
            <p>
              Privacy-first Secret Santa with Blind Mode organizers, strict budget guards,
              zero-spoil dropout repair, anonymous Elf Relay chat, and an AI gift concierge
              locked under your budget.
            </p>

            <div className="row-wrap" style={{ marginTop: 6 }}>
              <button className="btn btn-brass btn-lg" onClick={() => navigate('/create')}>
                <GiftIcon size={18} /> Create Event
              </button>
              {activeEvent && (
                <button
                  className="btn btn-lg"
                  style={{
                    background: 'rgba(255,255,255,0.14)',
                    color: '#fff',
                    borderColor: 'rgba(255,255,255,0.28)',
                  }}
                  onClick={() => navigate(`/event/${activeEvent.id}/manage`)}
                >
                  Open Live Demo ({activeEvent.inviteCode}) <ArrowRightIcon size={16} />
                </button>
              )}
            </div>

            <form
              onSubmit={handleJoinSubmit}
              className="row"
              style={{ maxWidth: 380, marginTop: 8 }}
            >
              <input
                className="input mono"
                style={{
                  background: 'rgba(255,255,255,0.95)',
                  borderColor: 'transparent',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
                placeholder="Enter invite code (e.g. TANG-25)"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                aria-label="Event invite code"
              />
              <button type="submit" className="btn btn-cranberry" style={{ whiteSpace: 'nowrap' }}>
                Join
              </button>
            </form>
          </div>

          <div className="preview-card stack-sm">
            <div className="row-between">
              <span className="badge badge-pine">
                <ShieldIcon size={12} /> Organizer Blind Mode
              </span>
              <span className="mono text-xs subtle">
                {activeEvent?.inviteCode || 'TANG-25'}
              </span>
            </div>
            <h3 style={{ fontSize: '1.35rem' }}>
              {activeEvent?.name || 'Tangerine Secret Santa'}
            </h3>
            <p className="text-sm muted">
              Budget cap: <strong className="mono">₹{activeEvent?.budget || 500}</strong> (
              {activeEvent?.inclShipping ? 'incl. shipping' : 'excl. shipping'}) ·{' '}
              {activeEvent?.date || '2026-12-25'}
            </p>
            <div className="divider" />
            <div className="stack-sm">
              <div className="row-between text-sm">
                <span>Pre-draw solvability check</span>
                <span className="badge badge-pine">✓ Verified</span>
              </div>
              <div className="row-between text-sm">
                <span>₹800 wishlist item guard</span>
                <span className="badge badge-cranberry">⛔ Blocked</span>
              </div>
              <div className="row-between text-sm">
                <span>Zero-spoil dropout repair</span>
                <span className="badge badge-brass">N1 ⇢ N3</span>
              </div>
            </div>
            <button
              className="btn btn-primary btn-sm"
              style={{ marginTop: 6 }}
              onClick={() =>
                activeEvent
                  ? navigate(`/event/${activeEvent.id}/wishlist`)
                  : navigate('/create')
              }
            >
              Try the Interactive Walkthrough <ArrowRightIcon size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="stack">
        <div className="row-between">
          <div>
            <h2>Every awkward Secret Santa problem, solved.</h2>
            <p className="muted text-sm">
              Built for AWS (Amplify, Cognito, API Gateway, Lambda, DynamoDB, Bedrock & SNS).
            </p>
          </div>
        </div>

        <div className="grid grid-3">
          <div className="card stack-sm">
            <span className="badge badge-pine" style={{ width: 'fit-content' }}>
              <LockIcon size={12} /> Zero-Peek Privacy
            </span>
            <h4>Organizer Blind Mode</h4>
            <p className="text-sm muted">
              Assignments are scoped strictly to the logged-in user’s Cognito <code>sub</code>. Even the
              organizer sees only aggregate progress counts.
            </p>
          </div>

          <div className="card stack-sm">
            <span className="badge badge-cranberry" style={{ width: 'fit-content' }}>
              <RefreshIcon size={12} /> Graph Algorithm
            </span>
            <h4>Chain-Repair for Dropouts</h4>
            <p className="text-sm muted">
              If someone drops out late, <code>A → B → C</code> repairs locally to <code>A → C</code>{' '}
              while locking purchased gifts — shown on an anonymized dot graph.
            </p>
          </div>

          <div className="card stack-sm">
            <span className="badge badge-brass" style={{ width: 'fit-content' }}>
              <SparklesIcon size={12} /> AI Concierge
            </span>
            <h4>Budget-Locked Gift Ideas</h4>
            <p className="text-sm muted">
              Hard budget guard blocks pricey wishlist items, supports live URL previews, combo
              bundle meters, and AI ideas strictly under ₹500.
            </p>
          </div>

          <div className="card stack-sm">
            <span className="badge badge-pine" style={{ width: 'fit-content' }}>
              <ChatIcon size={12} /> Masked Threads
            </span>
            <h4>Elf Relay Anonymous Chat</h4>
            <p className="text-sm muted">
              Ask about shirt sizes or food allergies safely. Your recipient only ever sees a
              message from <em>“Your Secret Santa.”</em>
            </p>
          </div>

          <div className="card stack-sm">
            <span className="badge badge-brass" style={{ width: 'fit-content' }}>
              <GiftIcon size={12} /> Playful Reveal
            </span>
            <h4>Scratch-Card & Co-Santa</h4>
            <p className="text-sm muted">
              Peel back gold foil with teaser clues before seeing your recipient. Optional Co-Santa
              pooling splits bigger wishes between 2 givers.
            </p>
          </div>

          <div className="card stack-sm">
            <span className="badge badge-cranberry" style={{ width: 'fit-content' }}>
              <TrophyIcon size={12} /> Reveal Party
            </span>
            <h4>Guessing Game & Recap</h4>
            <p className="text-sm muted">
              On exchange day, cast your guess for who drew you and unlock a shareable summary card
              celebrating the group ring.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
