// frontend/src/pages/Dashboard.tsx (Update)
import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { AdminDashboard } from '../components/Dashboard/AdminDashboard';
import { StoreOwnerDashboard } from '../components/Dashboard/StoreOwnerDashboard';
import { UserDashboard } from '../components/Dashboard/UserDashboard';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();

  const renderDashboard = () => {
    switch (user?.role) {
      case 'ADMIN':
        return <AdminDashboard />;
      case 'STORE_OWNER':
        return <StoreOwnerDashboard />;
      case 'USER':
        return <UserDashboard />;
      default:
        return <div>Loading...</div>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Welcome back, {user?.name}!
        </h1>
        <p className="text-gray-600">Here's what's happening today.</p>
      </div>
      
      {renderDashboard()}
    </div>
  );
};