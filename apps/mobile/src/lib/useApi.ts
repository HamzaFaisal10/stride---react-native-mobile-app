import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { api } from "./api";

/** Fetches on mount and again whenever the screen comes back into focus. */
export function useApi<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!path);
  const first = useRef(true);

  const load = useCallback(async () => {
    if (!path) return;
    try {
      setError(null);
      const d = await api<T>(path);
      setData(d);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => { setLoading(!!path); first.current = true; load(); }, [load, path]);
  useFocusEffect(useCallback(() => { if (first.current) { first.current = false; return; } load(); }, [load]));

  return { data, error, loading, reload: load, setData };
}
