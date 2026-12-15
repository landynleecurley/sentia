'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { useStored, writeStored } from './local-store';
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
  // Read from localStorage via useSyncExternalStore: SSR and the first client
  // render use the default vertical, then the saved choice applies.
  const storedId = useStored('sentia.vertical');
  const storedOrg = useStored('sentia.org');
  const verticalId = storedId && VERTICALS[storedId] ? storedId : DEFAULT_VERTICAL_ID;
  const orgName = storedOrg ?? VERTICALS[verticalId].defaultOrg;

  const setVerticalId = (id: string) => {
    if (!VERTICALS[id]) return;
    writeStored('sentia.vertical', id);
    writeStored('sentia.org', VERTICALS[id].defaultOrg);
  };
  const setOrgName = (n: string) => writeStored('sentia.org', n);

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
