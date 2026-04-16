import { SignIn } from '@clerk/nextjs';

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-jarvis-bg">
      <SignIn
        appearance={{
          variables: {
            colorPrimary: '#3b82f6',
            colorBackground: '#1a1a2e',
            colorText: '#e2e8f0',
            colorInputBackground: '#16213e',
            colorInputText: '#e2e8f0',
          },
        }}
      />
    </div>
  );
}
