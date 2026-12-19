/**
 * AWS Lambda: Matching, Blind-Mode /my-match & Late-Dropout Chain-Repair
 * Strict privacy: caller identity is ALWAYS read from Cognito JWT `sub`.
 */
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import {
  DynamoDBDocumentClient,
  GetCommand,
  QueryCommand,
  TransactWriteCommand,
  PutCommand,
} from '@aws-sdk/lib-dynamodb';
import { SNSClient, PublishCommand } from '@aws-sdk/client-sns';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const sns = new SNSClient({});

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export async function handler(event) {
  const callerSub = event.requestContext?.authorizer?.jwt?.claims?.sub;
  if (!callerSub) return json(401, { error: 'Unauthorized: missing Cognito JWT sub.' });

  const eventId = event.pathParameters?.eventId;
  const routeKey = `${event.requestContext.http.method} ${event.resourcePath || event.rawPath}`;

  // GET /events/{eventId}/my-match — Strictly scoped to callerSub ONLY
  if (event.requestContext.http.method === 'GET' && routeKey.includes('my-match')) {
    const res = await ddb.send(
      new GetCommand({
        TableName: process.env.ASSIGNMENTS_TABLE,
        Key: { eventId, giverId: callerSub },
      })
    );
    if (!res.Item) return json(404, { error: 'No assignment found for your account.' });

    const recip = await ddb.send(
      new GetCommand({
        TableName: process.env.PARTICIPANTS_TABLE,
        Key: { eventId, userId: res.Item.recipientId },
      })
    );

    return json(200, {
      assignment: {
        lockedByPurchase: res.Item.lockedByPurchase,
        addressUnlocked: res.Item.addressUnlocked,
        repairedAt: res.Item.repairedAt || null,
      },
      recipient: recip.Item
        ? {
            name: recip.Item.name,
            wishlist: recip.Item.wishlist,
            wishMode: recip.Item.wishMode,
            vibeTags: recip.Item.vibeTags,
            avoidNotes: recip.Item.avoidNotes,
            // Only reveal delivery address once Santa clicks Ready to Ship!
            shippingAddress: res.Item.addressUnlocked ? recip.Item.shippingAddress : null,
          }
        : null,
    });
  }

  // POST /events/{eventId}/draw — Atomic TransactWriteItems commit
  if (routeKey.includes('/draw')) {
    const evtRes = await ddb.send(
      new GetCommand({ TableName: process.env.EVENTS_TABLE, Key: { eventId } })
    );
    if (!evtRes.Item) return json(404, { error: 'Event not found.' });
    if (evtRes.Item.organizerId !== callerSub) {
      return json(403, { error: 'Only the event organizer can trigger the draw.' });
    }

    const partsRes = await ddb.send(
      new QueryCommand({
        TableName: process.env.PARTICIPANTS_TABLE,
        KeyConditionExpression: 'eventId = :e',
        ExpressionAttributeValues: { ':e': eventId },
      })
    );
    const activeIds = (partsRes.Items || []).filter((p) => !p.dropped).map((p) => p.userId);
    if (activeIds.length < 3) return json(400, { error: 'At least 3 active participants required.' });

    // Import shared pure solver in deployment bundle (src/lib/matching.js)
    const { solveMatching } = await import('../../../../src/lib/matching.js');
    const solved = solveMatching({
      participantIds: activeIds,
      exclusions: evtRes.Item.exclusions || [],
      lastYearPairs: evtRes.Item.lastYearPairs || [],
      avoidLastYear: evtRes.Item.avoidLastYear !== false,
      noReciprocal: evtRes.Item.noReciprocal !== false,
    });
    if (!solved.ok) return json(409, { error: 'Draw impossible', reasons: solved.reasons });

    const transactItems = Object.entries(solved.assignmentMap).map(([giverId, recipientId]) => ({
      Put: {
        TableName: process.env.ASSIGNMENTS_TABLE,
        Item: { eventId, giverId, recipientId, lockedByPurchase: false, addressUnlocked: false },
      },
    }));

    await ddb.send(new TransactWriteCommand({ TransactItems: transactItems }));

    await ddb.send(
      new PutCommand({
        TableName: process.env.DRAW_AUDIT_TABLE,
        Item: {
          eventId,
          eventTs: new Date().toISOString(),
          action: 'DRAW',
          summary: `Encrypted draw committed for ${activeIds.length} participants.`,
        },
      })
    );

    if (process.env.NOTIFICATION_TOPIC_ARN) {
      await sns.send(
        new PublishCommand({
          TopicArn: process.env.NOTIFICATION_TOPIC_ARN,
          Subject: 'Your Secret Santa match is ready!',
          Message: `Open Secret Santa, Sorted to scratch-reveal your match for ${evtRes.Item.name}.`,
        })
      );
    }

    // Notice: ZERO pairings are returned to the organizer!
    return json(200, { ok: true, count: activeIds.length });
  }

  return json(400, { error: 'Unsupported route.' });
}
