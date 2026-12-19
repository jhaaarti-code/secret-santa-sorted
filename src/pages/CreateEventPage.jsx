import React, { useState } from 'react';
import { GiftIcon, ShieldIcon } from '../components/Icons.jsx';

export default function CreateEventPage({ onCreateEvent, navigate }) {
  const [name, setName] = useState('Winter Crew Secret Santa');
  const [date, setDate] = useState('2026-12-25');
  const [budget, setBudget] = useState(500);
  const [inclShipping, setInclShipping] = useState(true);
  const [format, setFormat] = useState('remote');
  const [maxParticipants, setMaxParticipants] = useState(10);
  const [noReciprocal, setNoReciprocal] = useState(true);
  const [avoidLastYear, setAvoidLastYear] = useState(true);
  const [allowCoSanta, setAllowCoSanta] = useState(true);
  const [error, setError] = useState('');

  function handleSubmit(e) {
    e.preventDefault();
    if (!name.trim()) return setError('Please enter an event name.');
    if (Number(budget) < 50) return setError('Please set a gift budget of at least ₹50.');
    if (Number(maxParticipants) < 3) return setError('Secret Santa needs at least 3 participants.');
    setError('');
    onCreateEvent({
      name: name.trim(),
      date,
      budget: Number(budget),
      inclShipping,
      format,
      maxParticipants: Number(maxParticipants),
      noReciprocal,
      avoidLastYear,
      allowCoSanta,
    });
  }

  return (
    <div style={{ maxWidth: 740, margin: '0 auto' }} className="stack-lg">
      <div className="stack-sm">
        <span className="badge badge-pine" style={{ width: 'fit-content' }}>
          <GiftIcon size={13} /> Step 1 · Host Setup
        </span>
        <h1 style={{ fontSize: '2.1rem' }}>Create your Secret Santa event</h1>
        <p className="muted">
          Set your spending guardrails, privacy format, and smart pairing rules. You’ll get a
          6-character invite code right away.
        </p>
      </div>

      <form className="card card-lg stack" onSubmit={handleSubmit}>
        <div className="field">
          <label className="label" htmlFor="evt-name">Event name</label>
          <input
            id="evt-name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Tangerine Secret Santa"
          />
        </div>

        <div className="grid grid-2">
          <div className="field">
            <label className="label" htmlFor="evt-date">Exchange date</label>
            <input
              id="evt-date"
              type="date"
              className="input"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="field">
            <label className="label" htmlFor="evt-max">Max participants</label>
            <input
              id="evt-max"
              type="number"
              min="3"
              max="50"
              className="input"
              value={maxParticipants}
              onChange={(e) => setMaxParticipants(e.target.value)}
            />
          </div>
        </div>

        <div className="grid grid-2">
          <div className="field">
            <label className="label" htmlFor="evt-budget">Maximum gift budget (₹)</label>
            <input
              id="evt-budget"
              type="number"
              min="50"
              className="input mono"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />
            <span className="helper">
              Wishlist items priced above ₹{budget || 0} will be automatically rejected.
            </span>
          </div>

          <div className="field">
            <label className="label" htmlFor="evt-format">Exchange format</label>
            <select
              id="evt-format"
              className="select"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
            >
              <option value="remote">Remote (shipping address lock enabled)</option>
              <option value="in-person">In-person meetup</option>
            </select>
            <span className="helper">
              Remote mode blurs addresses until the Santa clicks “Ready to Ship.”
            </span>
          </div>
        </div>

        <div className="divider" />
        <h4>Smart Rules & Upgrades</h4>

        <label className="toggle-row">
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Budget includes shipping</div>
            <div className="text-xs muted">
              AI Concierge reserves a ~₹40 shipping buffer so totals never creep past ₹{budget || 500}.
            </div>
          </div>
          <input
            type="checkbox"
            checked={inclShipping}
            onChange={(e) => setInclShipping(e.target.checked)}
          />
        </label>

        <label className="toggle-row">
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Avoid reciprocal pairs (A ↔ B)</div>
            <div className="text-xs muted">
              Builds a clean Secret Santa ring so two friends don’t simply swap gifts with each other.
            </div>
          </div>
          <input
            type="checkbox"
            checked={noReciprocal}
            onChange={(e) => setNoReciprocal(e.target.checked)}
          />
        </label>

        <label className="toggle-row">
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Avoid last year’s pairs</div>
            <div className="text-xs muted">
              Respects imported history constraints during matching and late-dropout repair.
            </div>
          </div>
          <input
            type="checkbox"
            checked={avoidLastYear}
            onChange={(e) => setAvoidLastYear(e.target.checked)}
          />
        </label>

        <label className="toggle-row">
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Allow Secret Co-Santa pooling</div>
            <div className="text-xs muted">
              Optional: lets 2 givers team up to split a wishlist item exceeding ₹{budget || 500}.
            </div>
          </div>
          <input
            type="checkbox"
            checked={allowCoSanta}
            onChange={(e) => setAllowCoSanta(e.target.checked)}
          />
        </label>

        <div className="alert alert-pine">
          <ShieldIcon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>Organizer Blind Mode is always ON.</strong> Pairings are isolated server-side
            per Cognito <code>sub</code>; you’ll only ever see aggregate readiness counts and an
            anonymized node graph.
          </div>
        </div>

        {error && <div className="error-text">{error}</div>}

        <div className="row-between" style={{ marginTop: 4 }}>
          <button type="button" className="btn btn-outline" onClick={() => navigate('/')}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary btn-lg">
            Create Event & Get Invite Code
          </button>
        </div>
      </form>
    </div>
  );
}
