import { useCallback, useEffect, useState } from "react";
import { errorText, isActive } from "./studioApi";

export function useGenerations(api) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pollError, setPollError] = useState("");
  const [tick, setTick] = useState(0);

  const upsert = useCallback((g) => setItems((list) =>
    list.some((x) => x.id === g.id)
      ? list.map((x) => (x.id === g.id ? { ...x, ...g } : x))
      : [g, ...list]), []);

  useEffect(() => {
    let active = true;
    api.list().then(rows => {
      if (active) setItems(current => [
        ...current, ...rows.filter(row => !current.some(item => item.id === row.id)),
      ]);
    }).catch(e => { if (active) setError(errorText(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [api]);

  // Poll unfinished jobs every 4s. A new timer starts only after the last round ends.
  useEffect(() => {
    const active = items.filter(isActive);
    if (!active.length) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const results = await Promise.allSettled(active.map(async (g) => {
        const next = await api.status(g.id);
        return isActive(next) ? { ...next, id: g.id } : await api.get(g.id);
      }));
      if (!cancelled) {
        results.forEach(r => { if (r.status === "fulfilled") upsert(r.value); });
        const failed = results.find(r => r.status === "rejected");
        setPollError(failed ? errorText(failed.reason) : "");
      }
      if (!cancelled) setTick((t) => t + 1);
    }, 4000);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [items, tick, api, upsert]);

  const remove = async (id) => {
    await api.remove(id);
    setItems((list) => list.filter((x) => x.id !== id));
  };

  return { items, loading, error: error || pollError, setError, upsert, remove };
}