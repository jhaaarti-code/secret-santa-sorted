/**
 * AWS Lambda: Safe Product Link Auto-Preview
 * Reads OpenGraph meta tags (og:title, product:price:amount) with graceful fallback.
 */
export async function handler(event) {
  const { url } = JSON.parse(event.body || '{}');
  if (!url || (!url.startsWith('https://') && !url.startsWith('http://'))) {
    return { statusCode: 400, body: JSON.stringify({ error: 'Valid http/https URL required.' }) };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'SecretSantaSortedPreview/1.0' },
    });
    clearTimeout(timer);

    const html = (await res.text()).slice(0, 120000);
    const titleMatch =
      html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<title>([^<]+)<\/title>/i);
    const priceMatch =
      html.match(/<meta[^>]+property=["']product:price:amount["'][^>]+content=["']([0-9.,]+)["']/i) ||
      html.match(/₹\s*([0-9,]+(?:\.[0-9]{1,2})?)/);

    const price = priceMatch ? Math.round(Number(priceMatch[1].replace(/,/g, ''))) : null;

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: titleMatch ? titleMatch[1].trim().slice(0, 80) : null,
        price,
        priceSource: price ? 'link-verified' : 'manual-check',
      }),
    };
  } catch {
    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: null, price: null, priceSource: 'manual-check' }),
    };
  }
}
