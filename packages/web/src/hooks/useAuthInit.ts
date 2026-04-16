'use client';

import { useAuth } from '@clerk/nextjs';
import { setAuthTokenGetter } from '@/lib/api';

export function useAuthInit() {
  const { getToken, isSignedIn, isLoaded } = useAuth();

  // Set synchronously so it's available before any child useEffect fires
  if (isLoaded && isSignedIn) {
    setAuthTokenGetter(() => getToken());
  } else if (isLoaded && !isSignedIn) {
    setAuthTokenGetter(null);
  }

  return { isSignedIn: !!isSignedIn, isLoaded: !!isLoaded };
}
