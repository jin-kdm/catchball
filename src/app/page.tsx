'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getCurrentUserId } from '@/lib/store';

export default function RootPage() {
  const router = useRouter();
  useEffect(() => {
    if (getCurrentUserId()) {
      router.replace('/home');
    } else {
      router.replace('/login');
    }
  }, [router]);
  return (
    <div className="flex items-center justify-center min-h-screen">
      <p className="text-gray-500">読み込み中...</p>
    </div>
  );
}
