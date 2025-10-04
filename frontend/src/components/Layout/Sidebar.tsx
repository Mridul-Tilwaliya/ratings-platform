import React from 'react';

export const Sidebar: React.FC = () => {
  return (
    <aside className="w-64 bg-white shadow-md p-4">
      {/* Sidebar content goes here */}
      <nav>
        <ul>
          <li><a href="#" className="block py-2.5 px-4 rounded transition duration-200 hover:bg-gray-100">Dashboard</a></li>
          <li><a href="#" className="block py-2.5 px-4 rounded transition duration-200 hover:bg-gray-100">Stores</a></li>
          <li><a href="#" className="block py-2.5 px-4 rounded transition duration-200 hover:bg-gray-100">Ratings</a></li>
          <li><a href="#" className="block py-2.5 px-4 rounded transition duration-200 hover:bg-gray-100">Users</a></li>
        </ul>
      </nav>
    </aside>
  );
};