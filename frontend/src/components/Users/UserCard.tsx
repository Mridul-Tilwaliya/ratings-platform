// frontend/src/components/Users/UserCard.tsx
import React from 'react';
import { User } from '../../types';
import { 
  EnvelopeIcon, 
  MapPinIcon, 
  CheckBadgeIcon,
  XCircleIcon,
  UserIcon 
} from '@heroicons/react/24/outline';

interface UserCardProps {
  user: User;
  onSelect: (user: User) => void;
  onResendVerification: (userId: string) => void;
  currentUser: User | null;
}

export const UserCard: React.FC<UserCardProps> = ({ 
  user, 
  onSelect, 
  onResendVerification,
  currentUser 
}) => {
  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'ADMIN': return 'bg-red-100 text-red-800';
      case 'STORE_OWNER': return 'bg-orange-100 text-orange-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  const canEdit = currentUser?.role === 'ADMIN';
  const isCurrentUser = currentUser?.id === user.id;

  return (
    <div 
      className="card p-6 hover:shadow-lg transition-all duration-200 cursor-pointer"
      onClick={() => onSelect(user)}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="bg-gradient-to-r from-primary-500 to-secondary-500 rounded-lg p-2">
            <UserIcon className="h-6 w-6 text-white" />
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{user.name}</h3>
            <div className="flex items-center space-x-2 mt-1">
              <span className={`badge ${getRoleBadgeColor(user.role)}`}>
                {user.role.replace('_', ' ')}
              </span>
              {user.emailVerified ? (
                <CheckBadgeIcon className="h-4 w-4 text-green-500" title="Verified" />
              ) : (
                <XCircleIcon className="h-4 w-4 text-red-500" title="Not Verified" />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center text-sm text-gray-600">
          <EnvelopeIcon className="h-4 w-4 mr-2" />
          <span className="truncate">{user.email}</span>
        </div>
        
        {user.address && (
          <div className="flex items-center text-sm text-gray-600">
            <MapPinIcon className="h-4 w-4 mr-2" />
            <span className="truncate">{user.address}</span>
          </div>
        )}
      </div>

      <div className="flex justify-between items-center pt-4 border-t border-gray-200">
        <span className="text-sm text-gray-500">
          Joined {new Date(user.createdAt).toLocaleDateString()}
        </span>
        
        {canEdit && !user.emailVerified && !isCurrentUser && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onResendVerification(user.id);
            }}
            className="text-sm text-primary-600 hover:text-primary-500 font-medium"
          >
            Resend Verification
          </button>
        )}
      </div>
    </div>
  );
};