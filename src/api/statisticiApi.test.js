import { AxiosError } from 'axios';
import { afterEach, describe, expect, it } from 'vitest';

import { getErrorMessage, httpClient } from './httpClient.js';
import { getOcupareCsv } from './statisticiApi.js';

describe('getOcupareCsv', () => {
  const adaptorOriginal = httpClient.defaults.adapter;

  afterEach(() => {
    httpClient.defaults.adapter = adaptorOriginal;
  });

  it('pastreaza mesajul backend-ului cand exportul este refuzat', async () => {
    // Cu responseType blob, si corpul unei erori ajunge ca Blob.
    httpClient.defaults.adapter = async (config) => {
      const data = new Blob(
        [
          JSON.stringify({
            cod: 'VALIDARE',
            mesaj: 'Perioada este prea lungă.',
          }),
        ],
        { type: 'application/json' },
      );
      const response = {
        status: 400,
        data,
        headers: {},
        config,
        statusText: '',
      };
      throw new AxiosError('Eroare', 'ERR_BAD_REQUEST', config, {}, response);
    };

    const eroare = await getOcupareCsv({
      de_la: '2026-01-01',
      pana_la: '2026-01-31',
    }).catch((error) => error);

    expect(getErrorMessage(eroare)).toBe('Perioada este prea lungă.');
  });
});
