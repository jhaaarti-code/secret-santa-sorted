/**
 * AWS Lambda: Budget-Locked AI Secret Gift Concierge (Amazon Bedrock Claude)
 * Never exposes recipient's name or sends suggestions to the recipient.
 */
import { BedrockRuntimeClient, InvokeModelCommand } from '@aws-sdk/client-bedrock-runtime';

const bedrock = new BedrockRuntimeClient({});

export async function handler(event) {
  const body = JSON.parse(event.body || '{}');
  const { vibeTags = [], avoidNotes = '', budget = 500, inclShipping = true } = body;
  const effectiveCap = inclShipping ? Math.max(100, Number(budget) - 40) : Number(budget);

  const prompt = `You are a cheerful, practical Indian gift concierge for a Secret Santa exchange.
Suggest exactly 3 creative gift ideas strictly costing ₹${effectiveCap} or less (INR).
Recipient vibes: ${vibeTags.join(', ') || 'thoughtful winter surprise'}.
STRICTLY AVOID: ${avoidNotes || 'none specified'}.
Return ONLY valid JSON array of 3 objects: [{"title": string, "price": number, "reason": string, "matchedTag": string}].`;

  const command = new InvokeModelCommand({
    modelId: process.env.BEDROCK_MODEL_ID || 'anthropic.claude-3-5-haiku-20241022-v1:0',
    contentType: 'application/json',
    accept: 'application/json',
    body: JSON.stringify({
      anthropic_version: 'bedrock-2023-05-31',
      max_tokens: 450,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  const resp = await bedrock.send(command);
  const decoded = JSON.parse(new TextDecoder().decode(resp.body));
  const rawText = decoded?.content?.[0]?.text || '[]';
  const ideas = JSON.parse(rawText).filter((i) => Number(i.price) <= effectiveCap).slice(0, 3);

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      provider: 'Amazon Bedrock (Budget-Locked)',
      effectiveCap,
      shippingNote: inclShipping
        ? `Reserves ₹40 shipping buffer so total stays under ₹${budget}.`
        : `Full ₹${budget} gift cap.`,
      ideas,
    }),
  };
}
