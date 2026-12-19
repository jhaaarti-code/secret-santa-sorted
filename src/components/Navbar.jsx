import React from 'react';
import { GiftIcon, ShieldIcon, SparklesIcon, UsersIcon, TrophyIcon } from './Icons.jsx';

export default function Navbar({
  route,
  navigate,
  activeEvent,
  users,
  currentUserId,
  onSwitchUser,
}) {
  const isOrganizer = activeEvent && activeEvent.organizerId === currentUserId;

  return (
    <header className="navbar">
      <div className="container nav-inner">
        <button className="brand" onClick={() => navigate('/')}>
          <span className="brand-mark">
            <GiftIcon size={20} />
          </span>
          <span className="brand-text">
            Secret Santa, <span>Sorted</span>
          </span>
        </button>

        <nav className="nav-links" aria-label="Primary navigation">
          <button
            className={`nav-btn ${route === '/' ? 'active' : ''}`}
            onClick={() => navigate('/')}
          >
            Home
          </button>
          <button
            className={`nav-btn ${route === '/create' ? 'active' : ''}`}
            onClick={() => navigate('/create')}
          >
            Create
          </button>
          {activeEvent && (
            <>
              <button
                className={`nav-btn ${route.includes('/wishlist') ? 'active' : ''}`}
                onClick={() => navigate(`/event/${activeEvent.id}/wishlist`)}
              >
                <SparklesIcon size={15} />
                Wishlist
              </button>
              <button
                className={`nav-btn ${route.includes('/manage') ? 'active' : ''}`}
                onClick={() => navigate(`/event/${activeEvent.id}/manage`)}
              >
                <ShieldIcon size={15} />
                {isOrganizer ? 'Manage' : 'Status'}
              </button>
              <button
                className={`nav-btn ${route.includes('/my-match') ? 'active' : ''}`}
                onClick={() => navigate(`/event/${activeEvent.id}/my-match`)}
              >
                <GiftIcon size={15} />
                My Match
              </button>
              <button
                className={`nav-btn ${route.includes('/recap') ? 'active' : ''}`}
                onClick={() => navigate(`/event/${activeEvent.id}/recap`)}
              >
                <TrophyIcon size={15} />
                Recap
              </button>
            </>
          )}
        </nav>

        <div className="persona-bar" title="Switch demo user (simulates Cognito JWT sub)">
          <UsersIcon size={14} />
          <span className="persona-label">Demo as</span>
          <select
            className="persona-select"
            value={currentUserId}
            onChange={(e) => onSwitchUser(e.target.value)}
            aria-label="Switch active demo participant"
          >
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
                {activeEvent?.organizerId === u.id ? ' (Organizer)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>
  );
}
