import { describe, expect, it } from 'vitest';

import { httpClient } from '../api/httpClient.js';

describe('setup-ul testelor', () => {
  it('opreste cererile HTTP nemock-uite inainte sa ajunga la un server real', async () => {
    await expect(httpClient.get('/facilitati')).rejects.toThrow(
      'Cerere HTTP nemock-uită în test: GET /facilitati',
    );
  });
});
