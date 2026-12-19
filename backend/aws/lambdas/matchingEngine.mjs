/**
 * Pure Secret Santa Matching, Pre-Draw Solvability Checker,
 * and Anonymized Late-Dropout Chain-Repair Engine.
 * (Shared logic mirrors backend/aws/lambdas/matching.mjs)
 */

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildBlockedSet(exclusions = [], lastYearPairs = [], avoidLastYear = true) {
  const blocked = new Set();
  for (const ex of exclusions) {
    blocked.add(`${ex.fromId}->${ex.toId}`);
    if (ex.bidirectional !== false) {
      blocked.add(`${ex.toId}->${ex.fromId}`);
    }
  }
  if (avoidLastYear) {
    for (const pair of lastYearPairs) {
      blocked.add(`${pair.fromId}->${pair.toId}`);
    }
  }
  return blocked;
}

export function isEdgeAllowed(fromId, toId, blockedSet) {
  if (fromId === toId) return false;
  return !blockedSet.has(`${fromId}->${toId}`);
}

/**
 * Finds a valid Secret Santa assignment.
 * Prefers a single Hamiltonian cycle when noReciprocal is true (also avoids 2-cycles).
 * Returns { ok: true, assignmentMap } or { ok: false, reasons: [...] }
 */
export function solveMatching({
  participantIds,
  exclusions = [],
  lastYearPairs = [],
  avoidLastYear = true,
  noReciprocal = true,
  randomize = true,
}) {
  const ids = [...participantIds];
  if (ids.length < 3) {
    return {
      ok: false,
      reasons: ['You need at least 3 active participants to run a Secret Santa draw.'],
    };
  }

  const blocked = buildBlockedSet(exclusions, lastYearPairs, avoidLastYear);

  // Quick degree check for helpful human-readable conflict messages
  const reasons = [];
  const adj = {};
  const inDeg = Object.fromEntries(ids.map((id) => [id, 0]));

  for (const u of ids) {
    const candidates = ids.filter((v) => isEdgeAllowed(u, v, blocked));
    adj[u] = randomize ? shuffle(candidates) : candidates;
    for (const v of candidates) inDeg[v] += 1;
    if (candidates.length === 0) {
      reasons.push(`Participant "${u}" cannot give a gift to anyone — remove at least one restriction.`);
    }
  }

  for (const v of ids) {
    if (inDeg[v] === 0) {
      reasons.push(`Participant "${v}" has no eligible gift-giver — remove at least one restriction.`);
    }
  }

  if (reasons.length > 0) {
    return { ok: false, reasons };
  }

  // Try finding a single Hamiltonian cycle first (guarantees no 2-cycles and clean ring!)
  const start = ids[0];
  const visited = new Set([start]);
  const path = [start];

  function dfsCycle(curr) {
    if (path.length === ids.length) {
      return isEdgeAllowed(curr, start, blocked);
    }
    for (const next of adj[curr]) {
      if (visited.has(next)) continue;
      visited.add(next);
      path.push(next);
      if (dfsCycle(next)) return true;
      path.pop();
      visited.delete(next);
    }
    return false;
  }

  if (dfsCycle(start)) {
    const map = {};
    for (let i = 0; i < path.length; i++) {
      map[path[i]] = path[(i + 1) % path.length];
    }
    return { ok: true, assignmentMap: map, isSingleCycle: true };
  }

  // Fallback: general derangement (optionally still blocking reciprocal A <-> B)
  const usedRecipient = new Set();
  const assignment = {};

  function dfsGeneral(idx) {
    if (idx === ids.length) return true;
    const giver = ids[idx];
    for (const recip of adj[giver]) {
      if (usedRecipient.has(recip)) continue;
      if (noReciprocal && assignment[recip] === giver) continue;
      assignment[giver] = recip;
      usedRecipient.add(recip);
      if (dfsGeneral(idx + 1)) return true;
      delete assignment[giver];
      usedRecipient.delete(recip);
    }
    return false;
  }

  if (dfsGeneral(0)) {
    return { ok: true, assignmentMap: assignment, isSingleCycle: false };
  }

  return {
    ok: false,
    reasons: [
      noReciprocal
        ? 'No valid pairing exists with the current exclusions and "avoid reciprocal pairs (A ↔ B)" enabled. Relax one rule and re-check.'
        : 'No valid pairing exists with the current exclusions. Relax at least one rule and re-check.',
    ],
  };
}

