// frontend/src/components/Dashboard/RecentActivity.tsx
import React from 'react';
import { User } from '../../types';
import { format } from 'date-fns';

interface RecentActivityProps {
  users: User[];
}

export const RecentActivity: React.FC<RecentActivityProps> = ({ users }) => {
  return (
    <div className="card p-6">
      <h3 className="text-lg font-medium text-gray-900 mb-4">Recent Signups</h3>
      <div className="flow-root">
        <ul className="-mb-8">
          {users.map((user, userIdx) => (
            <li key={user.id}>
              <div className="relative pb-8">
                {userIdx !== users.length - 1 ? (
                  <span
                    className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200"
                    aria-hidden="true"
                  />
                ) : null}
                <div className="relative flex space-x-3">
                  <div>
                    <span
                      className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${
                        user.role === 'ADMIN' 
                          ? 'bg-red-500' 
                          : user.role === 'STORE_OWNER' 
                          ? 'bg-orange-500' 
                          : 'bg-blue-500'
                      }`}
                    >
                      <span className="text-white text-sm font-medium">
                        {user.name.split(' ').map(n => n[0]).join('')}
                      </span>
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                    <div>
                      <p className="text-sm text-gray-700">
                        <span className="font-medium text-gray-900">{user.name}</span>
                        {' '}joined as{' '}
                        <span className="capitalize">{user.role.toLowerCase().replace('_', ' ')}</span>
                      </p>
                    </div>
                    <div className="whitespace-nowrap text-right text-sm text-gray-500">
                      {format(new Date(user.createdAt), 'MMM d')}
                    </div>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};