// frontend/src/components/Dashboard/StoreOwnerDashboard.tsx
import React, { useState, useEffect } from 'react';
import { StatsCard } from './StatsCard';
import { RatingStars } from '../Stores/RatingStars';
import { api } from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { 
  UserGroupIcon, 
  StarIcon,
  ChartBarIcon,
  BuildingStorefrontIcon,
  MapPinIcon,
  EnvelopeIcon,
  CalendarIcon
} from '@heroicons/react/24/outline';

interface StoreOwnerStats {
  totalStores: number;
  totalRatings: number;
  averageRating: number;
  stores: StoreSummary[];
}

interface StoreSummary {
  id: string;
  name: string;
  email: string;
  address: string;
  averageRating: number;
  totalRatings: number;
  ownerSince: string;
  recentRating?: string;
}

interface StoreRating {
  id: string;
  rating: number;
  comment?: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    address?: string;
  };
}

export const StoreOwnerDashboard: React.FC = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<StoreOwnerStats | null>(null);
  const [selectedStore, setSelectedStore] = useState<StoreSummary | null>(null);
  const [storeRatings, setStoreRatings] = useState<StoreRating[]>([]);
  const [ratingsLoading, setRatingsLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStoreOwnerData();
  }, []);

  useEffect(() => {
    if (selectedStore) {
      fetchStoreRatings(selectedStore.id);
    }
  }, [selectedStore]);

  const fetchStoreOwnerData = async () => {
    try {
      setError(null);
      const response = await api.get('/stores/store-owner/my-stores');
      const stores: StoreSummary[] = response.data;
      
      const totalRatings = stores.reduce((sum, store) => sum + store.totalRatings, 0);
      const avgRating = stores.length > 0 
        ? stores.reduce((sum, store) => sum + store.averageRating, 0) / stores.length 
        : 0;

      setStats({
        totalStores: stores.length,
        totalRatings,
        averageRating: Number(avgRating.toFixed(1)),
        stores
      });
      
      // Auto-select first store if available
      if (stores.length > 0) {
        setSelectedStore(stores[0]);
      }
    } catch (error: any) {
      console.error('Error fetching store owner data:', error);
      setError(error.response?.data?.message || 'Failed to load store data');
    } finally {
      setLoading(false);
    }
  };

  const fetchStoreRatings = async (storeId: string) => {
    try {
      setRatingsLoading(true);
      const response = await api.get(`/stores/store-owner/${storeId}/ratings?limit=50`);
      setStoreRatings(response.data.data);
    } catch (error: any) {
      console.error('Error fetching store ratings:', error);
      setError('Failed to load ratings data');
    } finally {
      setRatingsLoading(false);
    }
  };

  const calculateRatingDistribution = () => {
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    storeRatings.forEach(rating => {
      if (rating.rating >= 1 && rating.rating <= 5) {
        distribution[rating.rating as keyof typeof distribution]++;
      }
    });
    return distribution;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 max-w-md mx-auto">
          <div className="text-red-600 font-medium">Error Loading Dashboard</div>
          <div className="text-red-500 text-sm mt-1">{error}</div>
          <button
            onClick={fetchStoreOwnerData}
            className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-12">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 max-w-md mx-auto">
          <div className="text-yellow-800">No store data available</div>
          <div className="text-yellow-700 text-sm mt-1">
            You haven't been assigned to any stores yet.
          </div>
        </div>
      </div>
    );
  }

  const ratingDistribution = calculateRatingDistribution();
  const totalRatings = storeRatings.length;

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-primary-500 to-secondary-500 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold">Welcome back, {user?.name}!</h1>
        <p className="opacity-90 mt-1">Here's how your stores are performing</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="My Stores"
          value={stats.totalStores}
          icon={BuildingStorefrontIcon}
          description="Total stores you own"
        />
        <StatsCard
          title="Total Ratings"
          value={stats.totalRatings}
          icon={UserGroupIcon}
          description="Across all stores"
        />
        <StatsCard
          title="Average Rating"
          value={stats.averageRating}
          icon={StarIcon}
          description="Overall performance"
        />
        <StatsCard
          title="Active Stores"
          value={stats.stores.filter(s => s.totalRatings > 0).length}
          icon={ChartBarIcon}
          description="With customer ratings"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Stores List - Left Sidebar */}
        <div className="xl:col-span-1">
          <div className="card p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">My Stores</h3>
            <div className="space-y-3">
              {stats.stores.map((store) => (
                <div 
                  key={store.id}
                  className={`p-4 border rounded-lg cursor-pointer transition-all ${
                    selectedStore?.id === store.id
                      ? 'border-primary-500 bg-primary-50 shadow-sm'
                      : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
                  }`}
                  onClick={() => setSelectedStore(store)}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-gray-900 truncate">{store.name}</h4>
                      <div className="flex items-center mt-1 text-sm text-gray-500">
                        <MapPinIcon className="h-3 w-3 mr-1" />
                        <span className="truncate">{store.address}</span>
                      </div>
                    </div>
                    <div className="text-right ml-3 flex-shrink-0">
                      <RatingStars rating={store.averageRating} size="sm" />
                      <p className="text-xs text-gray-500 mt-1">{store.totalRatings} ratings</p>
                    </div>
                  </div>
                  <div className="flex items-center mt-2 text-xs text-gray-400">
                    <CalendarIcon className="h-3 w-3 mr-1" />
                    Owner since {new Date(store.ownerSince).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Ratings and Analytics - Main Content */}
        <div className="xl:col-span-2 space-y-6">
          {/* Users Who Rated This Store */}
          <div className="card p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                {selectedStore ? `Customers Who Rated ${selectedStore.name}` : 'Select a Store'}
              </h3>
              {selectedStore && (
                <span className="badge badge-primary">
                  {storeRatings.length} rating{storeRatings.length !== 1 ? 's' : ''}
                </span>
              )}
            </div>

            <UserRatingsList 
              ratings={storeRatings} 
              loading={ratingsLoading}
              store={selectedStore}
            />
          </div>

          {/* Rating Analytics */}
          {selectedStore && (
            <div className="card p-6">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Rating Analytics</h3>
              <RatingDistribution 
                distribution={ratingDistribution} 
                totalRatings={totalRatings}
                storeName={selectedStore.name}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// User Ratings List Component
interface UserRatingsListProps {
  ratings: StoreRating[];
  loading: boolean;
  store: StoreSummary | null;
}

const UserRatingsList: React.FC<UserRatingsListProps> = ({ ratings, loading, store }) => {
  if (!store) {
    return (
      <div className="text-center py-8">
        <BuildingStorefrontIcon className="mx-auto h-12 w-12 text-gray-400" />
        <p className="text-gray-500 mt-2">Please select a store to view customer ratings</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="animate-pulse p-4 border border-gray-200 rounded-lg">
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
            <div className="h-3 bg-gray-200 rounded w-1/3"></div>
          </div>
        ))}
      </div>
    );
  }

  if (ratings.length === 0) {
    return (
      <div className="text-center py-8">
        <StarIcon className="mx-auto h-12 w-12 text-gray-400" />
        <p className="text-gray-500 mt-2">No ratings yet for this store</p>
        <p className="text-sm text-gray-400 mt-1">Customer ratings will appear here</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-h-96 overflow-y-auto">
      {ratings.map((rating) => (
        <div key={rating.id} className="p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors">
          <div className="flex justify-between items-start mb-3">
            <div className="flex-1">
              <div className="flex items-center space-x-3">
                <div className="bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full w-8 h-8 flex items-center justify-center">
                  <span className="text-white text-sm font-medium">
                    {rating.user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                  </span>
                </div>
                <div>
                  <h4 className="font-medium text-gray-900">{rating.user.name}</h4>
                  <div className="flex items-center text-sm text-gray-500 mt-1">
                    <EnvelopeIcon className="h-3 w-3 mr-1" />
                    <span>{rating.user.email}</span>
                  </div>
                </div>
              </div>
              {rating.user.address && (
                <div className="flex items-center text-sm text-gray-600 mt-2">
                  <MapPinIcon className="h-3 w-3 mr-1" />
                  <span>{rating.user.address}</span>
                </div>
              )}
            </div>
            <div className="text-right ml-4">
              <RatingStars rating={rating.rating} />
              <div className="flex items-center text-xs text-gray-500 mt-1">
                <CalendarIcon className="h-3 w-3 mr-1" />
                {new Date(rating.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>
          
          {rating.comment && (
            <div className="bg-gray-50 p-3 rounded-lg mt-2">
              <p className="text-sm text-gray-700">"{rating.comment}"</p>
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

// Rating Distribution Component
interface RatingDistributionProps {
  distribution: { [key: number]: number };
  totalRatings: number;
  storeName: string;
}

const RatingDistribution: React.FC<RatingDistributionProps> = ({ distribution, totalRatings, storeName }) => {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-5 gap-4">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = distribution[star as keyof typeof distribution];
          const percentage = totalRatings > 0 ? (count / totalRatings) * 100 : 0;
          
          return (
            <div key={star} className="text-center">
              <div className="flex items-center justify-center space-x-1 mb-2">
                <span className="text-sm font-medium text-gray-900">{star}</span>
                <StarIcon className="h-4 w-4 text-yellow-400" />
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-gradient-to-r from-primary-500 to-secondary-500 h-2 rounded-full transition-all duration-500" 
                  style={{ width: `${percentage}%` }}
                ></div>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {count} ({percentage.toFixed(0)}%)
              </p>
            </div>
          );
        })}
      </div>
      
      {totalRatings > 0 && (
        <div className="bg-primary-50 border border-primary-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-primary-800 font-medium">Overall Rating: </span>
              <span className="text-primary-600">
                {(
                  (5 * distribution[5] + 4 * distribution[4] + 3 * distribution[3] + 2 * distribution[2] + distribution[1]) 
                  / totalRatings
                ).toFixed(1)} out of 5
              </span>
            </div>
            <div className="text-primary-600 text-sm">
              Based on {totalRatings} customer rating{totalRatings !== 1 ? 's' : ''}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};