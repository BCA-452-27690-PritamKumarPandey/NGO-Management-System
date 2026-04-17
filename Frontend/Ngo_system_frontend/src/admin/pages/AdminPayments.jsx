import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../utils/apiBase';

export default function AdminPayments() {
    const [transactions, setTransactions] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [processingRefundId, setProcessingRefundId] = useState(null);
    const [statusFilter, setStatusFilter] = useState('all');
    const [methodFilter, setMethodFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');

    const apiBase = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_API_BASE_URL) || API_BASE_URL;

    const getAuthHeaders = () => {
        try {
            const stored = localStorage.getItem('user');
            const parsed = stored ? JSON.parse(stored) : null;
            const token = parsed?.token || null;
            return token ? { headers: { Authorization: `Bearer ${token}` } } : { headers: {} };
        } catch {
            return { headers: {} };
        }
    };

    const fetchData = async () => {
        try {
            setLoading(true);
            const authCfg = getAuthHeaders();
            const [txRes, stRes] = await Promise.all([
                axios.get(`${apiBase}/api/payments/transactions`, authCfg),
                axios.get(`${apiBase}/api/payments/statistics`, authCfg),
            ]);
            setTransactions(txRes.data?.data?.transactions || []);
            setStats(stRes.data?.data?.overall || null);
        } catch (err) {
            const status = err?.response?.status;
            const message = err?.response?.data?.message || err.message;
            console.error('AdminPayments fetch error', status, message);
            if (status === 401 || status === 403) {
                setError('You must be logged in as an admin to view payments.');
            } else {
                setError(message || 'Failed to load payments');
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleRefund = async (transactionId) => {
        if (!confirm('Are you sure you want to process a refund for this transaction?')) return;
        
        try {
            setProcessingRefundId(transactionId);
            const response = await axios.post(
                `${apiBase}/api/payments/refund/${transactionId}`,
                {},
                getAuthHeaders()
            );
            
            if (response.data?.success) {
                // Refresh data
                fetchData();
            } else {
                setError(response.data?.message || 'Refund failed');
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Refund request failed');
        } finally {
            setProcessingRefundId(null);
        }
    };

    const filteredTransactions = transactions.filter(tx => {
        const matchesStatus = statusFilter === 'all' || tx.status === statusFilter;
        const matchesMethod = methodFilter === 'all' || tx.paymentMethod === methodFilter;
        const matchesSearch = searchQuery === '' || 
            tx.donorName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            tx.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            tx.transactionId?.toLowerCase().includes(searchQuery.toLowerCase());
        
        return matchesStatus && matchesMethod && matchesSearch;
    });

    const getStatusColor = (status) => {
        switch (status) {
            case 'completed': return 'bg-green-100 text-green-800';
            case 'pending': return 'bg-yellow-100 text-yellow-800';
            case 'failed': return 'bg-red-100 text-red-800';
            case 'refunded': return 'bg-gray-100 text-gray-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    const getMethodIcon = (method) => {
        switch (method) {
            case 'stripe': return '💳';
            case 'paypal': return '💰';
            case 'bank': return '🏦';
            default: return '💵';
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="text-center">
                    <div className="text-red-600 text-xl mb-4">⚠️</div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Error</h2>
                    <p className="text-gray-600">{error}</p>
                    <button 
                        onClick={fetchData}
                        className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 p-4 md:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">Payment Management</h1>
                    <p className="text-gray-600">Manage and monitor all payment transactions</p>
                </div>

                {/* Stats Overview */}
                {stats && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6 mb-8">
                        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-600">Total Revenue</p>
                                    <p className="text-2xl font-bold text-gray-900">${stats.totalRevenue?.toFixed(2) || '0.00'}</p>
                                    <p className="text-sm text-gray-500">All time</p>
                                </div>
                                <div className="w-8 h-8 text-green-500">💰</div>
                            </div>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-600">Total Transactions</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.totalTransactions || 0}</p>
                                    <p className="text-sm text-gray-500">All time</p>
                                </div>
                                <div className="w-8 h-8 text-blue-500">📊</div>
                            </div>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-600">Success Rate</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.successRate?.toFixed(1) || '0.0'}%</p>
                                    <p className="text-sm text-gray-500">Last 30 days</p>
                                </div>
                                <div className="w-8 h-8 text-purple-500">✅</div>
                            </div>
                        </div>
                        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-600">Refunds</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.totalRefunds || 0}</p>
                                    <p className="text-sm text-gray-500">All time</p>
                                </div>
                                <div className="w-8 h-8 text-red-500">↩️</div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Filters */}
                <div className="bg-white rounded-xl shadow-sm p-4 md:p-6 border border-gray-200 mb-6">
                    <div className="flex flex-col md:flex-row gap-4">
                        <div className="flex-1">
                            <input
                                type="text"
                                placeholder="Search transactions..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                            />
                        </div>
                        <select
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                            <option value="all">All Status</option>
                            <option value="completed">Completed</option>
                            <option value="pending">Pending</option>
                            <option value="failed">Failed</option>
                            <option value="refunded">Refunded</option>
                        </select>
                        <select
                            value={methodFilter}
                            onChange={(e) => setMethodFilter(e.target.value)}
                            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        >
                            <option value="all">All Methods</option>
                            <option value="stripe">Stripe</option>
                            <option value="paypal">PayPal</option>
                            <option value="bank">Bank Transfer</option>
                        </select>
                    </div>
                </div>

                {/* Transactions Table */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-200">
                    <div className="p-4 md:p-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Transactions</h2>
                        
                        {filteredTransactions.length === 0 ? (
                            <div className="text-center py-8">
                                <div className="text-gray-400 text-4xl mb-4">📭</div>
                                <h3 className="text-xl font-semibold text-gray-900 mb-2">No transactions found</h3>
                                <p className="text-gray-600">
                                    {searchQuery || statusFilter !== 'all' || methodFilter !== 'all' 
                                        ? 'Try adjusting your filters' 
                                        : 'No transactions have been made yet'}
                                </p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Transaction ID</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Donor</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Method</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {filteredTransactions.map((transaction) => (
                                            <tr key={transaction._id} className="hover:bg-gray-50">
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    {transaction.transactionId || 'N/A'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div>
                                                        <div className="text-sm font-medium text-gray-900">{transaction.donorName || 'Anonymous'}</div>
                                                        <div className="text-sm text-gray-500">{transaction.email || 'N/A'}</div>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    ${transaction.amount?.toFixed(2) || '0.00'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                    <span className="mr-2">{getMethodIcon(transaction.paymentMethod)}</span>
                                                    {transaction.paymentMethod || 'N/A'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(transaction.status)}`}>
                                                        {transaction.status || 'Unknown'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {new Date(transaction.createdAt).toLocaleDateString()}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                    {transaction.status === 'completed' && (
                                                        <button
                                                            onClick={() => handleRefund(transaction._id)}
                                                            disabled={processingRefundId === transaction._id}
                                                            className="text-red-600 hover:text-red-900 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                                                        >
                                                            {processingRefundId === transaction._id ? 'Processing...' : 'Refund'}
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
