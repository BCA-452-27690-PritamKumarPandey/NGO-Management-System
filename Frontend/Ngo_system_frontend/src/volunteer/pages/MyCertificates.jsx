import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../utils/apiBase';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
    Search,
    Filter,
    Download,
    Share2,
    Calendar,
    Award,
    CheckCircle,
    Clock,
    AlertCircle,
    RefreshCw,
    Eye,
    FileText,
    Shield
} from 'lucide-react';

export default function MyCertificates() {
    const [certs, setCerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [sortBy, setSortBy] = useState('date');

    const buildCertificateShareUrl = (certificate) => {
        const uniqueId = certificate?.uniqueId;
        if (!uniqueId) return window.location.href;
        return `${window.location.origin}/certificates/verify?certificateId=${encodeURIComponent(uniqueId)}`;
    };

    const handleShareCertificate = async (certificate) => {
        const shareUrl = buildCertificateShareUrl(certificate);
        const shareText = `My certificate: ${certificate?.recipientName || 'Certificate'} (${certificate?.uniqueId || 'N/A'})`;

        try {
            if (navigator.share) {
                await navigator.share({
                    title: 'My Certificate',
                    text: shareText,
                    url: shareUrl,
                });
                toast.success('Certificate shared successfully');
                return;
            }

            await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
            toast.success('Certificate link copied to clipboard');
        } catch (error) {
            console.error('Share failed:', error);
            toast.error('Unable to share certificate');
        }
    };

    const fetchCertificates = async () => {
        try {
            setLoading(true);
            const stored = localStorage.getItem('user');
            if (!stored) return;

            const userData = JSON.parse(stored);
            setUser(userData);

            const res = await axios.get(`${API_BASE_URL}/api/certificates/mine`, {
                headers: { Authorization: `Bearer ${userData.token}` }
            });
            setCerts(res.data || []);
        } catch (error) {
            console.error('Error fetching certificates:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCertificates();
    }, []);

    // Get user initials for avatar
    const getUserInitials = (name) => {
        if (!name) return '?';
        return name
            .split(' ')
            .map(n => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    // Format date
    const formatDate = (dateString) => {
        if (!dateString) return '—';
        try {
            return format(new Date(dateString), 'MMM dd, yyyy');
        } catch {
            return dateString;
        }
    };

    // Get status color
    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case 'issued': return 'bg-emerald-100 text-emerald-800';
            case 'pending': return 'bg-amber-100 text-amber-800';
            case 'draft': return 'bg-gray-100 text-gray-800';
            case 'revoked': return 'bg-red-100 text-red-800';
            default: return 'bg-gray-100 text-gray-800';
        }
    };

    // Filter and sort certificates
    const filteredAndSortedCerts = certs
        .filter(cert => {
            const matchesSearch = searchTerm === '' ||
                cert.recipientName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                cert.uniqueId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                cert.role?.toLowerCase().includes(searchTerm.toLowerCase());

            const matchesFilter = filterStatus === 'all' || cert.status === filterStatus;

            return matchesSearch && matchesFilter;
        })
        .sort((a, b) => {
            switch (sortBy) {
                case 'date':
                    return new Date(b.issuedAt || 0) - new Date(a.issuedAt || 0);
                case 'name':
                    return (a.recipientName || '').localeCompare(b.recipientName || '');
                case 'status':
                    return (a.status || '').localeCompare(b.status || '');
                default:
                    return 0;
            }
        });

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-emerald-50 p-4 md:p-8">
            <div className="max-w-7xl mx-auto">
                {/* Header Section */}
                <div className="mb-8">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                        <div className="flex items-center gap-4">
                            <div className="relative">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center text-white font-bold text-xl shadow-lg">
                                    {user ? getUserInitials(user.name || user.email) : '?'}
                                </div>
                                <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3 h-3 text-white" viewBox="0 0 20 20" fill="currentColor">
                                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                </div>
                            </div>
                            <div>
                                <h1 className="text-2xl md:text-3xl font-bold text-gray-900">My Certificates</h1>
                                <p className="text-gray-600">View and manage all your achievement certificates</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-4">
                            <button
                                onClick={fetchCertificates}
                                className="px-4 py-2 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 active:scale-95 transition flex items-center gap-2"
                            >
                                <RefreshCw className="w-4 h-4 text-gray-600" />
                                Refresh
                            </button>
                        </div>
                    </div>

                    {/* Search and Filter Controls */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-8">
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="md:col-span-2">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                                    <input
                                        type="text"
                                        placeholder="Search certificates by name, ID, or role..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                                    />
                                </div>
                            </div>
                            <div>
                                <select
                                    value={filterStatus}
                                    onChange={(e) => setFilterStatus(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                                >
                                    <option value="all">All Status</option>
                                    <option value="issued">Issued</option>
                                    <option value="pending">Pending</option>
                                    <option value="draft">Draft</option>
                                    <option value="revoked">Revoked</option>
                                </select>
                            </div>
                            <div>
                                <select
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                                >
                                    <option value="date">Sort by Date</option>
                                    <option value="name">Sort by Name</option>
                                    <option value="status">Sort by Status</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
                        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Total Certificates</p>
                                    <p className="text-2xl font-bold text-gray-900">{filteredAndSortedCerts.length}</p>
                                </div>
                                <div className="p-3 bg-emerald-50 rounded-lg">
                                    <Award className="w-6 h-6 text-emerald-600" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Issued</p>
                                    <p className="text-2xl font-bold text-gray-900">
                                        {filteredAndSortedCerts.filter(c => c.status === 'issued').length}
                                    </p>
                                </div>
                                <div className="p-3 bg-blue-50 rounded-lg">
                                    <CheckCircle className="w-6 h-6 text-blue-600" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Pending</p>
                                    <p className="text-2xl font-bold text-gray-900">
                                        {filteredAndSortedCerts.filter(c => c.status === 'pending').length}
                                    </p>
                                </div>
                                <div className="p-3 bg-amber-50 rounded-lg">
                                    <Clock className="w-6 h-6 text-amber-600" />
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Latest</p>
                                    <p className="text-lg font-bold text-gray-900">
                                        {filteredAndSortedCerts.length > 0 ? formatDate(filteredAndSortedCerts[0].issuedAt) : '—'}
                                    </p>
                                </div>
                                <div className="p-3 bg-purple-50 rounded-lg">
                                    <Calendar className="w-6 h-6 text-purple-600" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Main Content */}
                <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
                    {/* Tabs */}
                    <div className="border-b border-gray-200">
                        <nav className="flex overflow-x-auto">
                            <button className="px-6 py-4 border-b-2 border-emerald-500 text-emerald-600 font-medium whitespace-nowrap">
                                All Certificates ({filteredAndSortedCerts.length})
                            </button>
                            <button className="px-6 py-4 text-gray-500 hover:text-gray-700 font-medium whitespace-nowrap">
                                Issued ({filteredAndSortedCerts.filter(c => c.status === 'issued').length})
                            </button>
                            <button className="px-6 py-4 text-gray-500 hover:text-gray-700 font-medium whitespace-nowrap">
                                Pending ({filteredAndSortedCerts.filter(c => c.status === 'pending').length})
                            </button>
                        </nav>
                    </div>

                    {/* Certificates List */}
                    <div className="p-6">
                        {loading ? (
                            <div className="flex flex-col items-center justify-center py-16">
                                <div className="w-12 h-12 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-4"></div>
                                <p className="text-gray-600">Loading your certificates...</p>
                            </div>
                        ) : certs.length === 0 ? (
                            <div className="text-center py-16">
                                <div className="w-24 h-24 mx-auto mb-6 bg-gray-100 rounded-full flex items-center justify-center">
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-12 h-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                </div>
                                <h3 className="text-xl font-semibold text-gray-900 mb-2">No Certificates Yet</h3>
                                <p className="text-gray-600 max-w-md mx-auto mb-6">
                                    You haven't received any certificates yet. Certificates will appear here once they are issued by administrators.
                                </p>
                                <button className="px-6 py-3 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition">
                                    Learn About Certifications
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                {filteredAndSortedCerts.map((certificate, index) => (
                                    <motion.div
                                        key={certificate._id}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: index * 0.1 }}
                                        className="group bg-gradient-to-br from-white to-gray-50 border border-gray-200 rounded-xl p-5 hover:border-emerald-200 hover:shadow-lg transition-all duration-300"
                                    >
                                        <div className="flex flex-col h-full">
                                            {/* Certificate Header */}
                                            <div className="flex items-start justify-between mb-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-100 to-blue-100 flex items-center justify-center">
                                                        <Award className="w-6 h-6 text-emerald-600" />
                                                    </div>
                                                    <div>
                                                        <h3 className="font-bold text-gray-900">{certificate.role || 'Certificate'}</h3>
                                                        <p className="text-sm text-gray-600">ID: {certificate.uniqueId}</p>
                                                    </div>
                                                </div>
                                                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(certificate.status)}`}>
                                                    {certificate.status || 'Unknown'}
                                                </span>
                                            </div>

                                            {/* Recipient Info */}
                                            <div className="mb-5 flex-1">
                                                <div className="flex items-center gap-3 mb-4">
                                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-500 to-blue-500 flex items-center justify-center text-white font-bold">
                                                        {getUserInitials(certificate.recipientName)}
                                                    </div>
                                                    <div>
                                                        <h4 className="font-semibold text-gray-900">{certificate.recipientName}</h4>
                                                        <p className="text-sm text-gray-600">{certificate.ngoName || 'Pritam Kumar Pandey'}</p>
                                                    </div>
                                                </div>

                                                {/* Congratulatory Message */}
                                                <div className="bg-emerald-50/50 border border-emerald-100 rounded-lg p-4 mb-4">
                                                    <p className="text-sm text-gray-700 italic">
                                                        "Congratulations on your achievement! Your dedication and hard work have been recognized with this certificate."
                                                    </p>
                                                </div>

                                                {/* Certificate Details */}
                                                <div className="grid grid-cols-2 gap-3 mb-4">
                                                    <div className="bg-gray-50 rounded-lg p-3">
                                                        <p className="text-xs text-gray-500">Issued</p>
                                                        <p className="text-sm font-medium text-gray-900">{formatDate(certificate.issuedAt)}</p>
                                                    </div>
                                                    <div className="bg-gray-50 rounded-lg p-3">
                                                        <p className="text-xs text-gray-500">Type</p>
                                                        <p className="text-sm font-medium text-gray-900">Achievement</p>
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Actions */}
                                            <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                                                <div className="flex items-center gap-2 text-sm text-gray-500">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                                    </svg>
                                                    Verified Certificate
                                                </div>
                                                <div className="flex gap-2">
                                                    {certificate.filePath ? (
                                                        <a
                                                            href={`${API_BASE_URL}${certificate.filePath}`}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            download={`certificate-${certificate.uniqueId || certificate._id}.pdf`}
                                                            className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 active:scale-95 transition flex items-center gap-2 group-hover:shadow-lg"
                                                        >
                                                            <Download className="w-4 h-4" />
                                                            Download
                                                        </a>
                                                    ) : (
                                                        <div className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg flex items-center gap-2">
                                                            <AlertCircle className="w-4 h-4" />
                                                            Pending Issue
                                                        </div>
                                                    )}
                                                    <button
                                                        onClick={() => handleShareCertificate(certificate)}
                                                        className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 active:scale-95 transition flex items-center gap-2"
                                                    >
                                                        <Share2 className="w-4 h-4" />
                                                        Share
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        )}

                        {/* Pagination (if needed) */}
                        {filteredAndSortedCerts.length > 0 && (
                            <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-200">
                                <div className="text-sm text-gray-600">
                                    Showing {filteredAndSortedCerts.length} of {filteredAndSortedCerts.length} certificates
                                </div>
                                <div className="flex gap-2">
                                    <button className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50">
                                        Previous
                                    </button>
                                    <button className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Certificate Preview Sidebar (Optional - could be expanded) */}
                <div className="mt-8 bg-white rounded-2xl shadow-xl p-6">
                    <h3 className="font-bold text-gray-900 mb-4">Certificate Verification</h3>
                    <p className="text-gray-600 mb-6">
                        All certificates are digitally signed and can be verified using their unique ID.
                        Share your certificates with employers and institutions.
                    </p>
                    <div className="flex gap-4">
                        <input
                            type="text"
                            placeholder="Enter Certificate ID to verify"
                            className="flex-1 border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                        />
                        <button className="px-6 py-3 bg-gray-900 text-white rounded-lg hover:bg-black transition flex items-center gap-2">
                            <Shield className="w-4 h-4" />
                            Verify
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}