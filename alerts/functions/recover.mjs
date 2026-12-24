import { getStore } from '@netlify/blobs';
import { recover, submitForm } from '../lib/delivery.mjs';
import settings from '../generated/inbox.json' with { type: 'json' };

export default async (_request, context) => {
  const store = getStore({ name: 'alerts', consistency: 'strong' });
  await recover(store, settings.version,
    fields => submitForm(context.site.url, settings.inbox, fields));
};

export const config = { schedule: '*/5 * * * *' };
