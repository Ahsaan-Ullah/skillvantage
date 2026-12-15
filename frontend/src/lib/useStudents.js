import { useEffect, useState } from 'react';
import { api, STUDENTS_CHANGED } from '../api';

// Shared, lightly cached student list for search, onboarding chips, etc.
let cache = null;
let inflight = null;

function load() {
  if (!inflight) inflight = api.students().then((list) => { cache = list; return list; }).finally(() => { inflight = null; });
  return inflight;
}

if (typeof window !== 'undefined') {
  window.addEventListener(STUDENTS_CHANGED, () => { cache = null; });
}

export function useStudents() {
  const [students, setStudents] = useState(cache);
  const [error, setError] = useState(null);
  useEffect(() => {
    let alive = true;
    const refresh = () => load().then((s) => alive && setStudents(s)).catch((e) => alive && setError(e));
    refresh();
    window.addEventListener(STUDENTS_CHANGED, refresh);
    return () => { alive = false; window.removeEventListener(STUDENTS_CHANGED, refresh); };
  }, []);
  return { students, error };
}
