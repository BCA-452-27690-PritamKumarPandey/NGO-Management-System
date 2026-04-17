import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { API_BASE_URL } from '../../utils/apiBase';
import { toast } from 'react-hot-toast';
import {
  BarChart3,
  TrendingUp,
  Users,
  DollarSign,
  Calendar,
  Activity,
  PieChart,
  Download,
  Filter
} from 'lucide-react';

const AnalyticsDashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [dashboardMetrics, setDashboardMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('30days');
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchAnalytics();
    fetchDashboardMetrics();
  }, [timeframe]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/api/analytics?timeframe=${timeframe}`);
      const data = await response.json();
      
      if (data.success) {
        setAnalytics(data.data);
      } else {
        toast.error('Failed to fetch analytics');
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
      toast.error('Error fetching analytics');
    } finally {
      setLoading(false);
    }
  };

  const fetchDashboardMetrics = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/analytics/dashboard`);
      const data = await response.json();
      
      if (data.success) {
        setDashboardMetrics(data.data);
      }
    } catch (error) {
      console.error('Error fetching dashboard metrics:', error);
    }
  };

  const exportData = async (format) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        toast.error('Please login to export data');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/api/analytics/export?format=${format}`, {
        headers: {
          'Authorization': `Bearer ${JSON.parse(token).token}`
        }
      });
      
      const data = await response.json();
      
      if (data.success) {
        const blob = new Blob([data.data], { 
          type: format === 'json' ? 'application/json' : 'text/csv' 
        });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `analytics_report_${new Date().toISOString().split('T')[0]}.${format}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        
        toast.success(`Analytics exported as ${format.toUpperCase()}`);
      } else {
        toast.error(data.message || 'Failed to export data');
      }
    } catch (error) {
      toast.error('Failed to export data');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Analytics Dashboard</h1>
          <p className="text-gray-600">Comprehensive insights into your NGO's performance</p>
        </div>

        {/* Quick Stats */}
        {dashboardMetrics && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-sm p-6 border border-gray-200"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Today's Donations</p>
                  <p className="text-2xl font-bold text-gray-900">{dashboardMetrics.today.donations}</p>
                  <p className="text-sm text-gray-500">${dashboardMetrics.today.amount.toFixed(2)}</p>
                </div>
                <DollarSign className="w-8 h-8 text-blue-600" />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-xl shadow-sm p-6 border border-gray-200"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Monthly Growth</p>
                  <p className="text-2xl font-bold text-gray-900">{dashboardMetrics.month.growth}%</p>
                  <p className="text-sm text-gray-500">{dashboardMetrics.month.donations} donations</p>
                </div>
                <TrendingUp className="w-8 h-8 text-green-600" />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="bg-white rounded-xl shadow-sm p-6 border border-gray-200"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Users</p>
                  <p className="text-2xl font-bold text-gray-900">{dashboardMetrics.users.active}</p>
                  <p className="text-sm text-gray-500">{dashboardMetrics.users.newThisMonth} new this month</p>
                </div>
                <Users className="w-8 h-8 text-purple-600" />
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="bg-white rounded-xl shadow-sm p-6 border border-gray-200"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Active Campaigns</p>
                  <p className="text-2xl font-bold text-gray-900">{dashboardMetrics.campaigns.active}</p>
                  <p className="text-sm text-gray-500">{dashboardMetrics.campaigns.emergency} emergency</p>
                </div>
                <Activity className="w-8 h-8 text-orange-600" />
              </div>
            </motion.div>
          </div>
        )}


        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Donation Trends */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-sm p-6 border border-gray-200"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-600" />
              Donation Trends
            </h3>
            <div className="h-64 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <BarChart3 className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                <p>Chart visualization will be implemented</p>
                <p className="text-sm">Showing data for selected timeframe</p>
              </div>
            </div>
          </motion.div>

          {/* User Growth */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-xl shadow-sm p-6 border border-gray-200"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-green-600" />
              User Growth
            </h3>
            <div className="h-64 flex items-center justify-center text-gray-500">
              <div className="text-center">
                <TrendingUp className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                <p>User growth chart</p>
                <p className="text-sm">New users by role over time</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Summary Stats */}
        {analytics?.summary && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-xl shadow-sm p-6 border border-gray-200"
          >
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Overall Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-600">{analytics.summary.totalDonations}</p>
                <p className="text-sm text-gray-600">Total Donations</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-green-600">${analytics.summary.totalAmount.toFixed(0)}</p>
                <p className="text-sm text-gray-600">Total Amount</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-purple-600">{analytics.summary.totalUsers}</p>
                <p className="text-sm text-gray-600">Total Users</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-orange-600">{analytics.summary.totalCampaigns}</p>
                <p className="text-sm text-gray-600">Campaigns</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-red-600">{analytics.summary.activeVolunteers}</p>
                <p className="text-sm text-gray-600">Active Volunteers</p>
              </div>
              <div className="text-center">
                <p className="text-2xl font-bold text-indigo-600">{analytics.summary.totalVolunteerNeeds}</p>
                <p className="text-sm text-gray-600">Volunteer Needs</p>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default AnalyticsDashboard;
