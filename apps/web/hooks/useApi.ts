"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api/client";

export function useApi<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    api<T>(url)
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e: Error) => setError(e.message));
  }, [url]);

  useEffect(reload, [reload]);

  return { data, error, reload };
}
