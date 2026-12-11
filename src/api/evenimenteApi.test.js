import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  emiteNotificareNoua,
  emiteOfertaNoua,
  emiteSlotActualizat,
  getConexiuniDeschise,
  respingeConexiunea,
  stabilesteConexiunea,
} from '../test/eventSourceFals.js';

import { ascultaEvenimentele } from './evenimenteApi.js';

describe('ascultaEvenimentele', () => {
  let opriri = [];
  const asculta = (ascultatori) => {
    const opreste = ascultaEvenimentele({
      onConectare: vi.fn(),
      ...ascultatori,
    });
    opriri.push(opreste);
    return opreste;
  };

  afterEach(() => {
    opriri.forEach((opreste) => opreste());
    opriri = [];
  });

  it('deschide o singura conexiune pentru toti ascultatorii', () => {
    const onSlotActualizat = vi.fn();
    const onOfertaNoua = vi.fn();
    const onNotificareNoua = vi.fn();
    asculta({ onSlotActualizat });
    asculta({ onOfertaNoua });
    asculta({ onNotificareNoua });

    expect(getConexiuniDeschise()).toEqual([
      expect.stringMatching(/\/evenimente$/),
    ]);

    emiteSlotActualizat({ id_slot: 3 });
    emiteOfertaNoua({ id_inscriere: 5 });
    emiteNotificareNoua({ id_notificare: 9 });
    expect(onSlotActualizat).toHaveBeenCalledExactlyOnceWith({ id_slot: 3 });
    expect(onOfertaNoua).toHaveBeenCalledExactlyOnceWith({ id_inscriere: 5 });
    expect(onNotificareNoua).toHaveBeenCalledExactlyOnceWith({
      id_notificare: 9,
    });
  });

  it('inchide conexiunea cand nu mai asculta nimeni', () => {
    const onSlotActualizat = vi.fn();
    const opresteSloturile = asculta({ onSlotActualizat });
    const opresteOfertele = asculta({ onOfertaNoua: vi.fn() });

    // Un ascultator plecat nu mai primeste nimic, dar conexiunea ramane.
    opresteSloturile();
    emiteSlotActualizat({ id_slot: 3 });
    expect(onSlotActualizat).not.toHaveBeenCalled();
    expect(getConexiuniDeschise()).toHaveLength(1);

    opresteOfertele();
    expect(getConexiuniDeschise()).toEqual([]);

    // Urmatorul ascultator deschide din nou conexiunea.
    asculta({ onSlotActualizat });
    expect(getConexiuniDeschise()).toHaveLength(1);
  });

  it('anunta fiecare ascultator la fiecare stabilire a conexiunii', () => {
    const primul = vi.fn();
    const alDoilea = vi.fn();
    asculta({ onConectare: primul });
    asculta({ onConectare: alDoilea });

    stabilesteConexiunea();
    expect(primul).toHaveBeenCalledOnce();
    expect(alDoilea).toHaveBeenCalledOnce();

    // Dupa o intrerupere, browserul reface conexiunea.
    stabilesteConexiunea();
    expect(primul).toHaveBeenCalledTimes(2);
    expect(alDoilea).toHaveBeenCalledTimes(2);
  });

  it('anunta imediat un ascultator venit pe o conexiune deja stabilita', () => {
    asculta({});
    stabilesteConexiunea();

    // Ce s-a intamplat inainte de venirea lui nu i-a ajuns ca eveniment.
    const onConectare = vi.fn();
    asculta({ onConectare });
    expect(onConectare).toHaveBeenCalledOnce();
  });

  it('deschide alta conexiune dupa una respinsa de server', () => {
    asculta({});
    respingeConexiunea();

    // Browserul nu reface o conexiune respinsa; noul ascultator nu ramane
    // legat de ea.
    const onSlotActualizat = vi.fn();
    asculta({ onSlotActualizat });
    expect(getConexiuniDeschise()).toHaveLength(1);
    emiteSlotActualizat({ id_slot: 3 });
    expect(onSlotActualizat).toHaveBeenCalledOnce();
  });

  it('anunta conectarea si ascultatorilor cu aceeasi functie', () => {
    const onConectare = vi.fn();
    const opresteSloturile = asculta({ onConectare });
    asculta({ onConectare });

    stabilesteConexiunea();
    expect(onConectare).toHaveBeenCalledTimes(2);

    // Plecarea unuia nu il opreste si pe celalalt.
    opresteSloturile();
    stabilesteConexiunea();
    expect(onConectare).toHaveBeenCalledTimes(3);
  });
});
