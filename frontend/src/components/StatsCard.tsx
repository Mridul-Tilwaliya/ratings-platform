import React from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  description: string;
}

export const StatsCard: React.FC<StatsCardProps> = ({ title, value, icon: Icon, description }) => {
  return (
    <div className="bg-white shadow rounded-lg p-4 sm:p-6 xl:p-8">
      <div className="flex items-center">
        <div className="flex-shrink-0">
          <Icon className="h-6 w-6 text-gray-400" aria-hidden="true" />
        </div>
        <div className="ml-5 w-0 flex-1">
          <dt className="text-sm font-medium text-gray-500 truncate">{title}</dt>
          <dd className="flex items-baseline">
            <div className="text-2xl font-semibold text-gray-900">{value}</div>
            <div className="ml-2 flex items-baseline text-sm font-semibold text-green-600">
              {description}
            </div>
          </dd>
        </div>
      </div>
    </div>
  );
};