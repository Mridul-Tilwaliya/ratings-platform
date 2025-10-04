// frontend/src/components/Dashboard/UserDashboard.tsx
import React, { useState, useEffect } from 'react';
import { StatsCard } from '../../components/Dashboard/StatsCard';
import { RatingStars } from '../Stores/RatingStars';
import { api } from '../../services/api';
import { 
  BuildingStorefrontIcon, 
  StarIcon,
  ClockIcon 
} from '@heroicons/react/24/outline';

interface UserDashboardData {
  totalRatings: number;
  averageRating: number;
  recentRatings: any[];
  recommendedStores: any[];
}

export const UserDashboard: React.FC = () => {
  const [data, setData] = useState<UserDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      // This would call a user-specific dashboard endpoint
      const ratingsResponse = await api.get('/ratings/my-ratings');
      const storesResponse = await api.get('/stores?limit=6');
      
      setData({
        totalRatings: ratingsResponse.data.data.length,
        averageRating: 4.2, // This would be calculated
        recentRatings: ratingsResponse.data.data.slice(0, 5),
        recommendedStores: storesResponse.data.data.slice(0, 4)
      });
    } catch (error) {
      console.error('Error fetching user data:', error);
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

  if (!data) {
    return <div>Error loading dashboard</div>;
  }

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatsCard
          title="My Ratings"
          value={data.totalRatings}
          icon={StarIcon}
          description="Total ratings you've submitted"
        />
        <StatsCard
          title="Average Rating"
          value={data.averageRating.toFixed(1)}
          icon={ClockIcon}
          description="Your average rating across all stores"
        />
        <StatsCard
          title="Stores Rated"
          value={data.totalRatings}
          icon={BuildingStorefrontIcon}
          description="Number of unique stores you've rated"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Ratings */}
        <div className="card p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">My Recent Ratings</h3>
          <div className="space-y-4">
            {data.recentRatings.map((rating) => (
              <div key={rating.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{rating.store.name}</p>
                  <p className="text-sm text-gray-500">{rating.store.address}</p>
                  {rating.comment && (
                    <p className="text-sm text-gray-700 mt-1">"{rating.comment}"</p>
                  )}
                </div>
                <div className="text-right">
                  <RatingStars rating={rating.rating} />
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(rating.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
            
            {data.recentRatings.length === 0 && (
              <p className="text-gray-500 text-center py-4">You haven't rated any stores yet</p>
            )}
          </div>
        </div>

        {/* Recommended Stores */}
        <div className="card p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Recommended Stores</h3>
          <div className="space-y-4">
            {data.recommendedStores.map((store) => (
              <div key={store.id} className="flex justify-between items-center p-3 border border-gray-200 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{store.name}</p>
                  <p className="text-sm text-gray-500">{store.address}</p>
                </div>
                <div className="text-right">
                  <RatingStars rating={store.averageRating || 0} />
                  <p className="text-xs text-gray-500 mt-1">
                    {store.totalRatings || 0} ratings
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};