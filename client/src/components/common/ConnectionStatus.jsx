import React from 'react';
import { LoaderCircle, RefreshCw } from 'lucide-react';
import { useData } from '../../context/DataContext.jsx';

export default function ConnectionStatus() {
  const { connection, refresh } = useData();
  if (connection !== 'recovering' && connection !== 'unavailable') return null;

  const recovering = connection === 'recovering';
  return (
    <aside className="fixed bottom-3 left-3 right-3 z-30 flex max-w-sm items-center gap-3 rounded-lg border border-[var(--line)] bg-[var(--panel)] px-3 py-2 text-xs text-[var(--text)] shadow-lg sm:right-auto sm:bottom-5 sm:left-5 max-[621px]:[.admin-shell~&]:bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))]">
      <span role="status" className="flex flex-1 items-center gap-2">
        {recovering ? (
          <><LoaderCircle size={15} className="shrink-0 motion-safe:animate-spin" aria-hidden="true" /> Connecting to server…</>
        ) : (
          'Live data unavailable.'
        )}
      </span>
      {!recovering && (
        <button type="button" className="inline-flex shrink-0 items-center gap-1.5 rounded border border-[var(--line)] px-2.5 py-1.5 font-medium hover:bg-[var(--raised)]" onClick={refresh}>
          <RefreshCw size={13} aria-hidden="true" /> Retry
        </button>
      )}
    </aside>
  );
}
