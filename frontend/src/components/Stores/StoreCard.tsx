// frontend/src/components/Stores/StoreCard.tsx
import React, { useState } from 'react';
import { Store } from '../../types';
import { RatingStars } from './RatingStars';
import { RatingModal } from './RatingModal';
import { useAuth } from '../../contexts/AuthContext';
import { BuildingStorefrontIcon, MapPinIcon, EnvelopeIcon } from '@heroicons/react/24/outline';

interface StoreCardProps {
  store: Store;
}

export const StoreCard: React.FC<StoreCardProps> = ({ store }) => {
  const { user } = useAuth();
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [userRating, setUserRating] = useState<number | null>(null);

  const canRate = user?.role === 'USER';
  const userExistingRating = store.ratings?.find(r => r.user.id === user?.id);

  const handleRatingSubmit = async (rating: number, comment?: string) => {
    try {
      // This would call the API to submit the rating
      console.log('Submitting rating:', { rating, comment, storeId: store.id });
      setUserRating(rating);
      setIsRatingModalOpen(false);
    } catch (error) {
      console.error('Error submitting rating:', error);
    }
  };

  return (
    <>
      <div className="card p-6 hover:shadow-lg transition-all duration-200">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-r from-primary-500 to-secondary-500 rounded-lg p-2">
              <BuildingStorefrontIcon className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-900 text-lg">{store.name}</h3>
              <RatingStars 
                rating={store.averageRating || 0} 
                size="sm" 
              />
            </div>
          </div>
          
          <span className="badge badge-primary">
            {store.totalRatings || 0} ratings
          </span>
        </div>

        <div className="space-y-2 mb-4">
          <div className="flex items-center text-sm text-gray-600">
            <MapPinIcon className="h-4 w-4 mr-2" />
            <span className="truncate">{store.address}</span>
          </div>
          
          <div className="flex items-center text-sm text-gray-600">
            <EnvelopeIcon className="h-4 w-4 mr-2" />
            <span>{store.email}</span>
          </div>
        </div>

        {/* Store Owners */}
        {store.owners && store.owners.length > 0 && (
          <div className="mb-4">
            <p className="text-sm text-gray-500 mb-1">Owners:</p>
            <div className="flex flex-wrap gap-1">
              {store.owners.slice(0, 3).map(owner => (
                <span key={owner.id} className="badge badge-secondary text-xs">
                  {owner.name}
                </span>
              ))}
              {store.owners.length > 3 && (
                <span className="badge badge-secondary text-xs">
                  +{store.owners.length - 3} more
                </span>
              )}
            </div>
          </div>
        )}

        {/* Rating Section for Users */}
        {canRate && (
          <div className="border-t pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Your Rating:</p>
                <RatingStars 
                  rating={userExistingRating?.rating || userRating || 0} 
                  size="sm" 
                />
              </div>
              
              <button
                onClick={() => setIsRatingModalOpen(true)}
                className="btn-primary text-sm py-1 px-3"
              >
                {userExistingRating || userRating ? 'Update' : 'Rate'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Rating Modal */}
      {canRate && (
        <RatingModal
          isOpen={isRatingModalOpen}
          onClose={() => setIsRatingModalOpen(false)}
          onSubmit={handleRatingSubmit}
          store={store}
          existingRating={userExistingRating}
        />
      )}
    </>
  );
};