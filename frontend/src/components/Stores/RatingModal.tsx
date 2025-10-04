// frontend/src/components/Stores/RatingModal.tsx
import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { XMarkIcon, StarIcon as StarOutlineIcon } from '@heroicons/react/24/outline';
import { StarIcon as StarSolidIcon } from '@heroicons/react/24/solid';

interface RatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (rating: number, comment?: string) => Promise<void>;
  store: any;
  existingRating?: any;
}

interface RatingFormData {
  comment: string;
}

export const RatingModal: React.FC<RatingModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  store,
  existingRating
}) => {
  const [selectedRating, setSelectedRating] = useState<number>(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { register, handleSubmit, reset, setValue, watch } = useForm<RatingFormData>({
    defaultValues: {
      comment: ''
    }
  });

  const comment = watch('comment');

  // Initialize form with existing rating data
  useEffect(() => {
    if (existingRating) {
      setSelectedRating(existingRating.rating);
      setValue('comment', existingRating.comment || '');
    } else {
      setSelectedRating(0);
      setValue('comment', '');
    }
  }, [existingRating, setValue, isOpen]);

  const handleFormSubmit = async (data: RatingFormData) => {
    if (selectedRating === 0) return;
    
    setIsSubmitting(true);
    try {
      await onSubmit(selectedRating, data.comment.trim() || undefined);
      handleClose();
    } catch (error) {
      console.error('Error submitting rating:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    reset();
    setSelectedRating(0);
    onClose();
  };

  const handleRatingClick = (rating: number) => {
    setSelectedRating(rating);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {existingRating ? 'Update Your Rating' : 'Rate This Store'}
            </h2>
            <p className="text-sm text-gray-500 mt-1">Share your experience with {store?.name}</p>
          </div>
          <button 
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors rounded-full p-1 hover:bg-gray-100"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="p-6">
          {/* Store Info */}
          {store && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <h3 className="font-medium text-gray-900">{store.name}</h3>
              <p className="text-sm text-gray-600 mt-1">{store.address}</p>
            </div>
          )}

          {/* Rating Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-4">
              How would you rate your experience? *
            </label>
            <div className="flex justify-center space-x-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => handleRatingClick(star)}
                  className={`p-2 transition-all duration-200 ${
                    selectedRating >= star 
                      ? 'transform scale-110' 
                      : 'hover:scale-105'
                  }`}
                  disabled={isSubmitting}
                >
                  {selectedRating >= star ? (
                    <StarSolidIcon className="h-10 w-10 text-yellow-400" />
                  ) : (
                    <StarOutlineIcon className="h-10 w-10 text-gray-300 hover:text-yellow-300" />
                  )}
                </button>
              ))}
            </div>
            <div className="text-center mt-3">
              <span className="text-sm font-medium text-gray-700">
                {selectedRating === 0 ? 'Select a rating' : `${selectedRating} out of 5 stars`}
              </span>
              {selectedRating > 0 && (
                <div className="mt-1">
                  <span className="text-xs text-gray-500">
                    {selectedRating === 5 && 'Excellent ⭐️'}
                    {selectedRating === 4 && 'Very Good 👍'}
                    {selectedRating === 3 && 'Good 👌'}
                    {selectedRating === 2 && 'Fair 🤔'}
                    {selectedRating === 1 && 'Poor ❌'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Comment Section */}
          <div className="mb-6">
            <label htmlFor="comment" className="block text-sm font-medium text-gray-700 mb-2">
              Share your experience (optional)
            </label>
            <textarea
              {...register('comment', {
                maxLength: {
                  value: 500,
                  message: 'Comment cannot exceed 500 characters'
                }
              })}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              placeholder="What did you like or dislike about this store? How was the service?..."
              disabled={isSubmitting}
              maxLength={500}
            />
            <div className="flex justify-between mt-1">
              <span className="text-xs text-gray-500">
                {comment?.length || 0}/500 characters
              </span>
              {comment && comment.length > 450 && (
                <span className="text-xs text-amber-600">
                  {500 - (comment?.length || 0)} characters left
                </span>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || selectedRating === 0}
              className="px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-primary-500 to-secondary-500 rounded-lg hover:from-primary-600 hover:to-secondary-600 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 transform hover:scale-105"
            >
              {isSubmitting ? (
                <span className="flex items-center">
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  {existingRating ? 'Updating...' : 'Submitting...'}
                </span>
              ) : (
                existingRating ? 'Update Rating' : 'Submit Rating'
              )}
            </button>
          </div>

          {/* Required Rating Notice */}
          {selectedRating === 0 && (
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-800 text-center">
                ⭐ Please select a rating before submitting
              </p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};