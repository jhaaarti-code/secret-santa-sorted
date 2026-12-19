import React, { useState } from 'react';
import { GiftIcon, UsersIcon, CheckIcon, LockIcon } from '../components/Icons.jsx';

export default function JoinEventPage({
  event,
  participants,
  currentUser,
  onJoin,
  navigate,
}) {
  const [name, setName] = useState(currentUser?.name || '');
  const [address, setAddress] = useState('');

  if (!event) {
    return (
      <div className="card card-lg stack" style={{ maxWidth: 540, margin: '0 auto', textAlign: 'center' }}>
        <h2>Invite code not found</h2>
        <p className="muted">Try the pre-seeded event code <code>TANG-25</code> or create your own event.</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button className="btn btn-primary" onClick={() => navigate('/')}>Back Home</button>
          <button className="btn btn-outline" onClick={() => navigate('/create')}>Create Event</button>
        </div>
      </div>
    );
  }

  const alreadyJoined = participants.some((p) => p.userId === currentUser?.id);

  function handleJoin(e) {
    e.preventDefault();
    if (!name.trim()) return;
    onJoin({ eventId: event.id, name: name.trim(), address: address.trim() });
  }

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }} className="stack-lg">
      <div className="card card-lg stack">
        <div className="row-between">
          <span className="badge badge-pine">
            <GiftIcon size={13} /> You’re Invited!
          </span>
          <span className="badge badge-brass mono">{event.inviteCode}</span>
        </div>

        <h1>{event.name}</h1>
        <p className="muted">
          Welcome to Secret Santa! Your gift budget is{' '}
          <strong className="mono">₹{event.budget}</strong> (
          {event.inclShipping ? 'including shipping' : 'excluding shipping'}). Exchange date:{' '}
          <strong>{event.date}</strong>.
        </p>

        <div className="alert alert-pine">
          <UsersIcon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong>{participants.filter((p) => !p.dropped).length}</strong> of{' '}
            <strong>{event.maxParticipants}</strong> spots filled:{' '}
            {participants
              .filter((p) => !p.dropped)
              .map((p) => p.name)
              .join(', ')}
          </div>
        </div>

        {alreadyJoined ? (
          <div className="stack">
            <div className="alert alert-brass">
              <CheckIcon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                You’re already joined as <strong>{currentUser.name}</strong>. Ready to update your
                budget-checked wishlist?
              </span>
            </div>
            <button
              className="btn btn-primary btn-lg"
              onClick={() => navigate(`/event/${event.id}/wishlist`)}
            >
              Go to My Wishlist
            </button>
          </div>
        ) : (
          <form className="stack" onSubmit={handleJoin}>
            <div className="field">
              <label className="label" htmlFor="join-name">Your display name</label>
              <input
                id="join-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                required
              />
            </div>

            {event.format === 'remote' && (
              <div className="field">
                <label className="label" htmlFor="join-addr">
                  Shipping address (optional for now)
                </label>
                <input
                  id="join-addr"
                  className="input"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Kept blurred until your Santa clicks 'Ready to Ship'"
                />
                <span className="helper">
                  <LockIcon size={11} /> Auto-wiped 48 hours after {event.date}.
                </span>
              </div>
            )}

            <button type="submit" className="btn btn-cranberry btn-lg">
              Join Event & Build Wishlist
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
