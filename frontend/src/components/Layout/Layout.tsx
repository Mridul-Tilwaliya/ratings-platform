// frontend/src/components/Layout/Layout.tsx
import React from 'react';
import { Navigation } from './Navigation';
import { Sidebar } from './Sidebar';
import { Outlet } from 'react-router-dom';

interface LayoutProps {
  children?: React.ReactNode; // Make children optional as Outlet will render nested routes
}

export const Layout: React.FC<LayoutProps> = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="flex">
        <Sidebar />
        <main className="flex-1 p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};