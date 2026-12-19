import React, { useState } from 'react';
import { VIBE_OPTIONS } from '../lib/store.js';
import { mockParseProductLink } from '../lib/aiConcierge.js';
import {
  SparklesIcon,
  LinkIcon,
  TrashIcon,
  AlertIcon,
  LockIcon,
  CheckIcon,
  GiftIcon,
} from '../components/Icons.jsx';

export default function WishlistPage({
  event,
  participant,
  onAddItem,
  onRemoveItem,
  onUpdatePrefs,
  navigate,
  toast,
}) {
  const [tab, setTab] = useState('items'); // items | vibe | address
  const [urlInput, setUrlInput] = useState('');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [emoji, setEmoji] = useState('🎁');
  const [priceSource, setPriceSource] = useState('user-entered');
  const [isCoSantaWish, setIsCoSantaWish] = useState(false);
  const [avoidDraft, setAvoidDraft] = useState(participant?.avoidNotes || '');
  const [addrDraft, setAddrDraft] = useState(participant?.shippingAddress || '');

  if (!event || !participant) {
    return (
      <div className="card card-lg stack" style={{ maxWidth: 540, margin: '0 auto' }}>
        <h2>Join the event first</h2>
        <p className="muted">You need to join this event to create a private wishlist.</p>
        <button className="btn btn-primary" onClick={() => navigate(`/join/${event?.inviteCode || 'TANG-25'}`)}>
          Join Event
        </button>
      </div>
    );
  }

  const numericPrice = Number(price);
  const exceedsBudget = price !== '' && !Number.isNaN(numericPrice) && numericPrice > event.budget;
  const blockedByBudget = exceedsBudget && !(event.allowCoSanta && isCoSantaWish);

  function handleAutoPreview() {
    const parsed = mockParseProductLink(urlInput);
    if (!parsed) {
      toast('Paste a valid https:// product link to auto-preview.', 'brass');
      return;
    }
    setTitle(parsed.title);
    setPrice(String(parsed.price));
    setEmoji(parsed.emoji);
    setPriceSource(parsed.priceSource);
    toast(
      parsed.price > event.budget
        ? `Preview loaded — ₹${parsed.price} exceeds your ₹${event.budget} limit!`
        : `Preview filled: ${parsed.title} (₹${parsed.price})`,
      parsed.price > event.budget ? 'cranberry' : 'pine'
    );
  }

  function handleAdd(e) {
    e.preventDefault();
    if (!title.trim() || !price || Number.isNaN(numericPrice) || numericPrice <= 0) {
      toast('Enter an item name and a valid positive price.', 'brass');
      return;
    }
    if (blockedByBudget) {
      toast(`Budget exceeded! ₹${numericPrice} is above the ₹${event.budget} limit.`, 'cranberry');
      return;
    }
    onAddItem({
      title: title.trim(),
      price: numericPrice,
      url: urlInput.trim(),
      emoji,
      priceSource,
      isCoSantaWish: Boolean(event.allowCoSanta && isCoSantaWish && exceedsBudget),
    });
    setTitle('');
    setPrice('');
    setUrlInput('');
    setEmoji('🎁');
    setPriceSource('user-entered');
    setIsCoSantaWish(false);
  }

  function toggleVibe(tag) {
    const has = participant.vibeTags.includes(tag);
    const next = has
      ? participant.vibeTags.filter((t) => t !== tag)
      : [...participant.vibeTags, tag];
    onUpdatePrefs({ vibeTags: next });
  }

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div className="stack-sm">
          <span className="badge badge-pine" style={{ width: 'fit-content' }}>
            <GiftIcon size={12} /> {participant.name}’s Private Wishlist
          </span>
          <h1 style={{ fontSize: '2rem' }}>{event.name}</h1>
          <p className="muted text-sm">
            Gift budget: <strong className="mono">₹{event.budget}</strong> (
            {event.inclShipping ? 'incl. shipping' : 'excl. shipping'}) · Only your assigned
            Secret Santa can see this list.
          </p>
        </div>

        <button
          className="btn btn-outline btn-sm"
          onClick={() => navigate(`/event/${event.id}/my-match`)}
        >
          Go to My Match →
        </button>
      </div>

      {/* Budget Reminder Banner */}
      <div className="alert alert-brass">
        <SparklesIcon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Welcome to Secret Santa, {participant.name}!</strong> Please add items costing{' '}
          <strong className="mono">₹{event.budget}</strong> or less.
          {event.allowCoSanta && (
            <> Pricier dreams can be flagged as a <strong>Co-Santa Wish</strong> (2 givers split it).</>
          )}
        </div>
      </div>

      <div className="tabs" role="tablist">
        <button className={`tab ${tab === 'items' ? 'active' : ''}`} onClick={() => setTab('items')}>
          1. Wishlist Items ({participant.wishlist.length})
        </button>
        <button className={`tab ${tab === 'vibe' ? 'active' : ''}`} onClick={() => setTab('vibe')}>
          2. Vibe Hints ({participant.vibeTags.length})
        </button>
        {event.format === 'remote' && (
          <button
            className={`tab ${tab === 'address' ? 'active' : ''}`}
            onClick={() => setTab('address')}
          >
            3. Shipping Address
          </button>
        )}
      </div>

      {tab === 'items' && (
        <div className="grid grid-asym">
          {/* Add Item Form */}
          <form className="card stack" onSubmit={handleAdd}>
            <h3>Add a wishlist item</h3>

            {/* URL Auto Preview */}
            <div className="field">
              <label className="label" htmlFor="wish-url">
                <span>Paste product link (optional auto-preview)</span>
                <span className="badge badge-neutral">
                  <LinkIcon size={11} /> Lambda-ready
                </span>
              </label>
              <div className="row">
                <input
                  id="wish-url"
                  className="input"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://store.example/ceramic-coffee-mug"
                />
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ whiteSpace: 'nowrap' }}
                  onClick={handleAutoPreview}
                >
                  Auto-fill
                </button>
              </div>
              <span className="helper">
                Try pasting a link containing <code>mug</code>, <code>book</code>, or{' '}
                <code>headphones</code> to see budget guard + auto-preview in action!
              </span>
            </div>

            <div className="grid grid-2">
              <div className="field">
                <label className="label" htmlFor="wish-title">Item name</label>
                <input
                  id="wish-title"
                  className="input"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Coffee mug"
                />
              </div>

              <div className="field">
                <label className="label" htmlFor="wish-price">
                  Approx. price (₹)
                  <span className="text-xs subtle">Max ₹{event.budget}</span>
                </label>
                <input
                  id="wish-price"
                  type="number"
                  className={`input mono ${blockedByBudget ? 'input-error' : ''}`}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="e.g. 250"
                />
              </div>
            </div>

            {blockedByBudget && (
              <div className="alert alert-cranberry">
                <AlertIcon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Budget exceeded!</strong> This item costs{' '}
                  <strong className="mono">₹{numericPrice}</strong>, but your event budget is{' '}
                  <strong className="mono">₹{event.budget}</strong>. Please enter an item within
                  your budget{event.allowCoSanta ? ' — or flag it as a Co-Santa Wish below.' : '.'}
                </div>
              </div>
            )}

            {event.allowCoSanta && exceedsBudget && (
              <label className="toggle-row">
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                    Allow as “Secret Co-Santa” Pool Wish
                  </div>
                  <div className="text-xs muted">
                    Lets 2 givers combine budgets (up to ₹{event.budget * 2}) to split this gift.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={isCoSantaWish}
                  onChange={(e) => setIsCoSantaWish(e.target.checked)}
                />
              </label>
            )}

            <div className="row-between">
              <span className="text-xs subtle">
                Price verification: <strong>{priceSource}</strong> (buyer should double-check live
                market price).
              </span>
              <button type="submit" className="btn btn-primary" disabled={blockedByBudget}>
                + Add to Wishlist
              </button>
            </div>
          </form>

          {/* Saved List + Preference Mode */}
          <div className="stack">
            <div className="card card-warm stack-sm">
              <h4>Gift Preference Mode</h4>
              <div className="row-wrap">
                <button
                  type="button"
                  className={`chip ${participant.wishMode === 'specific' ? 'selected' : ''}`}
                  onClick={() => onUpdatePrefs({ wishMode: 'specific' })}
                >
                  ★ Prefer one specific gift
                </button>
                <button
                  type="button"
                  className={`chip ${participant.wishMode === 'any' ? 'selected' : ''}`}
                  onClick={() => onUpdatePrefs({ wishMode: 'any' })}
                >
                  🎁 Happy with any option
                </button>
              </div>
            </div>

            <div className="card stack-sm">
              <h4>Your Saved Items</h4>
              {participant.wishlist.length === 0 ? (
                <p className="text-sm muted">No items added yet — add a few options under ₹{event.budget}!</p>
              ) : (
                participant.wishlist.map((item) => (
                  <div key={item.id} className="wish-item">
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
                            item.priceSource === 'link-verified' ? 'badge-pine' : 'badge-neutral'
                          }`}
                        >
                          {item.priceSource === 'link-verified' ? '✓ link-verified' : 'user-entered'}
                        </span>
                        {item.isCoSantaWish && (
                          <span className="badge badge-brass">Co-Santa Pool Wish</span>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Remove ${item.title}`}
                    >
                      <TrashIcon size={15} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'vibe' && (
        <div className="card card-lg stack" style={{ maxWidth: 740 }}>
          <h3>Vibe Hints (Feeds the AI Gift Concierge)</h3>
          <p className="text-sm muted">
            Pick a few interests so if your Secret Santa wants fresh ideas under ₹{event.budget},
            our budget-locked AI concierge can suggest tailored gifts without spoiling the surprise.
          </p>
          <div className="row-wrap">
            {VIBE_OPTIONS.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`chip ${participant.vibeTags.includes(tag) ? 'selected' : ''}`}
                onClick={() => toggleVibe(tag)}
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="field" style={{ marginTop: 6 }}>
            <label className="label" htmlFor="avoid-notes">Allergies / things to avoid</label>
            <textarea
              id="avoid-notes"
              className="textarea"
              rows={2}
              value={avoidDraft}
              onChange={(e) => setAvoidDraft(e.target.value)}
              placeholder="e.g. No peanuts, no strong perfumes, vegetarian only"
            />
          </div>

          <div>
            <button
              className="btn btn-primary"
              onClick={() => {
                onUpdatePrefs({ avoidNotes: avoidDraft.trim() });
                toast('Vibe hints & avoid notes saved!');
              }}
            >
              <CheckIcon size={15} /> Save Vibe Hints
            </button>
          </div>
        </div>
      )}

      {tab === 'address' && (
        <div className="card card-lg stack" style={{ maxWidth: 740 }}>
          <div className="row-between">
            <h3>Privacy-First Delivery Address</h3>
            <span className="badge badge-pine">
              <LockIcon size={12} /> Auto-wipe: {event.addressWipeDate}
            </span>
          </div>
          <div className="alert alert-pine">
            <LockIcon size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>
              Your address stays <strong>blurred and hidden</strong> from your Secret Santa until
              they tap <em>“I’m ready to ship.”</em> An EventBridge rule deletes it automatically
              48 hours after the event closes.
            </span>
          </div>
          <div className="field">
            <label className="label" htmlFor="ship-addr">Full shipping address</label>
            <textarea
              id="ship-addr"
              className="textarea"
              rows={3}
              value={addrDraft}
              onChange={(e) => setAddrDraft(e.target.value)}
              placeholder="Flat / Street, Landmark, City, PIN Code"
            />
          </div>
          <div>
            <button
              className="btn btn-primary"
              onClick={() => {
                onUpdatePrefs({ shippingAddress: addrDraft.trim() });
                toast('Shipping address saved securely.');
              }}
            >
              Save Encrypted Address
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
