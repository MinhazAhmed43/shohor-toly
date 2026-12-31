import { useCallback, useEffect, useRef, useState } from 'react';

// A clock that ticks every few seconds, but only while the page is visible.
export function useNow(intervalMs = 5000) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let timer = null;
    const tick = () => setNow(Date.now());
    const start = () => {
      if (timer === null) timer = setInterval(tick, intervalMs);
    };
    const stop = () => {
      if (timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    };
    const onVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        tick();
        start();
      }
    };

    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [intervalMs]);

  return now;
}

// Loads data now and then again every "intervalMs".
//  - Pauses while the browser tab is hidden and loads again as soon as it is visible.
//  - After an error it waits longer each time (up to "maxBackoffMs"), then keeps trying.
//  - "resetKey" restarts everything (for example when another route is opened).
export default function useVisibilityPolling(
  fetcher,
  { intervalMs = 15000, maxBackoffMs = 60000, enabled = true, resetKey = '' } = {}
) {
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const [state, setState] = useState({ data: null, error: null, loading: true, fetchedAt: null, failures: 0 });
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;

    let cancelled = false;
    let timer = null;
    let failures = 0;
    let running = false;

    const schedule = (delay) => {
      clearTimeout(timer);
      if (cancelled || document.hidden) return;
      // eslint-disable-next-line no-use-before-define
      timer = setTimeout(run, delay);
    };

    const run = async () => {
      if (cancelled || running) return;
      running = true;
      try {
        const data = await fetcherRef.current();
        if (cancelled) return;
        failures = 0;
        setState({ data, error: null, loading: false, fetchedAt: Date.now(), failures: 0 });
        schedule(intervalMs);
      } catch (error) {
        if (cancelled) return;
        failures += 1;
        setState((previous) => ({ ...previous, error, loading: false, failures }));
        schedule(Math.min(intervalMs * 2 ** failures, maxBackoffMs));
      } finally {
        running = false;
      }
    };

    const onVisibility = () => {
      if (document.hidden) clearTimeout(timer);
      else run();
    };

    setState({ data: null, error: null, loading: true, fetchedAt: null, failures: 0 });
    run();
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled, intervalMs, maxBackoffMs, resetKey, reloadCount]);

  const refresh = useCallback(() => setReloadCount((count) => count + 1), []);

  return { ...state, refresh };
}