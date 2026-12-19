import React, { useState } from 'react';
import { TrophyIcon, SparklesIcon, GiftIcon, CheckIcon } from '../components/Icons.jsx';

export default function RecapPage({
  event,
  participants,
  assignments,
  currentUser,
  participant,
  onSaveGuess,
  onOpenRevealParty,
  navigate,
}) {
  const [choice, setChoice] = useState(participant?.santaGuess || '');

  if (!event || !participant) {
    return (
      <div className="card card-lg stack" style={{ maxWidth: 520, margin: '0 auto' }}>
        <h2>No active event</h2>
        <button className="btn btn-primary" onClick={() => navigate('/')}>Go Home</button>
      </div>
    );
  }

  const active = participants.filter((p) => !p.dropped);
  const nameById = Object.fromEntries(participants.map((p) => [p.userId, p.name]));
  const isRevealed = event.status === 'REVEALED' || event.status === 'CLOSED';
  const myTrueSanta = assignments.find((a) => a.recipientId === currentUser.id)?.giverId || null;

  const correctCount = active.filter((p) => {
    const santa = assignments.find((a) => a.recipientId === p.userId)?.giverId;
    return p.santaGuess && santa && p.santaGuess === santa;
  }).length;

  const purchasedPct = active.length
    ? Math.round(
        (active.filter((p) => p.giftStatus === 'purchased' || p.giftStatus === 'wrapped').length /
          active.length) *
          100
      )
    : 0;

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-sm">
          <span className="badge badge-brass" style={{ width: 'fit-content' }}>
            <TrophyIcon size={13} /> Exchange Day · Reveal Party
          </span>
          <h1 style={{ fontSize: '2.1rem' }}>{event.name} — Recap</h1>
        </div>
        {event.status === 'DRAWN' && event.organizerId === currentUser.id && (
          <button className="btn btn-cranberry" onClick={onOpenRevealParty}>
            Unlock Full Reveal Now
          </button>
        )}
      </div>

      {/* Shareable Summary Card */}
      <div className="hero" style={{ padding: '34px 32px' }}>
        <div className="grid grid-3" style={{ textAlign: 'center', position: 'relative', zIndex: 2 }}>
          <div className="stack-sm">
            <span className="hero-eyebrow" style={{ alignSelf: 'center' }}>Gifts Exchanged</span>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.7rem', fontWeight: 700 }}>
              {active.length}
            </div>
            <span className="text-sm" style={{ color: 'rgba(255,255,255,0.78)' }}>
              Active participants
            </span>
          </div>
          <div className="stack-sm">
            <span className="hero-eyebrow" style={{ alignSelf: 'center' }}>Budget Discipline</span>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.7rem', fontWeight: 700 }}>
              100%
            </div>
            <span className="text-sm" style={{ color: 'rgba(255,255,255,0.78)' }}>
              Guarded under ₹{event.budget}
            </span>
          </div>
          <div className="stack-sm">
            <span className="hero-eyebrow" style={{ alignSelf: 'center' }}>
              {isRevealed ? 'Correct Guesses' : 'Gifts Ready'}
            </span>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.7rem', fontWeight: 700 }}>
              {isRevealed ? `${correctCount}/${active.length}` : `${purchasedPct}%`}
            </div>
            <span className="text-sm" style={{ color: 'rgba(255,255,255,0.78)' }}>
              {isRevealed ? 'Super sleuths!' : 'Purchased or wrapped'}
            </span>
          </div>
        </div>
      </div>

      {/* Guess Your Santa */}
      <div className="grid grid-2">
        <div className="card stack">
          <div className="row-between">
            <h3>Guess Your Secret Santa!</h3>
            <SparklesIcon size={18} />
          </div>
          <p className="text-sm muted">
            Who do you think chose your gift? Lock in your guess before checking the final ring.
          </p>

          <div className="row-wrap">
            {active
              .filter((p) => p.userId !== currentUser.id)
              .map((p) => (
                <button
                  key={p.userId}
                  type="button"
                  className={`chip ${choice === p.userId ? 'selected' : ''}`}
                  onClick={() => setChoice(p.userId)}
                >
                  {p.name}
                </button>
              ))}
          </div>

          <button
            className="btn btn-primary"
            disabled={!choice}
            onClick={() => onSaveGuess(choice)}
          >
            <CheckIcon size={15} /> Lock In My Guess
          </button>

          {isRevealed && myTrueSanta && (
            <div
              className={`alert ${
                participant.santaGuess === myTrueSanta ? 'alert-pine' : 'alert-brass'
              }`}
            >
              <GiftIcon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Your Secret Santa was <strong>{nameById[myTrueSanta]}</strong>!{' '}
                {participant.santaGuess === myTrueSanta
                  ? 'Nailed it — great detective work!'
                  : participant.santaGuess
                    ? `You guessed ${nameById[participant.santaGuess]} — sneaky elves!`
                    : 'Next time lock in a guess!'}
              </span>
            </div>
          )}
        </div>

        <div className="card stack">
          <h3>Final Secret Santa Ring</h3>
          {!isRevealed ? (
            <div className="alert alert-brass">
              <span>
                The full ring stays <strong>100% locked</strong> until the organizer opens the
                Reveal Party on exchange day ({event.date}).
              </span>
            </div>
          ) : assignments.length === 0 ? (
            <p className="text-sm muted">Run the Secret Draw first to generate a ring.</p>
          ) : (
            <div className="stack-sm">
              {assignments.map((a) => (
                <div
                  key={`${a.giverId}-${a.recipientId}`}
                  className="row-between"
                  style={{
                    padding: '10px 13px',
                    borderRadius: 12,
                    background: 'var(--surface-warm)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <span style={{ fontWeight: 700 }}>{nameById[a.giverId] || a.giverId}</span>
                  <span className="muted">── gifted ──▶</span>
                  <span style={{ fontWeight: 700, color: 'var(--pine)' }}>
                    {nameById[a.recipientId] || a.recipientId}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
