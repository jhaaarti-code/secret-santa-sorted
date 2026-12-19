import React, { useState } from 'react';
import ScratchCard from '../components/ScratchCard.jsx';
import { generateGiftIdeas } from '../lib/aiConcierge.js';
import {
  GiftIcon,
  SparklesIcon,
  ChatIcon,
  LockIcon,
  SendIcon,
  CheckIcon,
  AlertIcon,
  UsersIcon,
} from '../components/Icons.jsx';

const GIFT_STEPS = [
  { id: 'not_started', label: 'Not Started' },
  { id: 'buying', label: 'Buying' },
  { id: 'purchased', label: 'Purchased (Locks Edge)' },
  { id: 'wrapped', label: 'Wrapped / Shipped' },
];

export default function MyMatchPage({
  event,
  currentUser,
  participant,
  assignment,
  recipient,
  outgoingMessages,
  incomingMessages,
  coSantaPledges,
  onReveal,
  onToggleBundleItem,
  onUpdateStatus,
  onUnlockAddress,
  onSendElfMessage,
  onToggleCoSantaPledge,
  navigate,
  toast,
}) {
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  const [chatTab, setChatTab] = useState('to_recip'); // to_recip | from_santa
  const [msgText, setMsgText] = useState('');

  if (!event || !participant) {
    return (
      <div className="card card-lg stack" style={{ maxWidth: 520, margin: '0 auto' }}>
        <h2>No active event</h2>
        <button className="btn btn-primary" onClick={() => navigate('/')}>Go Home</button>
      </div>
    );
  }

  if (participant.dropped) {
    return (
      <div className="card card-lg stack" style={{ maxWidth: 540, margin: '0 auto', textAlign: 'center' }}>
        <h2>You left this event</h2>
        <p className="muted">
          The Chain-Repair engine already repaired the ring locally so no one else’s match was
          spoiled.
        </p>
      </div>
    );
  }

  if (event.status === 'OPEN' || !assignment || !recipient) {
    return (
      <div className="card card-lg stack" style={{ maxWidth: 600, margin: '0 auto', textAlign: 'center' }}>
        <span className="badge badge-brass" style={{ alignSelf: 'center' }}>
          <GiftIcon size={13} /> Waiting for the Draw
        </span>
        <h2>Assignments aren’t live yet</h2>
        <p className="muted">
          While the organizer finishes setup, double-check your wishlist and vibe hints so your
          future Secret Santa has great clues.
        </p>
        <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            className="btn btn-primary"
            onClick={() => navigate(`/event/${event.id}/wishlist`)}
          >
            Update My Wishlist
          </button>
          <button
            className="btn btn-outline"
            onClick={() => navigate(`/event/${event.id}/manage`)}
          >
            Go to Draw Controls
          </button>
        </div>
      </div>
    );
  }

  const clues = [
    recipient.vibeTags.length ? `Loves ${recipient.vibeTags.slice(0, 2).join(' & ')}` : 'Loves thoughtful surprises',
    recipient.wishMode === 'specific' ? 'Prefers a specific wish' : 'Happy with any wishlist option',
  ];

  // Bundle / Combo Budget Meter calculation
  const selectedIds = participant.selectedBundleIds || [];
  const selectedItems = recipient.wishlist.filter((i) => selectedIds.includes(i.id));
  const bundleTotal = selectedItems.reduce((sum, i) => sum + Number(i.price || 0), 0);
  const meterPct = Math.min(100, Math.round((bundleTotal / event.budget) * 100));
  const meterClass =
    bundleTotal > event.budget ? 'meter-over' : meterPct >= 85 ? 'meter-warn' : 'meter-safe';

  const currentStepIdx = GIFT_STEPS.findIndex((s) => s.id === participant.giftStatus);

  async function handleAskAI() {
    setAiLoading(true);
    const data = await generateGiftIdeas({
      vibeTags: recipient.vibeTags,
      avoidNotes: recipient.avoidNotes,
      budget: event.budget,
      inclShipping: event.inclShipping,
    });
    setAiResult(data);
    setAiLoading(false);
    toast('AI Elf generated 3 gift ideas strictly under budget!', 'brass');
  }

  function handleSendChat(e) {
    e.preventDefault();
    const cleaned = msgText.trim();
    if (!cleaned) return;
    if (chatTab === 'to_recip') {
      onSendElfMessage({ threadRecipientId: recipient.userId, senderRole: 'SANTA', text: cleaned });
    } else {
      onSendElfMessage({ threadRecipientId: participant.userId, senderRole: 'RECIP', text: cleaned });
    }
    setMsgText('');
  }

  const coSantaWishes = recipient.wishlist.filter((i) => i.isCoSantaWish);
  const activeMessages = chatTab === 'to_recip' ? outgoingMessages : incomingMessages;

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-sm">
          <span className="badge badge-pine" style={{ width: 'fit-content' }}>
            <LockIcon size={12} /> Scoped to {currentUser.name}’s Private Session
          </span>
          <h1 style={{ fontSize: '2rem' }}>Your Secret Santa Hub</h1>
        </div>
        <span className="badge badge-brass mono">
          Budget: ₹{event.budget} ({event.inclShipping ? 'incl. ship' : 'excl. ship'})
        </span>
      </div>

      {assignment.repairedAt && (
        <div className="alert alert-brass">
          <AlertIcon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            <strong>Heads up — chain repaired!</strong> Your original recipient left the event, so
            we smoothly updated <em>only your pairing</em> without redrawing anyone else.
          </span>
        </div>
      )}

      {assignment.needsBackupAttention && (
        <div className="alert alert-cranberry">
          <AlertIcon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            <strong>Purchased edge protected:</strong> Your recipient dropped out after you marked
            your gift as Purchased. Nothing was silently redrawn — coordinate with the backup pool!
          </span>
        </div>
      )}

      {/* Interactive Scratch Card Reveal */}
      <ScratchCard
        recipientName={recipient.name}
        clues={clues}
        budget={event.budget}
        inclShipping={event.inclShipping}
        revealed={participant.revealed}
        onReveal={onReveal}
      />

      {participant.revealed && (
        <div className="stack-lg">
          {/* Status Stepper */}
          <div className="card stack-sm">
            <div className="row-between">
              <h4>Gift Progress (Updates Anonymous Board Only)</h4>
              {assignment.lockedByPurchase && (
                <span className="badge badge-pine">
                  <LockIcon size={11} /> Edge Locked (Dropout Safe)
                </span>
              )}
            </div>
            <div className="stepper">
              {GIFT_STEPS.map((step, idx) => (
                <button
                  key={step.id}
                  type="button"
                  className={`step-btn ${
                    participant.giftStatus === step.id
                      ? 'current'
                      : idx < currentStepIdx
                        ? 'done'
                        : ''
                  }`}
                  onClick={() => onUpdateStatus(step.id)}
                >
                  {idx < currentStepIdx ? '✓ ' : ''}
                  {step.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-asym">
            {/* Panel A: Recipient Wishlist + Bundle Budget Meter + Address Lock */}
            <div className="stack">
              <div className="card stack">
                <div className="row-between">
                  <h3>{recipient.name}’s Wishlist</h3>
                  <span className="badge badge-neutral">
                    {recipient.wishMode === 'specific'
                      ? '★ Prefers specific wish'
                      : '🎁 Happy with any'}
                  </span>
                </div>

                {/* Live Combo / Bundle Meter */}
                <div className="card card-warm stack-sm" style={{ padding: 14 }}>
                  <div className="row-between text-sm">
                    <strong>Bundle / Combo Budget Meter</strong>
                    <span
                      className="mono"
                      style={{
                        fontWeight: 700,
                        color: bundleTotal > event.budget ? 'var(--cranberry-text)' : 'var(--pine)',
                      }}
                    >
                      ₹{bundleTotal} / ₹{event.budget}
                    </span>
                  </div>
                  <div className="meter-track">
                    <div className={`meter-fill ${meterClass}`} style={{ width: `${meterPct}%` }} />
                  </div>
                  <span className="text-xs muted">
                    {bundleTotal === 0
                      ? 'Check off items below to plan a single gift or combine smaller ones.'
                      : bundleTotal > event.budget
                        ? `⚠️ Over limit by ₹${bundleTotal - event.budget} — remove an item or use Co-Santa pooling.`
                        : `✅ Great combo! ₹${event.budget - bundleTotal} remaining in your budget.`}
                  </span>
                </div>

                {recipient.wishlist.filter((i) => !i.isCoSantaWish).length === 0 ? (
                  <p className="text-sm muted">
                    No regular items listed — try the AI Gift Concierge on the right!
                  </p>
                ) : (
                  recipient.wishlist
                    .filter((i) => !i.isCoSantaWish)
                    .map((item) => {
                      const checked = selectedIds.includes(item.id);
                      return (
                        <label
                          key={item.id}
                          className={`wish-item ${checked ? 'selected' : ''}`}
                          style={{ cursor: 'pointer' }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleBundleItem(item.id)}
                            style={{ marginTop: 18, width: 17, height: 17, accentColor: 'var(--pine)' }}
                          />
                          <div className="wish-thumb">{item.emoji || '🎁'}</div>
                          <div style={{ flex: 1 }}>
                            <div className="row-between">
                              <strong style={{ fontSize: '0.94rem' }}>{item.title}</strong>
                              <span className="mono" style={{ fontWeight: 700, color: 'var(--pine)' }}>
                                ₹{item.price}
                              </span>
                            </div>
                            <div className="row-wrap" style={{ marginTop: 5 }}>
                              <span
                                className={`badge ${
                                  item.priceSource === 'link-verified'
                                    ? 'badge-pine'
                                    : 'badge-neutral'
                                }`}
                              >
                                {item.priceSource}
                              </span>
                            </div>
                          </div>
                        </label>
                      );
                    })
                )}

                {recipient.avoidNotes && (
                  <div className="alert alert-cranberry">
                    <AlertIcon size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>
                      <strong>Avoid / Allergies:</strong> {recipient.avoidNotes}
                    </span>
                  </div>
                )}

                {/* Optional Co-Santa Pool */}
                {event.allowCoSanta && coSantaWishes.length > 0 && (
                  <div className="card card-warm stack-sm" style={{ padding: 14, borderColor: 'var(--brass)' }}>
                    <div className="row-between">
                      <span className="badge badge-brass">
                        <UsersIcon size={12} /> Optional Co-Santa Pool
                      </span>
                    </div>
                    {coSantaWishes.map((w) => {
                      const share = Math.ceil(w.price / 2);
                      const pledged = coSantaPledges.some(
                        (p) => p.wishId === w.id && p.pledgerId === currentUser.id
                      );
                      return (
                        <div key={w.id} className="row-between" style={{ gap: 10 }}>
                          <div>
                            <strong style={{ fontSize: '0.9rem' }}>
                              {w.emoji} {w.title}
                            </strong>
                            <div className="text-xs muted">
                              Total ₹{w.price} · Split with a Co-Santa: <strong>₹{share} each</strong>
                            </div>
                          </div>
                          <button
                            className={`btn btn-sm ${pledged ? 'btn-primary' : 'btn-brass'}`}
                            onClick={() => onToggleCoSantaPledge(w.id, recipient.userId, share)}
                          >
                            {pledged ? '✓ Pledged' : `Pool ₹${share}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Privacy-First Shipping Address Lock */}
              {event.format === 'remote' && (
                <div className="card stack-sm">
                  <div className="row-between">
                    <h4>Delivery Address (Privacy-Locked)</h4>
                    <span className="badge badge-pine">Auto-wipes {event.addressWipeDate}</span>
                  </div>
                  <p
                    className={`text-sm ${assignment.addressUnlocked ? '' : 'blurred-address'}`}
                    style={{
                      padding: '10px 12px',
                      background: 'var(--surface-warm)',
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                    }}
                  >
                    {recipient.shippingAddress || 'Address not entered yet — ping them via Elf Relay!'}
                  </p>
                  {!assignment.addressUnlocked ? (
                    <button className="btn btn-outline btn-sm" onClick={onUnlockAddress}>
                      <LockIcon size={14} /> I’m ready to ship — Reveal Address
                    </button>
                  ) : (
                    <span className="text-xs" style={{ color: 'var(--pine-text)', fontWeight: 600 }}>
                      <CheckIcon size={12} /> Unlocked for shipping only (auto-deleted after event).
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Right Column: Panel B (AI Concierge) & Panel C (Elf Relay Anonymous Chat) */}
            <div className="stack">
              {/* Panel B: AI Secret Gift Concierge */}
              <div className="card stack">
                <div className="row-between">
                  <div>
                    <h3>AI Secret Gift Concierge</h3>
                    <p className="text-xs muted">
                      Only you can see these ideas — locked strictly under ₹{event.budget}.
                    </p>
                  </div>
                  <span className="badge badge-brass">
                    <SparklesIcon size={12} /> AI Elf
                  </span>
                </div>

                <div className="row-wrap">
                  {recipient.vibeTags.map((tag) => (
                    <span key={tag} className="badge badge-neutral">{tag}</span>
                  ))}
                </div>

                <button
                  className="btn btn-brass"
                  onClick={handleAskAI}
                  disabled={aiLoading}
                >
                  <SparklesIcon size={15} />
                  {aiLoading ? 'Thinking of ideas…' : 'Generate 3 Ideas Under Budget'}
                </button>

                {aiResult && (
                  <div className="stack-sm">
                    <div className="text-xs subtle">
                      {aiResult.provider} · {aiResult.shippingNote}
                    </div>
                    {aiResult.ideas.map((idea, idx) => (
                      <div
                        key={idx}
                        style={{
                          padding: 12,
                          borderRadius: 12,
                          background: 'var(--surface-warm)',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <div className="row-between">
                          <strong style={{ fontSize: '0.9rem' }}>{idea.title}</strong>
                          <span className="mono badge badge-pine">~₹{idea.price}</span>
                        </div>
                        <p className="text-xs muted" style={{ marginTop: 4 }}>{idea.reason}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Panel C: Elf Relay (Anonymous Masked Chat) */}
              <div className="card stack">
                <div className="row-between">
                  <div>
                    <h3>Elf Relay (Anonymous Chat)</h3>
                    <p className="text-xs muted">Identity is stripped via opaque thread hash.</p>
                  </div>
                  <ChatIcon size={18} />
                </div>

                <div className="tabs" style={{ width: '100%' }}>
                  <button
                    className={`tab ${chatTab === 'to_recip' ? 'active' : ''}`}
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => setChatTab('to_recip')}
                  >
                    You → {recipient.name}
                  </button>
                  <button
                    className={`tab ${chatTab === 'from_santa' ? 'active' : ''}`}
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => setChatTab('from_santa')}
                  >
                    Your Santa → You
                  </button>
                </div>

                <div className="chat-box">
                  {activeMessages.length === 0 ? (
                    <div className="text-xs subtle" style={{ margin: 'auto', textAlign: 'center' }}>
                      {chatTab === 'to_recip'
                        ? `Ask ${recipient.name} a question — they’ll only see “Your Secret Santa”.`
                        : 'Messages from your mystery Secret Santa will show up here.'}
                    </div>
                  ) : (
                    activeMessages.map((m) => {
                      const isMe =
                        (chatTab === 'to_recip' && m.senderRole === 'SANTA') ||
                        (chatTab === 'from_santa' && m.senderRole === 'RECIP');
                      return (
                        <div key={m.id} className={`msg ${isMe ? 'msg-me' : 'msg-them'}`}>
                          <div>{m.text}</div>
                          <div className="msg-meta">
                            {isMe
                              ? 'You'
                              : chatTab === 'to_recip'
                                ? recipient.name
                                : 'Your Secret Santa'}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="row-wrap">
                  {['What T-shirt size?', 'Any food allergies?', 'Favorite color?'].map((q) => (
                    <button
                      key={q}
                      type="button"
                      className="chip"
                      style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                      onClick={() => setMsgText(q)}
                    >
                      {q}
                    </button>
                  ))}
                </div>

                <form className="row" onSubmit={handleSendChat}>
                  <input
                    className="input"
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder={
                      chatTab === 'to_recip'
                        ? `Message ${recipient.name} anonymously…`
                        : 'Reply to your Secret Santa…'
                    }
                  />
                  <button type="submit" className="btn btn-primary btn-sm" aria-label="Send message">
                    <SendIcon size={15} />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
