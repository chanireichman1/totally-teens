import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
// Fonts are bundled with the site (no outside requests).
import '@fontsource/lilita-one/400.css';
import '@fontsource/caveat/700.css';
import '@fontsource/raleway/400.css';
import '@fontsource/raleway/500.css';
import '@fontsource/raleway/600.css';
import '@fontsource/raleway/700.css';
import '@fontsource/raleway/800.css';
import './globals.css';
import { Toaster } from '@/components/Feedback';

export const metadata: Metadata = {
  title: 'Totally Teens · Summer camp for Bais Yaakov girls in RBS',
  description: 'Exciting trips, a fun-packed overnight and awesome activities for girls finishing 6th, 7th and 8th grade.',
  icons: { icon: '/img/logo.png' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-in" appearance={{ variables: { colorPrimary: '#E5177E', fontFamily: 'Raleway, sans-serif', borderRadius: '14px' } }}>
      <html lang="en">
        <body>{children}<Toaster /></body>
      </html>
    </ClerkProvider>
  );
}
