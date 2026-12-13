import { useEffect, useRef } from 'react';
import { supabase } from '../utils/supabaseClient';

/** Calls onChange (debounced) whenever any row changes in the given tables. */
export function useRealtime(tables, onChange) {
  const cb = useRef(onChange);
  useEffect(() => {
    cb.current = onChange;
  });
  const key = tables.join(',');

  useEffect(() => {
    let timer;
    const trigger = () => {
      clearTimeout(timer);
      timer = setTimeout(() => cb.current?.(), 300);
    };
    const channel = supabase.channel(`rt-${key}-${Math.random().toString(36).slice(2, 8)}`);
    key.split(',').forEach((table) =>
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, trigger)
    );
    channel.subscribe();
    return () => {
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, [key]);
}
