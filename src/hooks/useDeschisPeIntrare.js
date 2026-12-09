// Starea unui meniu sau panou din antet, deschis de un buton.
import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';

/**
 * Starea unui panou deschis de un buton: ramane deschis doar pe intrarea din
 * istoric pe care a fost deschis, deci se inchide singur la navigare; Escape
 * il inchide si muta focusul inapoi pe buton.
 * @returns {{isDeschis: boolean, comuta: () => void, butonRef: object}}
 *   `butonRef` se pune pe butonul care deschide panoul.
 */
export function useDeschisPeIntrare() {
  const { key } = useLocation();
  const [deschisPe, setDeschisPe] = useState(null);
  const butonRef = useRef(null);
  const isDeschis = deschisPe === key;

  useEffect(() => {
    if (!isDeschis) {
      return undefined;
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setDeschisPe(null);
        butonRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isDeschis]);

  const comuta = () => setDeschisPe(isDeschis ? null : key);
  return { isDeschis, comuta, butonRef };
}
