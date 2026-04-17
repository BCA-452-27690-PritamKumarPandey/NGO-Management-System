import React, { useEffect, useState, useCallback, useMemo } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../utils/apiBase';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Mail,
    MailOpen,
    Bell,
    CheckCircle,
    RefreshCw,
    Filter,
    X,
    ChevronRight,
    ExternalLink
} from 'lucide-react';

export default function Messages() {
    const [loading, setLoading] = useState(true);
    const [messages, setMessages] = useState([]);
    const [filter, setFilter] = useState('all'); // 'all', 'unread', 'read'
    const [error, setError] = useState(null);
    const [selectedMessage, setSelectedMessage] = useState(null);
    const [refreshing, setRefreshing] = useState(false);
    const [bulkAction, setBulkAction] = useState(false);
    const [selectedIds, setSelectedIds] = useState(new Set());

    // Memoized axios instance with interceptors
    const api = useMemo(() => {
        const instance = axios.create({
            baseURL: `${API_BASE_URL}/api`,
            timeout: 10000,
        });

        instance.interceptors.request.use((cfg) => {
            const u = JSON.parse(localStorage.getItem('user') || 'null');
            if (u?.token) cfg.headers.Authorization = `Bearer ${u.token}`;
            return cfg;
        });

        instance.interceptors.response.use(
            (response) => response,
            (error) => {
                if (error.code === 'ERR_NETWORK' || error.response?.status === 401) {
                    // Handle unauthorized access
                    window.location.href = '/login';
                }
                return Promise.reject(error);
            }
        );

        return instance;
    }, []);

    // Fetch messages with error handling
    const fetchMessages = useCallback(async (showLoading = true) => {
        try {
            if (showLoading) setLoading(true);
            setRefreshing(true);
            setError(null);

            const res = await api.get('/notifications');
            const sortedMessages = (res.data || [])
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
            setMessages(sortedMessages);
        } catch (err) {
            const errorMessage = err.response?.data?.message || err.message;
            setError(errorMessage);

            if (err.code === 'ERR_NETWORK') {
                setError('Unable to connect to server. Please check your internet connection.');
            } else if (err.response?.status === 401) {
                setError('Session expired. Please login again.');
                window.location.href = '/login';
            } else if (err.response?.status === 403) {
                setError('Access denied. You don\'t have permission to view messages.');
            } else if (err.response?.status === 404) {
                setError('No messages found.');
            } else {
                setError('Failed to load messages: ' + errorMessage);
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [api]);

    useEffect(() => {
        fetchMessages();
    }, [fetchMessages]);

    // Mark single message as read
    const markRead = async (id) => {
        try {
            await api.patch(`/notifications/${id}/read`);
            setMessages(prev => prev.map(m =>
                m._id === id ? { ...m, read: true } : m
            ));
            setSelectedIds(prev => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        } catch (err) {
            // Mark read failed
        }
    };

    // Mark all messages as read
    const markAllRead = async () => {
        try {
            await api.patch('/notifications/markAllRead');
            setMessages(prev => prev.map(m => ({ ...m, read: true })));
            setSelectedIds(new Set());
        } catch (err) {
            // Mark all failed
        }
    };

    // Delete selected messages
    const deleteSelected = async () => {
        if (selectedIds.size === 0) return;

        try {
            await api.post('/notifications/delete', { ids: Array.from(selectedIds) });
            setMessages(prev => prev.filter(m => !selectedIds.has(m._id)));
            setSelectedIds(new Set());
            setBulkAction(false);
        } catch (err) {
            // Delete failed
        }
    };

    // Mark selected as read
    const markSelectedRead = async () => {
        if (selectedIds.size === 0) return;

        try {
            await api.post('/notifications/markRead', { ids: Array.from(selectedIds) });
            setMessages(prev => prev.map(m =>
                selectedIds.has(m._id) ? { ...m, read: true } : m
            ));
            setSelectedIds(new Set());
            setBulkAction(false);
        } catch (err) {
            console.error('Mark selected failed', err);
        }
    };

    // Toggle message selection
    const toggleSelectMessage = (id) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    // Test function to create sample notifications
    const createTestNotification = async () => {
        try {
            console.log('Creating test notification...');
            await api.post('/notifications/test');
            console.log('Test notification created successfully');
            fetchMessages(); // Refresh messages
        } catch (err) {
            console.error('Failed to create test notification:', err);
            setError('Failed to create test notification');
        }
    };

    // Filter messages
    const filteredMessages = useMemo(() => {
        if (filter === 'all') return messages;
        if (filter === 'unread') return messages.filter(m => !m.read);
        if (filter === 'read') return messages.filter(m => m.read);
        return messages;
    }, [messages, filter]);

    // Statistics
    const stats = useMemo(() => {
        const total = messages.length;
        const unread = messages.filter(m => !m.read).length;
        const read = total - unread;
        return { total, unread, read };
    }, [messages]);

    // Format date with relative time
    const formatDate = (dateString) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffInHours = (now - date) / (1000 * 60 * 60);

        if (diffInHours < 1) {
            return 'Just now';
        } else if (diffInHours < 24) {
            return `${Math.floor(diffInHours)}h ago`;
        } else if (diffInHours < 168) {
            return `${Math.floor(diffInHours / 24)}d ago`;
        }
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Message categories with icons and colors
    const getMessageType = (message) => {
        if (message.type) return message.type;
        if (message.title?.toLowerCase().includes('alert')) return 'alert';
        if (message.title?.toLowerCase().includes('welcome')) return 'info';
        return 'default';
    };

    const typeConfig = {
        alert: {
            icon: Bell,
            label: 'Alert',
            bgColor: 'bg-red-100',
            textColor: 'text-red-700',
            badgeColor: 'bg-red-100 text-red-700'
        },
        info: {
            icon: Mail,
            label: 'Info',
            bgColor: 'bg-blue-100',
            textColor: 'text-blue-700',
            badgeColor: 'bg-blue-100 text-blue-700'
        },
        default: {
            icon: MailOpen,
            label: 'Message',
            bgColor: 'bg-gray-100',
            textColor: 'text-gray-700',
            badgeColor: 'bg-gray-100 text-gray-700'
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 px-4">
            <div className="max-w-6xl mx-auto">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                                <Bell className="h-8 w-8 text-emerald-600" />
                                Notifications
                            </h1>
                            <p className="text-gray-600 mt-2">Stay updated with your latest messages</p>
                        </div>

                        <div className="flex items-center gap-3">
                            {bulkAction && selectedIds.size > 0 && (
                                <>
                                    <button
                                        onClick={markSelectedRead}
                                        className="px-4 py-2 bg-emerald-100 text-emerald-700 rounded-lg hover:bg-emerald-200 transition-colors flex items-center gap-2"
                                    >
                                        <CheckCircle size={16} />
                                        Mark Read
                                    </button>
                                    <button
                                        onClick={deleteSelected}
                                        className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors flex items-center gap-2"
                                    >
                                        <X size={16} />
                                        Delete
                                    </button>
                                    <button
                                        onClick={() => setBulkAction(false)}
                                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                </>
                            )}

                            <button
                                onClick={() => setBulkAction(!bulkAction)}
                                className={`px-4 py-2 rounded-lg transition-colors ${bulkAction ? 'bg-gray-800 text-white' : 'bg-white text-gray-700 border hover:bg-gray-50'}`}
                            >
                                {bulkAction ? 'Done' : 'Select'}
                            </button>
                        </div>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                        <div className="bg-white rounded-xl p-4 shadow-sm border">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-600">Total Messages</p>
                                    <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                                </div>
                                <div className="p-3 bg-gray-100 rounded-lg">
                                    <Mail className="h-6 w-6 text-gray-600" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl p-4 shadow-sm border">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-600">Unread</p>
                                    <p className="text-2xl font-bold text-emerald-600">{stats.unread}</p>
                                </div>
                                <div className="p-3 bg-emerald-50 rounded-lg">
                                    <Bell className="h-6 w-6 text-emerald-600" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl p-4 shadow-sm border">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-600">Read</p>
                                    <p className="text-2xl font-bold text-blue-600">{stats.read}</p>
                                </div>
                                <div className="p-3 bg-blue-50 rounded-lg">
                                    <MailOpen className="h-6 w-6 text-blue-600" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Controls */}
                <div className="mb-6">
                    <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                        <div className="flex flex-wrap gap-3">
                            <button
                                onClick={() => setFilter('all')}
                                className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${filter === 'all' ? 'bg-gray-800 text-white' : 'bg-white text-gray-700 border hover:bg-gray-50'}`}
                            >
                                All Messages
                                <span className="bg-gray-200 text-gray-700 px-2 py-1 rounded text-xs">
                                    {stats.total}
                                </span>
                            </button>

                            <button
                                onClick={() => setFilter('unread')}
                                className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${filter === 'unread' ? 'bg-emerald-600 text-white' : 'bg-white text-gray-700 border hover:bg-gray-50'}`}
                            >
                                <Bell size={16} />
                                Unread
                                <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded text-xs">
                                    {stats.unread}
                                </span>
                            </button>

                            <button
                                onClick={() => setFilter('read')}
                                className={`px-4 py-2 rounded-lg transition-colors flex items-center gap-2 ${filter === 'read' ? 'bg-blue-600 text-white' : 'bg-white text-gray-700 border hover:bg-gray-50'}`}
                            >
                                <MailOpen size={16} />
                                Read
                                <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs">
                                    {stats.read}
                                </span>
                            </button>
                        </div>

                        <div className="flex items-center gap-3">
                            <button
                                onClick={() => fetchMessages(false)}
                                disabled={refreshing}
                                className="px-4 py-2 bg-white border rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2 disabled:opacity-50"
                            >
                                <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                                {refreshing ? 'Refreshing...' : 'Refresh'}
                            </button>

                            <button
                                onClick={createTestNotification}
                                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
                            >
                                <Bell size={16} />
                                Test Notification
                            </button>

                            <button
                                onClick={markAllRead}
                                disabled={stats.unread === 0}
                                className="px-4 py-2 bg-gradient-to-r from-emerald-600 to-emerald-500 text-white rounded-lg hover:from-emerald-700 hover:to-emerald-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm"
                            >
                                <CheckCircle size={16} />
                                Mark All Read
                            </button>
                        </div>
                    </div>
                </div>

                {/* Error Display */}
                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 text-red-700">
                                <span className="font-medium">Error:</span>
                                <span>{error}</span>
                            </div>
                            <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700">
                                <X size={20} />
                            </button>
                        </div>
                    </div>
                )}

                {/* Messages List */}
                {loading ? (
                    <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
                        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div>
                        <p className="mt-4 text-gray-600">Loading your messages...</p>
                    </div>
                ) : filteredMessages.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-sm border p-12 text-center">
                        <MailOpen className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="text-xl font-semibold text-gray-700 mb-2">No messages found</h3>
                        <p className="text-gray-500 mb-6">
                            {filter === 'unread'
                                ? "You're all caught up! No unread messages."
                                : "You don't have any messages yet."}
                        </p>
                        <button
                            onClick={fetchMessages}
                            className="px-6 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors inline-flex items-center gap-2"
                        >
                            <RefreshCw size={16} />
                            Refresh Messages
                        </button>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {filteredMessages.map((message) => {
                            const TypeIcon = typeConfig[getMessageType(message)].icon;
                            const typeStyle = typeConfig[getMessageType(message)];
                            const isSelected = selectedIds.has(message._id);

                            return (
                                <div
                                    key={message._id}
                                    className={`bg-white rounded-xl border transition-all duration-200 hover:shadow-md ${!message.read ? 'border-l-4 border-l-emerald-500' : ''
                                        } ${isSelected ? 'ring-2 ring-emerald-500 ring-offset-2' : ''}`}
                                    onClick={() => bulkAction && toggleSelectMessage(message._id)}
                                >
                                    <div className="p-5">
                                        <div className="flex items-start gap-4">
                                            {bulkAction && (
                                                <div className="mt-1">
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => toggleSelectMessage(message._id)}
                                                        className="h-5 w-5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                                                    />
                                                </div>
                                            )}

                                            <div className="flex-1">
                                                <div className="flex items-center justify-between mb-2">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`p-2 rounded-lg ${typeStyle.bgColor}`}>
                                                            <TypeIcon className={`w-5 h-5 ${typeStyle.textColor}`} />
                                                        </div>
                                                        <div>
                                                            <h4 className="font-semibold text-gray-900">{message.title}</h4>
                                                            <p className="text-sm text-gray-600">{typeStyle.label}</p>
                                                        </div>
                                                    </div>
                                                    <span className={`text-xs px-2 py-1 rounded-full ${typeStyle.badgeColor}`}>
                                                        {typeStyle.label}
                                                    </span>
                                                </div>

                                                {message.data && (
                                                    <a
                                                        href={message.data}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        View
                                                        <ExternalLink size={14} />
                                                    </a>
                                                )}

                                                <p className="text-gray-700 mb-4 whitespace-pre-line">
                                                    {message.message}
                                                </p>

                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2">
                                                        {message.category && (
                                                            <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs font-medium rounded">
                                                                {message.category}
                                                            </span>
                                                        )}
                                                        {message.priority && (
                                                            <span className={`px-2 py-1 text-xs font-medium rounded ${message.priority === 'high'
                                                                ? 'bg-red-100 text-red-700'
                                                                : message.priority === 'medium'
                                                                    ? 'bg-yellow-100 text-yellow-700'
                                                                    : 'bg-gray-100 text-gray-600'
                                                                }`}>
                                                                {message.priority}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {!message.read && !bulkAction && (
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                markRead(message._id);
                                                            }}
                                                            className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100 transition-colors flex items-center gap-2 text-sm"
                                                        >
                                                            <CheckCircle size={14} />
                                                            Mark as Read
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Footer Stats */}
                {!loading && messages.length > 0 && (
                    <div className="mt-8 pt-6 border-t border-gray-200">
                        <div className="flex flex-col sm:flex-row items-center justify-between text-sm text-gray-600">
                            <div>
                                Showing <span className="font-medium">{filteredMessages.length}</span> of{' '}
                                <span className="font-medium">{messages.length}</span> messages
                            </div>
                            <div className="flex items-center gap-6 mt-2 sm:mt-0">
                                <div className="flex items-center gap-2">
                                    <div className="h-2 w-2 bg-emerald-500 rounded-full"></div>
                                    <span>Unread: {stats.unread}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="h-2 w-2 bg-gray-400 rounded-full"></div>
                                    <span>Read: {stats.read}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}