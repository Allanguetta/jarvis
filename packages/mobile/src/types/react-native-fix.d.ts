// Fix React 18/19 type mismatch in monorepo
// The root has @types/react@19 but Expo uses React 18
import '@expo/vector-icons';
import 'react-native-safe-area-context';
import '@clerk/clerk-expo';

declare module '@clerk/clerk-expo' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const ClerkProvider: any;
  export function useAuth(): { getToken: () => Promise<string | null>; isSignedIn: boolean | undefined; isLoaded: boolean; signOut: () => Promise<void> };
  export function useOAuth(opts: { strategy: string }): { startOAuthFlow: (opts?: any) => Promise<{ createdSessionId?: string; setActive?: (opts: any) => Promise<void> }> };
}

declare module '@expo/vector-icons' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const Ionicons: any;
}

declare module 'react-native-safe-area-context' {
  import { ComponentType } from 'react';
  import { ViewProps } from 'react-native';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const SafeAreaView: ComponentType<any>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  export const SafeAreaProvider: ComponentType<any>;
  export function useSafeAreaInsets(): { top: number; bottom: number; left: number; right: number };
}
