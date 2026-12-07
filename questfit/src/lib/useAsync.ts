import { useCallback, useEffect, useState } from 'react'
export function useAsync<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps)
  const reload = useCallback(() => {
    setLoading(true)
    run().then((d) => { setData(d); setError(null) }).catch((e) => setError(String(e.message ?? e))).finally(() => setLoading(false))
  }, [run])
  useEffect(() => { reload() }, [reload])
  return { data, loading, error, reload, setData }
}
