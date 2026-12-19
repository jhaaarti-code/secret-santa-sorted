/**
 * Budget-Locked AI "Secret Gift Concierge"
 * In AWS deployment, set VITE_API_URL to invoke backend/aws/lambdas/aiConcierge.mjs
 * (Amazon Bedrock / Gemini). In local demo mode, generates smart vibe-matched ideas
 * strictly under the event's max budget & respects avoid/allergy notes.
 */

const IDEA_CATALOG = [
  {
    tags: ['Coffee/Chai', 'Minimalist', 'Desk Gear'],
    title: 'Double-Walled Borosilicate Espresso Cup',
    price: 349,
    reason: 'Clean minimalist look that keeps chai or filter coffee warm during late coding sessions.',
  },
  {
    tags: ['Coffee/Chai', 'Foodie'],
    title: 'Artisanal Masala Chai Sampler Tin (3 blends)',
    price: 299,
    reason: 'Thoughtful consumable gift with cozy winter flavors — zero clutter.',
  },
  {
    tags: ['Books', 'Stationery', 'Minimalist'],
    title: 'Hardcover Dotted Journal + Brass Page Clip',
    price: 420,
    reason: 'Pairs everyday note-taking with a tactile metal clip that feels far pricier than ₹420.',
  },
  {
    tags: ['Books', 'Coffee/Chai'],
    title: 'Magnetic Leather Bookmark Set + Sachet Pack',
    price: 260,
    reason: 'Leaves budget headroom to bundle with a handwritten winter card or chocolate bar.',
  },
  {
    tags: ['Desk Gear', 'Tech', 'Minimalist'],
    title: 'Weighted Silicone Cable Organizer + Microfiber Cloth',
    price: 380,
    reason: 'Instant desk upgrade any developer or student appreciates daily.',
  },
  {
    tags: ['Tech', 'Desk Gear'],
    title: 'Foldable Aluminum Phone Stand',
    price: 449,
    reason: 'Sturdy bedside/desk stand for video calls and recipes, solidly under ₹500.',
  },
  {
    tags: ['Stationery', 'Cozy'],
    title: 'Pastel Gel Pen Set + Aesthetic Sticky Index Tabs',
    price: 279,
    reason: 'Bright, useful stationery pick that fits right inside a cozy gift wrap.',
  },
  {
    tags: ['Foodie', 'Cozy'],
    title: 'Single-Origin Hot Chocolate Bomb Kit',
    price: 390,
    reason: 'High winter-wow factor; check allergen notes first!',
    allergenFlag: ['chocolate', 'dairy', 'milk', 'nuts'],
  },
  {
    tags: ['Cozy', 'Minimalist'],
    title: 'Soy Wax Cedar & Vanilla Mini Scented Candle',
    price: 410,
    reason: 'Warm holiday vibe for desks or bedrooms without overpowering perfume.',
    allergenFlag: ['scent', 'perfume', 'candle', 'fragrance'],
  },
  {
    tags: ['Fitness', 'Minimalist'],
    title: 'Insulated Matte Sipper Sleeve + Electrolyte Pack',
    price: 329,
    reason: 'Practical daily carry for gym or campus mornings.',
  },
  {
    tags: ['Travel', 'Tech'],
    title: 'Compact Cable Pouch (Water-Resistant)',
    price: 465,
    reason: 'Keeps chargers, earbuds, and dongles tangle-free on winter trips.',
  },
  {
    tags: ['Cozy', 'Books'],
    title: 'Knit Chunky Reading Socks (Unisex)',
    price: 299,
    reason: 'Classic winter gift elevated with warm neutral colors.',
  },
];

