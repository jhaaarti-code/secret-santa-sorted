/**
 * AWS Lambda: Elf Relay (Anonymous Masked Chat)
 * Computes an opaque SHA-256 threadId from (eventId, recipientId) so the
 * recipient can NEVER infer their Secret Santa's Cognito sub or display name.
 */
import crypto from 'node:crypto';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

function hashThread(eventId, recipientId) {
  return crypto
    .createHash('sha256')
    .update(`${eventId}::${recipientId}::elf_relay_v1`)
    .digest('hex')
    .slice(0, 24);
}

export async function handler(event) {
  const callerSub = event.requestContext?.authorizer?.jwt?.claims?.sub;
  if (!callerSub) return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };

  const eventId = event.pathParameters?.eventId;
  const method = event.requestContext.http.method;
  const body = method === 'POST' ? JSON.parse(event.body || '{}') : {};
  const role = (event.queryStringParameters?.role || body.role || 'RECIP').toUpperCase();

  let recipientId = callerSub;
  if (role === 'SANTA') {
    const match = await ddb.send(
      new GetCommand({
        TableName: process.env.ASSIGNMENTS_TABLE,
        Key: { eventId, giverId: callerSub },
      })
    );
    if (!match.Item) return { statusCode: 404, body: JSON.stringify({ error: 'No match found.' }) };
    recipientId = match.Item.recipientId;
  }

  const threadId = hashThread(eventId, recipientId);

  if (method === 'GET') {
    const res = await ddb.send(
      new QueryCommand({
        TableName: process.env.ELF_MESSAGES_TABLE,
        KeyConditionExpression: 'threadId = :t',
        ExpressionAttributeValues: { ':t': threadId },
      })
    );
    // Strip any internal IDs before returning!
    const messages = (res.Items || []).map((m) => ({
      timestamp: m.timestamp,
      senderRole: m.senderRole,
      text: m.text,
    }));
    return { statusCode: 200, body: JSON.stringify({ messages }) };
  }

  const text = String(body.text || '').trim().slice(0, 500);
  if (!text) return { statusCode: 400, body: JSON.stringify({ error: 'Message text required.' }) };

  await ddb.send(
    new PutCommand({
      TableName: process.env.ELF_MESSAGES_TABLE,
      Item: {
        threadId,
        timestamp: new Date().toISOString(),
        eventId,
        senderRole: role,
        text,
      },
    })
  );

  return { statusCode: 201, body: JSON.stringify({ ok: true }) };
}