/**
 * Formats solvability diagnostics replacing internal IDs with display names
 * (safe before the draw because no assignments exist yet!).
 */
export function checkSolvability(event, participants) {
  const active = participants.filter((p) => !p.dropped);
  const nameById = Object.fromEntries(participants.map((p) => [p.id, p.name]));
  const result = solveMatching({
    participantIds: active.map((p) => p.id),
    exclusions: event.exclusions,
    lastYearPairs: event.lastYearPairs,
    avoidLastYear: event.avoidLastYear,
    noReciprocal: event.noReciprocal,
    randomize: false,
  });

  if (result.ok) {
    return {
      ok: true,
      message: result.isSingleCycle
        ? `Draw is solvable — a clean ${active.length}-person Secret Santa ring exists.`
        : `Draw is solvable — valid pairings exist across all ${active.length} participants.`,
      reasons: [],
    };
  }

  const humanReasons = result.reasons.map((r) =>
    r.replace(/"([^"]+)"/g, (_, id) => nameById[id] || id)
  );
  return { ok: false, message: 'Draw is currently impossible with these rules.', reasons: humanReasons };
}

/**
 * Assigns opaque node labels (N1, N2, ...) so Organizer Dashboards
 * can visually demonstrate Chain-Repair without EVER revealing real names.
 */
export function buildAnonymizedGraph(assignments, droppedId = null, repairedEdges = [], participants = []) {
  const activeIds = new Set(assignments.map((a) => a.giverId));
  if (droppedId) activeIds.add(droppedId);
  const orderedIds = participants
    .map((p) => p.id)
    .filter((id) => activeIds.has(id));

  // Add any remaining
  for (const id of activeIds) {
    if (!orderedIds.includes(id)) orderedIds.push(id);
  }

  const labelMap = {};
  orderedIds.forEach((id, idx) => {
    labelMap[id] = `N${idx + 1}`;
  });

  const nodes = orderedIds.map((id) => ({
    nodeId: labelMap[id],
    dropped: id === droppedId,
  }));

  const repairedKey = new Set(repairedEdges.map((e) => `${e.fromId}->${e.toId}`));
  const edges = assignments.map((a) => ({
    from: labelMap[a.giverId],
    to: labelMap[a.recipientId],
    repaired: repairedKey.has(`${a.giverId}->${a.recipientId}`),
    locked: Boolean(a.lockedByPurchase),
  }));

  return { nodes, edges, droppedNode: droppedId ? labelMap[droppedId] : null };
}

/**
 * Zero-Spoil Late-Dropout Chain-Repair:
 * Given A -> B -> C where B drops out:
 *  Case 1: A hasn't purchased AND A -> C is allowed -> repair locally (A -> C).
 *  Case 2: A already marked Purchased -> lock A's edge & route via Organizer Backup notice.
 *  Case 3: A -> C violates rules -> find smallest 2-swap among unlocked edges (X -> Y).
 */
