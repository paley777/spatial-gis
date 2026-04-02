"use client"
import dynamic from 'next/dynamic';

const VectorMap = dynamic(() => import('../components/VectorMap'), { 
  ssr: false,
  loading: () => <div className="h-screen flex items-center justify-center">Inisialisasi Vector Engine...</div>
});

export default function Home() {
  return (
    <main className="h-screen w-full">
      <VectorMap />
    </main>
  );
}