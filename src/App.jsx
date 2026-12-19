import React, { useEffect, useMemo, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import ToastStack from './components/Toast.jsx';
import HomePage from './pages/HomePage.jsx';
import CreateEventPage from './pages/CreateEventPage.jsx';
import JoinEventPage from './pages/JoinEventPage.jsx';
import WishlistPage from './pages/WishlistPage.jsx';
import OrganizerDashboard from './pages/OrganizerDashboard.jsx';
import MyMatchPage from './pages/MyMatchPage.jsx';
import RecapPage from './pages/RecapPage.jsx';
import {
  loadState,
  saveState,
  resetDemoState,
  makeId,
  generateInviteCode,
  getEventParticipants,
  getEventSolvability,
  getMyAssignment,
  runSecretDraw,
  triggerDropoutRepair,
  getAnonymousStats,
} from './lib/store.js';

function readHashRoute() {
  const hash = window.location.hash.replace(/^#/, '');
  return hash || '/';
}

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [route, setRoute] = useState(() => readHashRoute());
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const onHash = () => setRoute(readHashRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  function navigate(path) {
    window.location.hash = path;
    setRoute(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function toast(message, tone = 'pine') {
    const id = makeId('t');
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }

  // Parse active event ID from route or default to newest event
  const eventMatch = route.match(/^\/event\/([^/]+)\/([^/]+)/);
  const joinMatch = route.match(/^\/join\/([^/]+)/);

  const activeEvent = useMemo(() => {
    if (eventMatch) {
      return state.events.find((e) => e.id === eventMatch[1]) || state.events[0] || null;
    }
    if (joinMatch) {
      const code = decodeURIComponent(joinMatch[1]).toUpperCase();
      return state.events.find((e) => e.inviteCode.toUpperCase() === code) || null;
    }
    return state.events[state.events.length - 1] || null;
  }, [state.events, route]);

  const currentUser = state.users.find((u) => u.id === state.currentUserId) || state.users[0];
  const eventParticipants = activeEvent
    ? state.participants.filter((p) => p.eventId === activeEvent.id)
    : [];
  const currentParticipant = eventParticipants.find((p) => p.userId === currentUser?.id) || null;

  const solvability = activeEvent ? getEventSolvability(state, activeEvent.id) : { ok: false, message: '', reasons: [] };
  const stats = activeEvent ? getAnonymousStats(state, activeEvent.id) : { total: 0, revealed: 0, purchased: 0, wrapped: 0, wishReady: 0 };
  const auditLog = activeEvent
    ? state.drawAudit.filter((a) => a.eventId === activeEvent.id)
    : [];

  // Strict JWT-sub-scoped assignment & messages for the active user
  const myAssignment = activeEvent
    ? getMyAssignment(state, activeEvent.id, currentUser.id)
    : null;
  const myRecipient = myAssignment
    ? eventParticipants.find((p) => p.userId === myAssignment.recipientId) || null
    : null;

  const outgoingMessages =
    activeEvent && myRecipient
      ? state.elfMessages.filter(
          (m) => m.eventId === activeEvent.id && m.threadRecipientId === myRecipient.userId
        )
      : [];
  const incomingMessages = activeEvent
    ? state.elfMessages.filter(
        (m) => m.eventId === activeEvent.id && m.threadRecipientId === currentUser.id
      )
    : [];

  // Actions
  function handleSwitchUser(userId) {
    setState((prev) => ({ ...prev, currentUserId: userId }));
    const u = state.users.find((x) => x.id === userId);
    toast(`Switched demo session to ${u?.name || 'user'} (Cognito sub scoped).`, 'pine');
  }

  function handleJoinByCode(code) {
    const found = state.events.find((e) => e.inviteCode.toUpperCase() === code.toUpperCase());
    if (!found) {
      toast(`No event found for code "${code}". Try TANG-25.`, 'cranberry');
      return;
    }
    navigate(`/join/${found.inviteCode}`);
  }

  function handleCreateEvent(payload) {
    const id = makeId('evt');
    const inviteCode = generateInviteCode(payload.name);
    const wipeDate = new Date(payload.date || Date.now());
    wipeDate.setDate(wipeDate.getDate() + 2);
    const addressWipeDate = wipeDate.toISOString().slice(0, 10);

    const newEvent = {
      id,
      inviteCode,
      organizerId: currentUser.id,
      ...payload,
      status: 'OPEN',
      exclusions: [],
      lastYearPairs: [],
      createdAt: new Date().toISOString(),
      addressWipeDate,
    };

    const hostParticipant = {
      eventId: id,
      userId: currentUser.id,
      name: currentUser.name,
      dropped: false,
      wishMode: 'any',
      wishlist: [],
      vibeTags: [],
      avoidNotes: '',
      shippingAddress: '',
      giftStatus: 'not_started',
      revealed: false,
      selectedBundleIds: [],
      santaGuess: null,
    };

    setState((prev) => ({
      ...prev,
      events: [...prev.events, newEvent],
      participants: [...prev.participants, hostParticipant],
      drawAudit: [
        {
          id: makeId('aud'),
          eventId: id,
          ts: new Date().toISOString(),
          action: 'SETUP',
          summary: `Created "${payload.name}" with ₹${payload.budget} budget and Blind Mode enabled.`,
          graph: null,
        },
        ...prev.drawAudit,
      ],
    }));

    toast(`Created "${payload.name}" — Invite Code: ${inviteCode}!`);
    navigate(`/event/${id}/manage`);
  }

  function handleJoinEvent({ eventId, name, address }) {
    setState((prev) => ({
      ...prev,
      participants: [
        ...prev.participants,
        {
          eventId,
          userId: currentUser.id,
          name,
          dropped: false,
          wishMode: 'any',
          wishlist: [],
          vibeTags: [],
          avoidNotes: '',
          shippingAddress: address || '',
          giftStatus: 'not_started',
          revealed: false,
          selectedBundleIds: [],
          santaGuess: null,
        },
      ],
    }));
    toast(`Welcome to the gift exchange, ${name}!`);
    navigate(`/event/${eventId}/wishlist`);
  }

  function updateCurrentParticipant(updater) {
    if (!activeEvent) return;
    setState((prev) => ({
      ...prev,
      participants: prev.participants.map((p) =>
        p.eventId === activeEvent.id && p.userId === currentUser.id ? updater(p) : p
      ),
    }));
  }

  function handleAddWishItem(item) {
    updateCurrentParticipant((p) => ({
      ...p,
      wishlist: [...p.wishlist, { id: makeId('w'), priority: 'normal', ...item }],
    }));
    toast(
      item.isCoSantaWish
        ? `Added "${item.title}" as a Co-Santa Pool wish!`
        : `Added "${item.title}" (₹${item.price}) to your wishlist.`
    );
  }

  function handleRemoveWishItem(itemId) {
    updateCurrentParticipant((p) => ({
      ...p,
      wishlist: p.wishlist.filter((i) => i.id !== itemId),
    }));
    toast('Removed item from wishlist.', 'brass');
  }

  function handleUpdatePrefs(patch) {
    updateCurrentParticipant((p) => ({ ...p, ...patch }));
  }

  function handleAddExclusion(fromId, toId) {
    if (!activeEvent) return;
    setState((prev) => ({
      ...prev,
      events: prev.events.map((e) =>
        e.id === activeEvent.id
          ? { ...e, exclusions: [...e.exclusions, { fromId, toId, bidirectional: true }] }
          : e
      ),
    }));
    toast('Restriction rule added — solvability re-checked.');
  }

  function handleRemoveExclusion(idx) {
    if (!activeEvent) return;
    setState((prev) => ({
      ...prev,
      events: prev.events.map((e) =>
        e.id === activeEvent.id
          ? { ...e, exclusions: e.exclusions.filter((_, i) => i !== idx) }
          : e
      ),
    }));
    toast('Restriction rule removed.', 'brass');
  }

  function handleRunDraw() {
    if (!activeEvent) return;
    const res = runSecretDraw(state, activeEvent.id);
    if (!res.ok) {
      toast(res.error, 'cranberry');
      return;
    }
    setState(res.state);
    toast('Secret Draw complete! Blind Mode kept all pairings hidden.');
  }

  function handleSimulateDropout(droppedUserId, droppedName) {
    if (!activeEvent) return;
    const res = triggerDropoutRepair(state, activeEvent.id, droppedUserId);
    if (!res.ok) {
      toast(res.error, 'cranberry');
      return;
    }
    setState(res.state);
    toast(`${droppedName} dropped — ${res.strategy} finished without spoiling anyone!`, 'brass');
  }

  function handleSendNudge() {
    if (!activeEvent) return;
    const pending = Math.max(0, stats.total - stats.purchased);
    setState((prev) => ({
      ...prev,
      drawAudit: [
        {
          id: makeId('aud'),
          eventId: activeEvent.id,
          ts: new Date().toISOString(),
          action: 'NUDGE',
          summary: `Anonymous SNS reminder queued for ${pending} participant(s) who haven't marked Purchased.`,
          graph: null,
        },
        ...prev.drawAudit,
      ],
    }));
    toast(`Anonymous reminder sent to ${pending} pending member(s)!`);
  }

  function handleOpenRevealParty() {
    if (!activeEvent) return;
    setState((prev) => ({
      ...prev,
      events: prev.events.map((e) =>
        e.id === activeEvent.id ? { ...e, status: 'REVEALED' } : e
      ),
      drawAudit: [
        {
          id: makeId('aud'),
          eventId: activeEvent.id,
          ts: new Date().toISOString(),
          action: 'REVEAL_PARTY',
          summary: 'Organizer opened the Reveal Party — guessing results & full ring unlocked.',
          graph: null,
        },
        ...prev.drawAudit,
      ],
    }));
    toast('Reveal Party unlocked! Head to Recap to see the ring.');
    navigate(`/event/${activeEvent.id}/recap`);
  }

  function handleResetDemo() {
    const fresh = resetDemoState();
    setState(fresh);
    toast('Demo data reset to fresh Tangerine Secret Santa!', 'brass');
    navigate('/');
  }

  function handleRevealMyMatch() {
    updateCurrentParticipant((p) => ({ ...p, revealed: true }));
    toast('Match unwrapped! Enjoy planning your surprise.', 'brass');
  }

  function handleToggleBundleItem(itemId) {
    updateCurrentParticipant((p) => {
      const ids = p.selectedBundleIds || [];
      return {
        ...p,
        selectedBundleIds: ids.includes(itemId)
          ? ids.filter((id) => id !== itemId)
          : [...ids, itemId],
      };
    });
  }

  function handleUpdateGiftStatus(status) {
    if (!activeEvent) return;
    const isLocking = status === 'purchased' || status === 'wrapped';
    setState((prev) => ({
      ...prev,
      participants: prev.participants.map((p) =>
        p.eventId === activeEvent.id && p.userId === currentUser.id
          ? {
              ...p,
              giftStatus: status,
              purchasedAt: isLocking && !p.purchasedAt ? new Date().toISOString() : p.purchasedAt,
            }
          : p
      ),
      assignments: prev.assignments.map((a) =>
        a.eventId === activeEvent.id && a.giverId === currentUser.id
          ? { ...a, lockedByPurchase: isLocking }
          : a
      ),
    }));
    toast(
      isLocking
        ? 'Status updated — your pairing edge is now locked against dropouts!'
        : `Gift status updated to "${status.replace('_', ' ')}".`
    );
  }

  function handleUnlockAddress() {
    if (!activeEvent) return;
    setState((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) =>
        a.eventId === activeEvent.id && a.giverId === currentUser.id
          ? { ...a, addressUnlocked: true }
          : a
      ),
    }));
    toast('Delivery address unlocked for shipping.');
  }

  function handleSendElfMessage({ threadRecipientId, senderRole, text }) {
    if (!activeEvent) return;
    setState((prev) => ({
      ...prev,
      elfMessages: [
        ...prev.elfMessages,
        {
          id: makeId('msg'),
          eventId: activeEvent.id,
          threadRecipientId,
          senderRole,
          text,
          ts: new Date().toISOString(),
        },
      ],
    }));
    toast(
      senderRole === 'SANTA'
        ? 'Sent anonymously as “Your Secret Santa”!'
        : 'Reply sent safely to your Secret Santa!'
    );
  }

  function handleToggleCoSantaPledge(wishId, recipientId, amount) {
    if (!activeEvent) return;
    setState((prev) => {
      const exists = prev.coSantaPledges.some(
        (p) => p.wishId === wishId && p.pledgerId === currentUser.id
      );
      return {
        ...prev,
        coSantaPledges: exists
          ? prev.coSantaPledges.filter(
              (p) => !(p.wishId === wishId && p.pledgerId === currentUser.id)
            )
          : [...prev.coSantaPledges, { eventId: activeEvent.id, wishId, recipientId, pledgerId: currentUser.id, amount }],
      };
    });
    toast('Updated your Secret Co-Santa pool pledge!', 'brass');
  }

  function handleSaveGuess(guessedUserId) {
    updateCurrentParticipant((p) => ({ ...p, santaGuess: guessedUserId }));
    toast('Guess locked in! Waiting for Reveal Party.');
  }

  // Router view selection
  let content = null;
  if (route === '/create') {
    content = <CreateEventPage onCreateEvent={handleCreateEvent} navigate={navigate} />;
  } else if (joinMatch) {
    content = (
      <JoinEventPage
        event={activeEvent}
        participants={eventParticipants}
        currentUser={currentUser}
        onJoin={handleJoinEvent}
        navigate={navigate}
      />
    );
  } else if (eventMatch && eventMatch[2] === 'wishlist') {
    content = (
      <WishlistPage
        event={activeEvent}
        participant={currentParticipant}
        onAddItem={handleAddWishItem}
        onRemoveItem={handleRemoveWishItem}
        onUpdatePrefs={handleUpdatePrefs}
        navigate={navigate}
        toast={toast}
      />
    );
  } else if (eventMatch && eventMatch[2] === 'manage') {
    content = (
      <OrganizerDashboard
        event={activeEvent}
        participants={eventParticipants}
        solvability={solvability}
        stats={stats}
        auditLog={auditLog}
        isOrganizer={activeEvent?.organizerId === currentUser.id}
        onAddExclusion={handleAddExclusion}
        onRemoveExclusion={handleRemoveExclusion}
        onRunDraw={handleRunDraw}
        onSimulateDropout={handleSimulateDropout}
        onSendNudge={handleSendNudge}
        onOpenRevealParty={handleOpenRevealParty}
        onResetDemo={handleResetDemo}
        navigate={navigate}
        toast={toast}
      />
    );
  } else if (eventMatch && eventMatch[2] === 'my-match') {
    content = (
      <MyMatchPage
        event={activeEvent}
        currentUser={currentUser}
        participant={currentParticipant}
        assignment={myAssignment}
        recipient={myRecipient}
        outgoingMessages={outgoingMessages}
        incomingMessages={incomingMessages}
        coSantaPledges={state.coSantaPledges}
        onReveal={handleRevealMyMatch}
        onToggleBundleItem={handleToggleBundleItem}
        onUpdateStatus={handleUpdateGiftStatus}
        onUnlockAddress={handleUnlockAddress}
        onSendElfMessage={handleSendElfMessage}
        onToggleCoSantaPledge={handleToggleCoSantaPledge}
        navigate={navigate}
        toast={toast}
      />
    );
  } else if (eventMatch && eventMatch[2] === 'recap') {
    content = (
      <RecapPage
        event={activeEvent}
        participants={eventParticipants}
        assignments={
          activeEvent
            ? state.assignments.filter((a) => a.eventId === activeEvent.id)
            : []
        }
        currentUser={currentUser}
        participant={currentParticipant}
        onSaveGuess={handleSaveGuess}
        onOpenRevealParty={handleOpenRevealParty}
        navigate={navigate}
      />
    );
  } else {
    content = (
      <HomePage
        activeEvent={activeEvent}
        navigate={navigate}
        onJoinByCode={handleJoinByCode}
      />
    );
  }

  return (
    <div className="app-shell">
      <Navbar
        route={route}
        navigate={navigate}
        activeEvent={activeEvent}
        users={state.users}
        currentUserId={currentUser.id}
        onSwitchUser={handleSwitchUser}
      />
      <main className="container page-wrap">{content}</main>
      <footer className="footer">
        <div className="container row-between">
          <span>Secret Santa, Sorted · Built by Team Tangerine (Aarti, Rishu, Sejal & Sanjay)</span>
          <span>Local demo engine · AWS SAM + DynamoDB + Bedrock backend included</span>
        </div>
      </footer>
      <ToastStack toasts={toasts} />
    </div>
  );
}
