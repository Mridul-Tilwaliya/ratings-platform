// frontend/src/components/Dashboard/AdminDashboard.tsx
import React, { useState, useEffect } from 'react';
import { StatsCard } from './StatsCard';
import { 
  UserGroupIcon, 
  BuildingStorefrontIcon, 
  StarIcon,
  ChartBarIcon 
} from '@heroicons/react/24/outline';
import { DashboardChart } from './DashboardChart';
import { RecentActivity } from './RecentActivity';
import { api } from '../../services/api';

interface DashboardStats {
  totalUsers: number;
  totalStores: number;
  totalRatings: number;
  recentUsers: any[];
  topRatedStores: any[];
  userDistribution: {
    ADMIN: number;
    STORE_OWNER: number;
    USER: number;
  };
}

export const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const response = await api.get('/users/dashboard');
      setStats(response.data.data);
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (!stats) {
    return <div>Error loading dashboard</div>;
  }

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Users"
          value={stats.totalUsers}
          icon={UserGroupIcon}
          description="Total registered users"
          trend={{ value: 12, isPositive: true }}
        />
        <StatsCard
          title="Total Stores"
          value={stats.totalStores}
          icon={BuildingStorefrontIcon}
          description="Total active stores"
          trend={{ value: 8, isPositive: true }}
        />
        <StatsCard
          title="Total Ratings"
          value={stats.totalRatings}
          icon={StarIcon}
          description="Overall ratings received"
          trend={{ value: 15, isPositive: true }}
        />
        <StatsCard
          title="Avg Rating"
          value="4.2"
          icon={ChartBarIcon}
          description="Average rating across all stores"
          trend={{ value: 3, isPositive: true }}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">User Distribution</h3>
          <DashboardChart
            data={{
              labels: ['Admins', 'Store Owners', 'Users'],
              datasets: [
                {
                  data: [
                    stats.userDistribution.ADMIN,
                    stats.userDistribution.STORE_OWNER,
                    stats.userDistribution.USER
                  ],
                  backgroundColor: [
                    'rgba(249, 115, 22, 0.8)',
                    'rgba(251, 191, 36, 0.8)',
                    'rgba(156, 163, 175, 0.8)'
                  ],
                }
              ]
            }}
            type="doughnut"
          />
        </div>

        <div className="card p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Rating Distribution</h3>
          <DashboardChart
            data={{
              labels: ['1 Star', '2 Stars', '3 Stars', '4 Stars', '5 Stars'],
              datasets: [
                {
                  label: 'Ratings',
                  data: [12, 19, 35, 42, 89], // This would come from API
                  backgroundColor: 'rgba(249, 115, 22, 0.6)',
                }
              ]
            }}
            type="bar"
          />
        </div>
      </div>

      {/* Recent Activity & Top Stores */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentActivity users={stats.recentUsers} />
        
        <div className="card p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Top Rated Stores</h3>
          <div className="space-y-4">
            {stats.topRatedStores.slice(0, 5).map((store, index) => (
              <div key={store.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  <span className="flex items-center justify-center w-8 h-8 bg-primary-100 text-primary-800 rounded-full text-sm font-medium">
                    {index + 1}
                  </span>
                  <div>
                    <p className="font-medium text-gray-900">{store.name}</p>
                    <p className="text-sm text-gray-500">{store.address}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <StarIcon className="h-4 w-4 text-yellow-400" />
                  <span className="font-medium text-gray-900">{store.averageRating}</span>
                  <span className="text-sm text-gray-500">({store.ratings?.length || 0})</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};