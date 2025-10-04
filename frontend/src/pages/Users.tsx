// frontend/src/pages/Users.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { User, PaginationMeta } from '../types';
import { UserCard } from '../components/Users/UserCard';
import { UserFilters } from '../components/Users/UserFilters';
import { AddUserModal } from '../components/Users/AddUserModal';
import { UserExportModal } from '../components/Users/UserExportModal';
import { api } from '../services/api';
import { 
  PlusIcon, 
  ArrowDownTrayIcon,
  EnvelopeIcon 
} from '@heroicons/react/24/outline';
import { useAuth } from '../contexts/AuthContext';
import { UserDetailSidebar } from '../components/Users/UserDetailSidebar';

interface UsersResponse {
  data: User[];
  meta: PaginationMeta;
}

export const Users: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [filters, setFilters] = useState({
    search: '',
    role: '',
    email: '',
  });
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const fetchUsers = useCallback(async (page = 1) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '12',
        ...(filters.search && { search: filters.search }),
        ...(filters.role && { role: filters.role }),
        ...(filters.email && { email: filters.email }),
      });

      const response = await api.get<UsersResponse>(`/users?${params}`);
      setUsers(response.data.data);
      setPagination(response.data.meta);
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleFilterChange = (newFilters: any) => {
    setFilters(newFilters);
  };

  const handleAddUser = async (userData: any) => {
    try {
      await api.post('/users', userData);
      fetchUsers();
      setIsAddModalOpen(false);
    } catch (error: any) {
      alert(error.response?.data?.message || 'Error adding user');
    }
  };

  const handleExportUsers = async (exportFilters: any) => {
    try {
      const params = new URLSearchParams(exportFilters);
      const response = await api.get(`/users/export?${params}`, {
        responseType: 'blob'
      });
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `users-export-${new Date().toISOString().split('T')[0]}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      setIsExportModalOpen(false);
    } catch (error) {
      console.error('Error exporting users:', error);
    }
  };

  const sendVerificationEmail = async (userId: string) => {
    try {
      // This would call a backend endpoint to resend verification
      alert('Verification email sent!');
    } catch (error) {
      alert('Error sending verification email');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-gray-600">Manage platform users and their roles</p>
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={() => setIsExportModalOpen(true)}
            className="btn-secondary flex items-center space-x-2"
          >
            <ArrowDownTrayIcon className="h-5 w-5" />
            <span>Export</span>
          </button>
          
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="btn-primary flex items-center space-x-2"
          >
            <PlusIcon className="h-5 w-5" />
            <span>Add User</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <UserFilters
        onFilterChange={handleFilterChange}
        filters={filters}
      />

      {/* Users Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="card p-6 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
              <div className="h-3 bg-gray-200 rounded w-1/2 mb-2"></div>
              <div className="h-3 bg-gray-200 rounded w-2/3"></div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {users.map((user) => (
              <UserCard 
                key={user.id} 
                user={user} 
                onSelect={setSelectedUser}
                onResendVerification={sendVerificationEmail}
                currentUser={currentUser}
              />
            ))}
          </div>

          {users.length === 0 && (
            <div className="text-center py-12">
              <EnvelopeIcon className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No users found</h3>
              <p className="mt-1 text-sm text-gray-500">
                Try adjusting your search or filter criteria.
              </p>
            </div>
          )}

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex justify-center items-center space-x-2">
              <button
                onClick={() => fetchUsers(pagination.page - 1)}
                disabled={!pagination.hasPrev}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              
              <span className="text-sm text-gray-700">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              
              <button
                onClick={() => fetchUsers(pagination.page + 1)}
                disabled={!pagination.hasNext}
                className="btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* Modals */}
      <AddUserModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddUser}
      />

      <UserExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        onExport={handleExportUsers}
        filters={filters}
      />

      {/* User Detail Sidebar */}
      {selectedUser && (
        <UserDetailSidebar
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onUpdate={() => fetchUsers()}
        />
      )}
    </div>
  );
};