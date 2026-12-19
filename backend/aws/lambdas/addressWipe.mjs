/**
 * AWS Lambda: EventBridge Daily Privacy Cleanup
 * Automatically wipes shipping addresses 48 hours after an event's exchange date.
 */
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, ScanCommand, QueryCommand, UpdateCommand } from '@aws-sdk/lib-dynamodb';

const ddb = DynamoDBDocumentClient.from(new DynamoDBClient({}));

export async function handler() {
  const today = new Date().toISOString().slice(0, 10);
  const eventsRes = await ddb.send(new ScanCommand({ TableName: process.env.EVENTS_TABLE }));
  let wipedCount = 0;

  for (const evt of eventsRes.Items || []) {
    if (!evt.addressWipeDate || evt.addressWipeDate > today || evt.addressesWiped) continue;

    const parts = await ddb.send(
      new QueryCommand({
        TableName: process.env.PARTICIPANTS_TABLE,
        KeyConditionExpression: 'eventId = :e',
        ExpressionAttributeValues: { ':e': evt.eventId },
      })
    );

    for (const p of parts.Items || []) {
      if (!p.shippingAddress) continue;
      await ddb.send(
        new UpdateCommand({
          TableName: process.env.PARTICIPANTS_TABLE,
          Key: { eventId: evt.eventId, userId: p.userId },
          UpdateExpression: 'REMOVE shippingAddress',
        })
      );
      wipedCount++;
    }

    await ddb.send(
      new UpdateCommand({
        TableName: process.env.EVENTS_TABLE,
        Key: { eventId: evt.eventId },
        UpdateExpression: 'SET addressesWiped = :w',
        ExpressionAttributeValues: { ':w': true },
      })
    );
  }

  return { ok: true, wipedCount };
}
