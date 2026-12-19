/**
 * LocalStorage-backed store mirroring the 5 AWS DynamoDB tables:
 * Events · Participants · Assignments · ElfMessages · DrawAudit
 *
 * All reads for sensitive data (Assignments / ElfMessages / ShippingAddress)
 * are strictly scoped to the active `currentUserId` (simulating Cognito JWT `sub`).
 */

import {
  solveMatching,
  checkSolvability,
  repairDropoutChain,
  buildAnonymizedGraph,
} from './matching.js';

const STORAGE_KEY = 'secret_santa_sorted_v1';

export const VIBE_OPTIONS = [
  'Coffee/Chai',
  'Books',
  'Stationery',
  'Desk Gear',
  'Tech',
  'Minimalist',
  'Cozy',
  'Foodie',
  'Fitness',
  'Travel',
];

function createSeedState() {
  const eventId = 'evt_tangerine_2026';
  return {
    currentUserId: 'u_aarti',
    users: [
      { id: 'u_aarti', name: 'Aarti', email: 'aarti@tangerine.demo', roleLabel: 'Organizer' },
      { id: 'u_rishu', name: 'Rishu', email: 'rishu@tangerine.demo', roleLabel: 'Participant' },
      { id: 'u_sejal', name: 'Sejal', email: 'sejal@tangerine.demo', roleLabel: 'Participant' },
      { id: 'u_sanjay', name: 'Sanjay', email: 'sanjay@tangerine.demo', roleLabel: 'Participant' },
    ],
    events: [
      {
        id: eventId,
        inviteCode: 'TANG-25',
        organizerId: 'u_aarti',
        name: 'Tangerine Secret Santa',
        date: '2026-12-25',
        budget: 500,
        inclShipping: true,
        format: 'remote',
        maxParticipants: 10,
        noReciprocal: true,
        avoidLastYear: true,
        allowCoSanta: true,
        status: 'OPEN', // OPEN | DRAWN | REVEALED | CLOSED
        exclusions: [
          { fromId: 'u_aarti', toId: 'u_rishu', bidirectional: true },
        ],
        lastYearPairs: [
          { fromId: 'u_sejal', toId: 'u_sanjay' },
        ],
        createdAt: '2026-12-18T10:00:00.000Z',
        addressWipeDate: '2026-12-27',
      },
    ],
    participants: [
      {
        eventId,
        userId: 'u_aarti',
        name: 'Aarti',
        dropped: false,
        wishMode: 'any', // 'specific' | 'any'
        wishlist: [
          { id: 'w1', title: 'Hardcover Fiction Novel', price: 350, url: '', emoji: '📚', priceSource: 'user-entered', priority: 'high', isCoSantaWish: false },
          { id: 'w2', title: 'Ceramic Speckled Coffee Mug', price: 240, url: '', emoji: '☕', priceSource: 'user-entered', priority: 'normal', isCoSantaWish: false },
          { id: 'w3', title: 'Cute Pastel Sticky Notes Set', price: 180, url: '', emoji: '📝', priceSource: 'user-entered', priority: 'normal', isCoSantaWish: false },
        ],
        vibeTags: ['Books', 'Coffee/Chai', 'Stationery'],
        avoidNotes: 'No strong perfumes please',
        shippingAddress: '14 Maple Residency, Indiranagar, Bengaluru 560038',
        giftStatus: 'not_started', // not_started | buying | purchased | wrapped
        revealed: false,
        selectedBundleIds: [],
        santaGuess: null,
        purchasedAt: null,
      },
      {
        eventId,
        userId: 'u_rishu',
        name: 'Rishu',
        dropped: false,
        wishMode: 'any',
        wishlist: [
          { id: 'w4', title: 'Weighted Desk Cable Organizer', price: 320, url: '', emoji: '🔌', priceSource: 'link-verified', priority: 'high', isCoSantaWish: false },
          { id: 'w5', title: 'Slim Matte Card Wallet', price: 450, url: '', emoji: '👛', priceSource: 'user-entered', priority: 'normal', isCoSantaWish: false },
          { id: 'w6', title: 'Wireless Headphones (Co-Santa Pool)', price: 950, url: '', emoji: '🎧', priceSource: 'user-entered', priority: 'normal', isCoSantaWish: true },
        ],
        vibeTags: ['Tech', 'Desk Gear', 'Minimalist'],
        avoidNotes: 'Allergic to peanuts',
        shippingAddress: '402 Skyline Crest, HSR Layout, Bengaluru 560102',
        giftStatus: 'not_started',
        revealed: false,
        selectedBundleIds: [],
        santaGuess: null,
        purchasedAt: null,
      },
      {
        eventId,
        userId: 'u_sejal',
        name: 'Sejal',
        dropped: false,
        wishMode: 'specific',
        wishlist: [
          { id: 'w7', title: 'Soy Wax Cedar & Vanilla Candle', price: 399, url: '', emoji: '🕯️', priceSource: 'link-verified', priority: 'high', isCoSantaWish: false },
          { id: 'w8', title: 'Dotted Bullet Journal', price: 290, url: '', emoji: '📓', priceSource: 'user-entered', priority: 'normal', isCoSantaWish: false },
          { id: 'w9', title: 'Brass Leaf Bookmark', price: 160, url: '', emoji: '🔖', priceSource: 'user-entered', priority: 'normal', isCoSantaWish: false },
        ],
        vibeTags: ['Cozy', 'Stationery', 'Minimalist'],
        avoidNotes: 'Vegetarian treats only',
        shippingAddress: '28 Gulmohar Apartments, Bandra West, Mumbai 400050',
        giftStatus: 'not_started',
        revealed: false,
        selectedBundleIds: [],
        santaGuess: null,
        purchasedAt: null,
      },
      {
        eventId,
        userId: 'u_sanjay',
        name: 'Sanjay',
        dropped: false,
        wishMode: 'any',
        wishlist: [
          { id: 'w10', title: 'Masala Chai Sampler Tin', price: 299, url: '', emoji: '🍵', priceSource: 'link-verified', priority: 'high', isCoSantaWish: false },
          { id: 'w11', title: 'Foldable Phone Desk Stand', price: 380, url: '', emoji: '📱', priceSource: 'user-entered', priority: 'normal', isCoSantaWish: false },
          { id: 'w12', title: 'Knit Chunky Winter Socks', price: 199, url: '', emoji: '🧦', priceSource: 'user-entered', priority: 'normal', isCoSantaWish: false },
        ],
        vibeTags: ['Coffee/Chai', 'Tech', 'Cozy'],
        avoidNotes: 'No dairy chocolates',
        shippingAddress: '7C Pineview Enclave, Koramangala, Bengaluru 560095',
        giftStatus: 'not_started',
        revealed: false,
        selectedBundleIds: [],
        santaGuess: null,
        purchasedAt: null,
      },
    ],
    assignments: [], // { eventId, giverId, recipientId, lockedByPurchase, addressUnlocked, repairedAt, coSantaCommitted, needsBackupAttention }
    elfMessages: [], // { id, eventId, threadRecipientId, senderRole: 'SANTA'|'RECIP', text, ts }
    drawAudit: [
      {
        id: 'aud_0',
        eventId,
        ts: '2026-12-18T10:05:00.000Z',
        action: 'SETUP',
        summary: 'Event created with ₹500 budget (incl. shipping) and Organizer Blind Mode locked.',
        graph: null,
      },
    ],
    lastNudgeAt: null,
    coSantaPledges: [], // { eventId, wishId, recipientId, pledgerId, amount }
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw);
    if (!parsed?.events?.length) return createSeedState();
    return parsed;
  } catch {
    return createSeedState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetDemoState() {
  const seed = createSeedState();
  saveState(seed);
  return seed;
}

export function makeId(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function generateInviteCode(name = 'SANTA') {
  const clean = name.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 4) || 'GIFT';
  const num = Math.floor(10 + Math.random() * 89);
  return `${clean}-${num}`;
}

export function getEventParticipants(state, eventId) {
  return state.participants
    .filter((p) => p.eventId === eventId)
    .map((p) => ({ ...p, id: p.userId }));
}

export function getEventSolvability(state, eventId) {
  const event = state.events.find((e) => e.id === eventId);
  if (!event) return { ok: false, message: 'Event not found', reasons: [] };
  const parts = getEventParticipants(state, eventId);
  return checkSolvability(event, parts);
}

/** Strict server-style helper: returns ONLY the caller's assignment */
export function getMyAssignment(state, eventId, callerUserId) {
  return (
    state.assignments.find(
      (a) => a.eventId === eventId && a.giverId === callerUserId
    ) || null
  );
}

/** Runs the Secret Draw and emits anonymized graph to DrawAudit */
export function runSecretDraw(state, eventId) {
  const event = state.events.find((e) => e.id === eventId);
  if (!event) return { ok: false, error: 'Event not found.' };
  const participants = getEventParticipants(state, eventId).filter((p) => !p.dropped);
  const solved = solveMatching({
    participantIds: participants.map((p) => p.id),
    exclusions: event.exclusions,
    lastYearPairs: event.lastYearPairs,
    avoidLastYear: event.avoidLastYear,
    noReciprocal: event.noReciprocal,
    randomize: true,
  });

  if (!solved.ok) {
    return { ok: false, error: solved.reasons[0] || 'Draw is currently impossible.' };
  }

  const newAssignments = Object.entries(solved.assignmentMap).map(([giverId, recipientId]) => ({
    eventId,
    giverId,
    recipientId,
    lockedByPurchase: false,
    addressUnlocked: false,
    repairedAt: null,
    needsBackupAttention: false,
  }));

  const graph = buildAnonymizedGraph(newAssignments, null, [], participants);

  const next = {
    ...state,
    events: state.events.map((e) => (e.id === eventId ? { ...e, status: 'DRAWN' } : e)),
    assignments: [
      ...state.assignments.filter((a) => a.eventId !== eventId),
      ...newAssignments,
    ],
    participants: state.participants.map((p) =>
      p.eventId === eventId
        ? { ...p, revealed: false, giftStatus: 'not_started', selectedBundleIds: [], santaGuess: null }
        : p
    ),
    drawAudit: [
      {
        id: makeId('aud'),
        eventId,
        ts: new Date().toISOString(),
        action: 'DRAW',
        summary: `Encrypted draw committed for ${participants.length} active participants. Blind Mode enforced.`,
        graph,
      },
      ...state.drawAudit,
    ],
  };
  return { ok: true, state: next };
}

/** Runs Late-Dropout Chain-Repair with zero-spoil guarantees */
export function triggerDropoutRepair(state, eventId, droppedUserId) {
  const event = state.events.find((e) => e.id === eventId);
  const participants = getEventParticipants(state, eventId);
  const eventAssignments = state.assignments.filter((a) => a.eventId === eventId);

  const result = repairDropoutChain({
    droppedId: droppedUserId,
    assignments: eventAssignments,
    exclusions: event.exclusions,
    lastYearPairs: event.lastYearPairs,
    avoidLastYear: event.avoidLastYear,
    noReciprocal: event.noReciprocal,
  });

  if (result.strategy === 'NEEDS_ORGANIZER_REVIEW') {
    return { ok: false, error: result.summary };
  }

  const graph = buildAnonymizedGraph(
    result.updatedAssignments,
    droppedUserId,
    result.repairedEdges,
    participants
  );

  const next = {
    ...state,
    participants: state.participants.map((p) =>
      p.eventId === eventId && p.userId === droppedUserId ? { ...p, dropped: true } : p
    ),
    assignments: [
      ...state.assignments.filter((a) => a.eventId !== eventId),
      ...result.updatedAssignments,
    ],
    drawAudit: [
      {
        id: makeId('aud'),
        eventId,
        ts: new Date().toISOString(),
        action: 'REPAIR',
        strategy: result.strategy,
        summary: result.summary,
        graph,
      },
      ...state.drawAudit,
    ],
  };

  return { ok: true, state: next, summary: result.summary, strategy: result.strategy };
}

/** Returns aggregate progress counts ONLY — never leaks who has whom */
export function getAnonymousStats(state, eventId) {
  const active = state.participants.filter((p) => p.eventId === eventId && !p.dropped);
  const total = active.length;
  const revealed = active.filter((p) => p.revealed).length;
  const purchased = active.filter(
    (p) => p.giftStatus === 'purchased' || p.giftStatus === 'wrapped'
  ).length;
  const wrapped = active.filter((p) => p.giftStatus === 'wrapped').length;
  const wishReady = active.filter((p) => p.wishlist.length > 0 || p.vibeTags.length > 0).length;
  return { total, revealed, purchased, wrapped, wishReady };
}
