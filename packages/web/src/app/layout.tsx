import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import { AuthProvider } from '@/components/providers/AuthProvider';
import AppShell from '@/components/AppShell';
import { ThemeInit } from '@/components/ThemeToggle';
import '../styles/globals.css';

export const metadata: Metadata = {
  title: 'StudyForge',
  description: 'AI-powered collaborative learning platform',
};

const clerkAppearance = {
  variables: {
    colorPrimary: '#4338CA',
    colorBackground: '#FFFFFF',
    colorInputBackground: '#FAFAF8',
    colorInputText: '#1A1A1A',
    colorText: '#1A1A1A',
    colorTextSecondary: '#5C5C5C',
    colorDanger: '#DC2626',
    colorSuccess: '#16A34A',
    borderRadius: '0.75rem',
    fontFamily: "'DM Sans', system-ui, sans-serif",
  },
  elements: {
    card: 'bg-white border border-[#E8E5E0] shadow-lg shadow-black/5',
    formButtonPrimary: 'bg-[#4338CA] hover:bg-[#3730A3] text-white',
    formFieldInput: 'bg-[#FAFAF8] border-[#E8E5E0] text-[#1A1A1A] focus:border-[#4338CA] focus:ring-[#4338CA]/10',
    footerActionLink: 'text-[#4338CA] hover:text-[#3730A3]',
    userButtonPopoverCard: 'bg-white border border-[#E8E5E0] shadow-xl shadow-black/8',
    userButtonPopoverActionButton: 'text-[#1A1A1A] hover:bg-[#F5F4F0]',
    userButtonPopoverFooter: 'hidden',
    modalBackdrop: 'bg-black/20 backdrop-blur-sm',
    footer: 'hidden',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider appearance={clerkAppearance}>
      <html lang="en">
        <body className="min-h-screen bg-sf-bg text-sf-text antialiased">
          <div className="sf-paper" />
          <AuthProvider>
            <ThemeInit />
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