export function repairDropoutChain({
  droppedId,
  assignments,
  exclusions = [],
  lastYearPairs = [],
  avoidLastYear = true,
  noReciprocal = true,
}) {
  const blocked = buildBlockedSet(exclusions, lastYearPairs, avoidLastYear);
  const incoming = assignments.find((a) => a.recipientId === droppedId); // A -> B
  const outgoing = assignments.find((a) => a.giverId === droppedId); // B -> C

  if (!incoming || !outgoing) {
    return {
      strategy: 'NO_OP',
      summary: 'No matching edges needed repair.',
      updatedAssignments: assignments.filter(
        (a) => a.giverId !== droppedId && a.recipientId !== droppedId
      ),
      affectedGiverIds: [],
      repairedEdges: [],
      lockedConflict: false,
    };
  }

  const A = incoming.giverId;
  const C = outgoing.recipientId;

  // Case 2: Gift already purchased for B -> never silently invalidate a real purchase!
  if (incoming.lockedByPurchase) {
    const remaining = assignments
      .filter((a) => a.giverId !== droppedId)
      .map((a) =>
        a.giverId === A
          ? { ...a, needsBackupAttention: true, note: 'Recipient left after you marked Purchased.' }
          : a
      );
    return {
      strategy: 'LOCKED_EDGE_BACKUP',
      summary:
        '1 edge was already locked as "Gift Purchased". Zero other pairs were redrawn — the affected giver received a private backup-pool prompt.',
      updatedAssignments: remaining,
      affectedGiverIds: [A],
      repairedEdges: [],
      lockedConflict: true,
    };
  }

  const mapOthers = {};
  for (const a of assignments) {
    if (a.giverId !== droppedId && a.giverId !== A) {
      mapOthers[a.giverId] = a.recipientId;
    }
  }

  const directAllowed =
    isEdgeAllowed(A, C, blocked) && (!noReciprocal || mapOthers[C] !== A);

  // Case 1: Ideal local repair A -> C
  if (directAllowed) {
    const updated = assignments
      .filter((a) => a.giverId !== droppedId)
      .map((a) =>
        a.giverId === A
          ? { ...a, recipientId: C, repairedAt: new Date().toISOString(), addressUnlocked: false }
          : a
      );
    return {
      strategy: 'LOCAL_REPAIR',
      summary:
        '1 pair repaired locally (bypassed dropped node). 0 other participants were affected or spoiled.',
      updatedAssignments: updated,
      affectedGiverIds: [A],
      repairedEdges: [{ fromId: A, toId: C }],
      lockedConflict: false,
    };
  }

  // Case 3: Smallest 2-swap among unlocked edges X -> Y such that A -> Y and X -> C are valid
  const candidates = assignments.filter(
    (a) => a.giverId !== droppedId && a.giverId !== A && !a.lockedByPurchase
  );
  for (const edge of candidates) {
    const X = edge.giverId;
    const Y = edge.recipientId;
    const okAY = isEdgeAllowed(A, Y, blocked) && (!noReciprocal || mapOthers[Y] !== A);
    const okXC = isEdgeAllowed(X, C, blocked) && (!noReciprocal || mapOthers[C] !== X);
    if (okAY && okXC) {
      const updated = assignments
        .filter((a) => a.giverId !== droppedId)
        .map((a) => {
          if (a.giverId === A) {
            return { ...a, recipientId: Y, repairedAt: new Date().toISOString(), addressUnlocked: false };
          }
          if (a.giverId === X) {
            return { ...a, recipientId: C, repairedAt: new Date().toISOString(), addressUnlocked: false };
          }
          return a;
        });
      return {
        strategy: 'TWO_SWAP',
        summary:
          'Direct bypass hit an exclusion rule, so the solver ran a minimal 2-edge swap among unlocked pairs. Everyone else stayed intact.',
        updatedAssignments: updated,
        affectedGiverIds: [A, X],
        repairedEdges: [
          { fromId: A, toId: Y },
          { fromId: X, toId: C },
        ],
        lockedConflict: false,
      };
    }
  }

  // Case 3b: Minimal-diff repair across remaining unlocked nodes (e.g. 4 → 3 ring with tight last-year rules)
  const remainingActiveIds = assignments
    .filter((a) => a.giverId !== droppedId)
    .map((a) => a.giverId);
  const lockedEdges = assignments.filter((a) => a.giverId !== droppedId && a.lockedByPurchase);
  const resolved = solveMatching({
    participantIds: remainingActiveIds,
    exclusions,
    lastYearPairs,
    avoidLastYear,
    noReciprocal,
    randomize: false,
  });

  if (
    resolved.ok &&
    lockedEdges.every((le) => resolved.assignmentMap[le.giverId] === le.recipientId)
  ) {
    const oldMap = Object.fromEntries(assignments.map((a) => [a.giverId, a.recipientId]));
    const changed = [];
    const updated = remainingActiveIds.map((giverId) => {
      const nextRecip = resolved.assignmentMap[giverId];
      const existing = assignments.find((a) => a.giverId === giverId);
      if (oldMap[giverId] !== nextRecip) {
        changed.push({ fromId: giverId, toId: nextRecip });
        return {
          ...existing,
          recipientId: nextRecip,
          repairedAt: new Date().toISOString(),
          addressUnlocked: false,
        };
      }
      return existing;
    });

    return {
      strategy: 'MINIMAL_DIFF_REPAIR',
      summary: `Tight exclusion rules prevented a 1-edge bypass; repaired ${changed.length} unlocked pair(s) with 0 purchased gifts touched.`,
      updatedAssignments: updated,
      affectedGiverIds: changed.map((c) => c.fromId),
      repairedEdges: changed,
      lockedConflict: false,
    };
  }

  return {
    strategy: 'NEEDS_ORGANIZER_REVIEW',
    summary:
      'Remaining exclusion rules blocked a minimal local repair without touching purchased gifts. Review exclusions to resolve.',
    updatedAssignments: assignments,
    affectedGiverIds: [],
    repairedEdges: [],
    lockedConflict: true,
  };
}
