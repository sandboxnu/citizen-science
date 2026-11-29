import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';

export function useFollowDate(date: Date | null, setMonth: Dispatch<SetStateAction<Date>>) {
  const key = date?.getTime() ?? null;
  const prevKey = useRef(key);

  useEffect(() => {
    if (key === prevKey.current) return;
    prevKey.current = key;
    if (!date) return;
    setMonth((m) =>
      m.getFullYear() === date.getFullYear() && m.getMonth() === date.getMonth()
        ? m
        : new Date(date.getFullYear(), date.getMonth(), 1),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
