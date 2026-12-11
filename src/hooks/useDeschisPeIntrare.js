// Care dintre panourile din antet e deschis: meniul sau notificarile.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';

/**
 * Panourile din antet deschise de cate un buton. Cel mult unul e deschis:
 * deschiderea unuia il inchide pe celalalt, ca sa nu se suprapuna pe telefon.
 * Panoul ramane deschis doar pe intrarea din istoric pe care a fost deschis,
 * deci se inchide singur la navigare; Escape il inchide si muta focusul
 * inapoi pe butonul lui.
 * @returns {{
 *   deschis: string | null,
 *   comuta: (panou: string) => void,
 *   inchide: () => void,
 *   getButonRef: (panou: string) => (element: HTMLElement | null) => void,
 * }} `deschis` e numele panoului deschis; `getButonRef(panou)` se pune ca
 *   `ref` pe butonul care deschide panoul.
 */
export function useDeschisPeIntrare() {
  const { key } = useLocation();
  const [deschisPe, setDeschisPe] = useState(null);
  const butoaneRef = useRef(new Map());
  const deschis = deschisPe?.key === key ? deschisPe.panou : null;

  useEffect(() => {
    if (!deschis) {
      return undefined;
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDeschisPe(null);
        butoaneRef.current.get(deschis)?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [deschis]);

  const comuta = (panou) =>
    setDeschisPe(deschis === panou ? null : { panou, key });
  const inchide = useCallback(() => setDeschisPe(null), []);
  const getButonRef = (panou) => (element) => {
    butoaneRef.current.set(panou, element);
    return () => butoaneRef.current.delete(panou);
  };
  return { deschis, comuta, inchide, getButonRef };
}
