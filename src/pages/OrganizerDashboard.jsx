import React, { useState } from 'react';
import ChainRepairGraph from '../components/ChainRepairGraph.jsx';
import {
  ShieldIcon,
  LockIcon,
  CopyIcon,
  CheckIcon,
  AlertIcon,
  BellIcon,
  RefreshIcon,
  GiftIcon,
  TrophyIcon,
  TrashIcon,
} from '../components/Icons.jsx';

export default function OrganizerDashboard({
  event,
  participants,
  solvability,
  stats,
  auditLog,
  isOrganizer,
  onAddExclusion,
  onRemoveExclusion,
  onRunDraw,
  onSimulateDropout,
  onSendNudge,
  onOpenRevealParty,
  onResetDemo,
  navigate,
  toast,
}) {
  const [exFrom, setExFrom] = useState('');
  const [exTo, setExTo] = useState('');

  if (!event) {
    return (
      <div className="card card-lg stack" style={{ maxWidth: 520, margin: '0 auto' }}>
        <h2>No active event</h2>
        <button className="btn btn-primary" onClick={() => navigate('/create')}>
          Create Event
        </button>
      </div>
    );
  }

  const active = participants.filter((p) => !p.dropped);
  const nameById = Object.fromEntries(participants.map((p) => [p.userId, p.name]));
  const latestGraph = auditLog.find((a) => a.graph)?.graph || null;
  const latestRepair = auditLog.find((a) => a.action === 'REPAIR') || null;
  const isDrawn = event.status !== 'OPEN';

  const inviteUrl = `${window.location.origin}${window.location.pathname}#/join/${event.inviteCode}`;

  function handleCopyInvite() {
    navigator.clipboard?.writeText(inviteUrl).catch(() => {});
    toast(`Invite link copied (${event.inviteCode})!`);
  }

  function handleAddRule(e) {
    e.preventDefault();
    if (!exFrom || !exTo || exFrom === exTo) {
      toast('Select two different participants for a restriction rule.', 'brass');
      return;
    }
    onAddExclusion(exFrom, exTo);
    setExFrom('');
    setExTo('');
  }

  const progressRows = [
    { label: 'Wishlists Ready', val: stats.wishReady, total: stats.total },
    { label: 'Matches Revealed', val: stats.revealed, total: stats.total },
    { label: 'Gifts Purchased', val: stats.purchased, total: stats.total },
    { label: 'Wrapped / Shipped', val: stats.wrapped, total: stats.total },
  ];

  return (
    <div className="stack-lg">
      {/* Header */}
      <div className="row-between">
        <div className="stack-sm">
          <div className="row-wrap">
            <span className="badge badge-pine">
              <ShieldIcon size={12} /> Blind Mode Enforced
            </span>
            <span className={`badge ${isDrawn ? 'badge-brass' : 'badge-neutral'}`}>
              Status: {event.status}
            </span>
          </div>
          <h1 style={{ fontSize: '2rem' }}>{event.name}</h1>
          <p className="muted text-sm">
            Invite code: <strong className="mono">{event.inviteCode}</strong> · Budget:{' '}
            <strong className="mono">₹{event.budget}</strong> · Exchange: {event.date}
          </p>
        </div>

        <div className="row-wrap">
          <button className="btn btn-outline btn-sm" onClick={handleCopyInvite}>
            <CopyIcon size={14} /> Copy Invite Link
          </button>
          <button className="btn btn-ghost btn-sm" onClick={onResetDemo}>
            <RefreshIcon size={14} /> Reset Demo
          </button>
        </div>
      </div>

      {/* Blind-Mode Guarantee Banner */}
      <div className="alert alert-pine">
        <LockIcon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Server-side Blind Mode:</strong> Even as the organizer, you{' '}
          <strong>cannot inspect anyone’s pairing</strong>. This dashboard reads only aggregate
          counts and opaque node IDs (<code>N1, N2…</code>). Switch the <em>“Demo as”</em> user in
          the top bar to inspect each participant’s own private match.
        </div>
      </div>

      {/* Top Row: Rules & Solvability OR Progress Board */}
      <div className="grid grid-asym">
        <div className="stack">
          {/* Solvability + Draw Controls */}
          <div className="card stack">
            <div className="row-between">
              <h3>{isDrawn ? 'Draw Controls & Reveal Party' : 'Pre-Draw Solvability Check'}</h3>
              <span className="badge badge-neutral">{active.length} active</span>
            </div>

            {!isDrawn ? (
              <>
                <div className={`alert ${solvability.ok ? 'alert-pine' : 'alert-cranberry'}`}>
                  {solvability.ok ? (
                    <CheckIcon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                  ) : (
                    <AlertIcon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                  )}
                  <div>
                    <strong>{solvability.message}</strong>
                    {solvability.reasons.length > 0 && (
                      <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                        {solvability.reasons.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <button
                  className="btn btn-cranberry btn-lg"
                  disabled={!solvability.ok}
                  onClick={onRunDraw}
                >
                  <GiftIcon size={18} /> Run Secret Draw (Lock Assignments)
                </button>
              </>
            ) : (
              <div className="stack-sm">
                <div className="alert alert-brass">
                  <GiftIcon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>
                    Pairings are locked and scoped privately to each user. Use{' '}
                    <strong>“My Match”</strong> to scratch-reveal your own assignment.
                  </span>
                </div>
                <div className="row-wrap">
                  <button
                    className="btn btn-primary"
                    onClick={() => navigate(`/event/${event.id}/my-match`)}
                  >
                    Open My Private Match
                  </button>
                  {event.status === 'DRAWN' && (
                    <button className="btn btn-brass" onClick={onOpenRevealParty}>
                      <TrophyIcon size={15} /> Open Reveal Party & Guessing
                    </button>
                  )}
                  {event.status === 'REVEALED' && (
                    <button
                      className="btn btn-brass"
                      onClick={() => navigate(`/event/${event.id}/recap`)}
                    >
                      <TrophyIcon size={15} /> View Recap & Guessing
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Anonymous Progress Board */}
          <div className="card stack">
            <div className="row-between">
              <h3>Anonymous Status Board</h3>
              <button className="btn btn-outline btn-sm" onClick={onSendNudge}>
                <BellIcon size={14} /> Nudge Pending (SNS)
              </button>
            </div>
            <div className="stack-sm">
              {progressRows.map((row) => {
                const pct = row.total ? Math.round((row.val / row.total) * 100) : 0;
                return (
                  <div key={row.label} className="stack-sm" style={{ gap: 5 }}>
                    <div className="row-between text-sm">
                      <span style={{ fontWeight: 600 }}>{row.label}</span>
                      <span className="mono muted">
                        {row.val} / {row.total} ({pct}%)
                      </span>
                    </div>
                    <div className="meter-track">
                      <div className="meter-fill meter-safe" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Exclusion Rules */}
          <div className="card stack">
            <h4>Exclusion Rules (Do-Not-Pair)</h4>
            {event.exclusions.length === 0 ? (
              <p className="text-sm muted">No custom exclusions yet — self-matching is always blocked.</p>
            ) : (
              <div className="row-wrap">
                {event.exclusions.map((ex, idx) => (
                  <span key={idx} className="badge badge-cranberry" style={{ gap: 7, padding: '6px 11px' }}>
                    {nameById[ex.fromId] || ex.fromId} ✕ {nameById[ex.toId] || ex.toId}
                    {!isDrawn && (
                      <button
                        type="button"
                        onClick={() => onRemoveExclusion(idx)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'inherit',
                          cursor: 'pointer',
                          padding: 0,
                          display: 'grid',
                        }}
                        aria-label="Remove restriction"
                      >
                        <TrashIcon size={12} />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            )}

            {event.lastYearPairs?.length > 0 && event.avoidLastYear && (
              <div className="text-xs subtle">
                Also avoiding last year’s pair(s):{' '}
                {event.lastYearPairs
                  .map((p) => `${nameById[p.fromId]} → ${nameById[p.toId]}`)
                  .join(', ')}
              </div>
            )}

            {!isDrawn && (
              <form className="row-wrap" onSubmit={handleAddRule}>
                <select
                  className="select"
                  style={{ width: 'auto', minWidth: 130 }}
                  value={exFrom}
                  onChange={(e) => setExFrom(e.target.value)}
                >
                  <option value="">Person A…</option>
                  {active.map((p) => (
                    <option key={p.userId} value={p.userId}>{p.name}</option>
                  ))}
                </select>
                <span className="muted" style={{ fontWeight: 700 }}>✕</span>
                <select
                  className="select"
                  style={{ width: 'auto', minWidth: 130 }}
                  value={exTo}
                  onChange={(e) => setExTo(e.target.value)}
                >
                  <option value="">Person B…</option>
                  {active.map((p) => (
                    <option key={p.userId} value={p.userId}>{p.name}</option>
                  ))}
                </select>
                <button type="submit" className="btn btn-outline btn-sm">+ Add Rule</button>
              </form>
            )}
          </div>
        </div>

        {/* Right Column: Anonymized Chain-Repair Graph & Dropout Simulator */}
        <div className="stack">
          <div className="card stack">
            <div className="row-between">
              <h3>Chain-Repair Live Graph</h3>
              <span className="badge badge-pine">Opaque IDs only</span>
            </div>

            <ChainRepairGraph
              graph={latestGraph}
              title={
                latestRepair
                  ? `After Repair (${latestRepair.strategy})`
                  : 'Anonymized Ring (Zero Names)'
              }
            />

            {latestRepair && (
              <div className="alert alert-brass">
                <RefreshIcon size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Latest repair:</strong> {latestRepair.summary}
                </div>
              </div>
            )}

            <div className="divider" />
            <div className="stack-sm">
              <h4>Participants ({active.length} active)</h4>
              {participants.map((p) => (
                <div
                  key={p.userId}
                  className="row-between"
                  style={{
                    padding: '9px 12px',
                    borderRadius: 11,
                    background: p.dropped ? 'var(--cranberry-soft)' : 'var(--surface-warm)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div className="row" style={{ gap: 8 }}>
                    <strong style={{ textDecoration: p.dropped ? 'line-through' : 'none' }}>
                      {p.name}
                    </strong>
                    {p.userId === event.organizerId && (
                      <span className="badge badge-neutral">Organizer</span>
                    )}
                    {p.dropped && <span className="badge badge-cranberry">Dropped</span>}
                  </div>
                  {isDrawn && !p.dropped && active.length > 3 && (
                    <button
                      className="btn btn-outline btn-sm"
                      style={{ color: 'var(--cranberry-text)' }}
                      onClick={() => onSimulateDropout(p.userId, p.name)}
                    >
                      Simulate Dropout
                    </button>
                  )}
                </div>
              ))}
              {isDrawn && (
                <p className="text-xs subtle">
                  Demo tip: mark someone <em>“Purchased”</em> on their My Match tab, then drop their
                  recipient here to verify locked edges are protected!
                </p>
              )}
            </div>
          </div>

          <div className="card stack-sm">
            <h4>Privacy Audit Feed</h4>
            {auditLog.slice(0, 5).map((entry) => (
              <div
                key={entry.id}
                className="text-sm"
                style={{
                  padding: '8px 10px',
                  background: 'var(--surface-warm)',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                }}
              >
                <div className="row-between">
                  <span className="badge badge-neutral mono">{entry.action}</span>
                  <span className="text-xs subtle">
                    {new Date(entry.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="muted text-xs" style={{ marginTop: 4 }}>{entry.summary}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
