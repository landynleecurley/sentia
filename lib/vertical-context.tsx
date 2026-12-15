'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { VERTICALS, DEFAULT_VERTICAL_ID, type Vertical } from './verticals';

type Ctx = {
  vertical: Vertical;
  verticalId: string;
  orgName: string;
  setVerticalId: (id: string) => void;
  setOrgName: (n: string) => void;
};

const VerticalContext = createContext<Ctx | null>(null);

export function VerticalProvider({ children }: { children: ReactNode }) {
  const [verticalId, setId] = useState(DEFAULT_VERTICAL_ID);
  const [orgName, setOrg] = useState(VERTICALS[DEFAULT_VERTICAL_ID].defaultOrg);

  // Hydrate from localStorage after mount (SSR-safe: first render is the default).
  useEffect(() => {
    try {
      const v = localStorage.getItem('sentia.vertical');
      const o = localStorage.getItem('sentia.org');
      if (v && VERTICALS[v]) {
        setId(v);
        setOrg(o ?? VERTICALS[v].defaultOrg);
      } else if (o) {
        setOrg(o);
      }
    } catch {
      /* ignore */
    }
  }, []);

  const setVerticalId = (id: string) => {
    if (!VERTICALS[id]) return;
    const org = VERTICALS[id].defaultOrg;
    setId(id);
    setOrg(org);
    try {
      localStorage.setItem('sentia.vertical', id);
      localStorage.setItem('sentia.org', org);
    } catch {
      /* ignore */
    }
  };
  const setOrgName = (n: string) => {
    setOrg(n);
    try {
      localStorage.setItem('sentia.org', n);
    } catch {
      /* ignore */
    }
  };

  const vertical = VERTICALS[verticalId] ?? VERTICALS[DEFAULT_VERTICAL_ID];
  return (
    <VerticalContext.Provider value={{ vertical, verticalId, orgName, setVerticalId, setOrgName }}>
      {children}
    </VerticalContext.Provider>
  );
}

export function useVertical(): Ctx {
  const c = useContext(VerticalContext);
  if (!c) throw new Error('useVertical must be used within VerticalProvider');
  return c;
}
