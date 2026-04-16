'use client';

import { useAuth } from '@clerk/nextjs';
import { setAuthTokenGetter } from '@/lib/api';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { getToken, isSignedIn, isLoaded } = useAuth();

  // Set token getter synchronously during render so it's available
  // before any child useEffect fires API calls
  if (isLoaded && isSignedIn) {
    setAuthTokenGetter(() => getToken());
  } else if (isLoaded && !isSignedIn) {
    setAuthTokenGetter(null);
  }

  return <>{children}</>;
}
