'use client';

import { useState, useEffect } from 'react';
import { api } from '@/lib/api';

let cachedResult: boolean | null = null;

export function useAdmin() {
  const [isAdmin, setIsAdmin] = useState(cachedResult ?? false);
  const [loading, setLoading] = useState(cachedResult === null);

  useEffect(() => {
    if (cachedResult !== null) return;
    api.adminCheck()
      .then(() => { cachedResult = true; setIsAdmin(true); })
      .catch(() => { cachedResult = false; setIsAdmin(false); })
      .finally(() => setLoading(false));
  }, []);

  return { isAdmin, loading };
}