export async function generateGiftIdeas({ vibeTags = [], avoidNotes = '', budget = 500, inclShipping = true }) {
  const effectiveCap = inclShipping ? Math.max(100, budget - 40) : budget;
  const avoidLower = (avoidNotes || '').toLowerCase();

  // Optional live AWS endpoint hook
  const apiUrl = import.meta.env?.VITE_API_URL;
  if (apiUrl) {
    try {
      const res = await fetch(`${apiUrl}/ai-concierge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ vibeTags, avoidNotes, budget, inclShipping }),
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.ideas) && data.ideas.length > 0) return data;
      }
    } catch {
      // Fallback cleanly to local budget-locked concierge engine
    }
  }

  // Score catalog strictly under effective budget and excluding any allergen/avoid hits
  const scored = IDEA_CATALOG.filter((idea) => idea.price <= effectiveCap)
    .filter((idea) => {
      if (!idea.allergenFlag || !avoidLower) return true;
      return !idea.allergenFlag.some((word) => avoidLower.includes(word));
    })
    .map((idea) => {
      const matchCount = idea.tags.filter((t) => vibeTags.includes(t)).length;
      return { ...idea, score: matchCount + Math.random() * 0.45 };
    })
    .sort((a, b) => b.score - a.score);

  let ideas = scored.slice(0, 3).map(({ title, price, reason, tags }) => ({
    title,
    price,
    reason,
    matchedTag: tags.find((t) => vibeTags.includes(t)) || tags[0],
  }));

  // If budget is very tight (< ₹260), scale friendly suggestions dynamically
  if (ideas.length === 0) {
    const cap = Math.max(50, effectiveCap);
    ideas = [
      {
        title: 'Curated Handwritten Card + Mini Bookmark',
        price: Math.min(cap, Math.round(cap * 0.65)),
        reason: 'Personal, memorable, and strictly within your tight event limit.',
        matchedTag: 'Thoughtful',
      },
      {
        title: 'Pocket Notebook + Single Gel Pen',
        price: Math.min(cap, Math.round(cap * 0.85)),
        reason: 'Compact everyday carry that always stays under budget.',
        matchedTag: 'Stationery',
      },
      {
        title: 'Specialty Tea/Coffee Sachet Sampler',
        price: Math.min(cap, Math.round(cap * 0.78)),
        reason: 'Cozy winter treat scaled neatly to the event spending cap.',
        matchedTag: 'Cozy',
      },
    ];
  }

  return {
    provider: 'Local Demo Concierge (Bedrock-ready)',
    effectiveCap,
    shippingNote: inclShipping
      ? `Reserves ~₹40 shipping buffer so total stays under ₹${budget}.`
      : `Full ₹${budget} gift cap (shipping excluded).`,
    ideas,
  };
}

/**
 * Simulated URL Auto-Preview parser (mirrors backend/aws/lambdas/linkPreview.mjs)
 */
export function mockParseProductLink(url) {
  const cleaned = url.trim();
  const lower = cleaned.toLowerCase();
  if (!cleaned.startsWith('http://') && !cleaned.startsWith('https://')) {
    return null;
  }

  if (lower.includes('mug') || lower.includes('cup') || lower.includes('coffee')) {
    return { title: 'Ceramic Speckled Coffee Mug (350ml)', price: 295, emoji: '☕', priceSource: 'link-verified' };
  }
  if (lower.includes('book') || lower.includes('novel') || lower.includes('atomic') || lower.includes('dune')) {
    return { title: 'Paperback Bestseller Edition', price: 349, emoji: '📚', priceSource: 'link-verified' };
  }
  if (lower.includes('headphone') || lower.includes('earbud') || lower.includes('speaker')) {
    return { title: 'Wireless Bluetooth Earbuds', price: 899, emoji: '🎧', priceSource: 'link-verified' };
  }
  if (lower.includes('candle')) {
    return { title: 'Winter Pine & Vanilla Soy Candle', price: 420, emoji: '🕯️', priceSource: 'link-verified' };
  }
  if (lower.includes('journal') || lower.includes('diary') || lower.includes('pen') || lower.includes('stationery')) {
    return { title: 'Linen Hardcover Dotted Notebook', price: 380, emoji: '📓', priceSource: 'link-verified' };
  }
  // Friendly generic fallback derived from URL slug
  try {
    const u = new URL(cleaned);
    const slug = u.pathname
      .split('/')
      .filter((seg) => seg && seg.length > 3 && !seg.startsWith('dp') && !seg.startsWith('B0'))[0];
    const pretty = slug
      ? slug
          .replace(/[-_]+/g, ' ')
          .replace(/\b\w/g, (c) => c.toUpperCase())
          .slice(0, 44)
      : `Gift from ${u.hostname.replace('www.', '')}`;
    return { title: pretty, price: 399, emoji: '🎁', priceSource: 'manual-check' };
  } catch {
    return null;
  }
}
