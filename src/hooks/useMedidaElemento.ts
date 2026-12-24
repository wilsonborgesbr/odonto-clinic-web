import { useEffect, useRef, useState } from 'react';

/** Largura e altura internas do elemento, acompanhando mudanças de tamanho. */
export const useMedidaElemento = <T extends HTMLElement>() => {
  const ref = useRef<T>(null);
  const [medida, setMedida] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setMedida({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, medida] as const;
};
