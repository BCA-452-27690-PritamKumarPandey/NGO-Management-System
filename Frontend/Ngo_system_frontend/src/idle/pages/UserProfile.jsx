import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { API_BASE_URL } from '../../utils/apiBase';
import toast, { Toaster } from "react-hot-toast";
import {
    Camera,
    Save,
    Lock,
    User,
    Mail,
    Phone,
    MapPin,
    TrendingUp,
    Gift,
    Target,
    Award,
    CheckCircle,
    Loader2,
    Shield,
    Bell,
    Calendar,
    Star,
    Heart,
    Users,
    Clock
} from "lucide-react";

export default function UserProfile() {
    const [user, setUser] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("user")) || {};
        } catch {
            return {};
        }
    });

    const [form, setForm] = useState({
        name: user.name || "",
        email: user.email || "",
        phone: user.phone || "",
        location: user.location || "",
    });
    const [photoPreview, setPhotoPreview] = useState(user.profilePhoto || user.photo || null);
    const [selectedFile, setSelectedFile] = useState(null);
    const [isSaving, setIsSaving] = useState(false);
    const [activity, setActivity] = useState(null);
    const [donations, setDonations] = useState([]);
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [historyQuery, setHistoryQuery] = useState("");
    const [historyStatus, setHistoryStatus] = useState("all");
    const [historyPage, setHistoryPage] = useState(1);
    const historyPageSize = 6;
    const [isLoading, setIsLoading] = useState(true);
    const [notifications, setNotifications] = useState(0);
    const [notificationsList, setNotificationsList] = useState([]);
    const [showNotifications, setShowNotifications] = useState(false);
    const [notificationsLoading, setNotificationsLoading] = useState(false);
    const [prefs, setPrefs] = useState({ inApp: true });
    const [lastLogin, setLastLogin] = useState("2 hours ago");
    const [profileErrors, setProfileErrors] = useState({ phone: "" });
    const [passwordErrors, setPasswordErrors] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
    const [newPasswordDraft, setNewPasswordDraft] = useState("");



    const api = useMemo(() => {
        const instance = axios.create({ baseURL: `${API_BASE_URL}/api` });
        instance.interceptors.request.use((cfg) => {
            const u = JSON.parse(localStorage.getItem("user") || "null");
            if (u?.token) cfg.headers.Authorization = `Bearer ${u.token}`;
            return cfg;
        });
        return instance;
    }, []);

    const fetchNotifications = async () => {
        try {
            setNotificationsLoading(true);
            const nres = await api.get('/notifications');
            const nots = Array.isArray(nres.data) ? nres.data : [];
            setNotificationsList(nots);
            const unread = nots.filter(n => !n.read).length;
            setNotifications(unread);
        } catch (e) {
            // ignore notification fetch failures for profile view
        } finally {
            setNotificationsLoading(false);
        }
    };

    useEffect(() => {
        // fetch latest profile from server and activity
        (async () => {
            setIsLoading(true);
            try {
                const res = await api.get('/auth/me');
                const serverUser = res.data;
                const merged = { ...user, ...serverUser };
                setUser(merged);
                setForm({
                    name: serverUser.name || merged.name || '',
                    email: serverUser.email || merged.email || '',
                    phone: serverUser.phone || merged.phone || '',
                    location: serverUser.location || merged.location || '',
                });
                setPhotoPreview(serverUser.profilePhoto || merged.profilePhoto || merged.photo || null);
                localStorage.setItem('user', JSON.stringify({
                    ...JSON.parse(localStorage.getItem('user') || '{}'),
                    name: merged.name,
                    id: merged._id,
                    profilePhoto: serverUser.profilePhoto || merged.profilePhoto || null,
                }));
            } catch (err) {
                // ignore - maybe not logged in
            }
            await fetchActivity();
            await fetchNotifications();
            // fetch notification preferences
            try {
                const pres = await api.get('/notifications/preferences');
                setPrefs(pres.data || prefs);
            } catch (e) {
                // ignore
            }
            setIsLoading(false);
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function fetchActivity() {
        const role = (user.role || "").toLowerCase();
        try {
            if (role === "donor") {
                const res = await api.get("/donations/my");
                const donations = res.data || [];
                setDonations(donations);
                const total = donations.length;
                // active campaigns: unique campaignIds where campaign endDate is null or future
                const campaignIds = new Set();
                let activeCampaigns = 0;
                donations.forEach((d) => {
                    if (d.campaignId) {
                        const c = d.campaignId;
                        const id = c._id || c;
                        if (!campaignIds.has(id)) {
                            campaignIds.add(id);
                            const end = c.endDate ? new Date(c.endDate) : null;
                            if (!end || end >= new Date()) activeCampaigns++;
                        }
                    }
                });
                setActivity({ totalDonations: total, activeCampaigns });
            } else if (role === "volunteer") {
                const res = await api.get("/volunteers/assigned");
                const assigned = res.data || [];
                setDonations(assigned);
                const completed = assigned.filter((a) => a.status === "completed").length;
                // fetch volunteer record for points
                const vol = await api.get("/volunteers/me");
                const points = vol.data?.points || 0;
                setActivity({ completedTasks: completed, points });
            }
        } catch (err) {
            console.error("Activity fetch error:", err?.response?.data || err.message);
        }
    }

    function handleChange(e) {
        const { name, value } = e.target;
        if (name === "phone") {
            const digitsOnly = value.replace(/\D/g, "").slice(0, 10);
            setForm((s) => ({ ...s, [name]: digitsOnly }));
            setProfileErrors((prev) => ({
                ...prev,
                phone: digitsOnly.length === 0 || digitsOnly.length === 10 ? "" : "Phone number must be exactly 10 digits",
            }));
            return;
        }
        setForm((s) => ({ ...s, [name]: value }));
    }

    function handlePhoto(e) {
        const file = e.target.files?.[0];
        if (!file) return;
        setSelectedFile(file);
        const reader = new FileReader();
        reader.onload = () => {
            setPhotoPreview(reader.result);
        };
        reader.readAsDataURL(file);
    }

    async function handleSave(e) {
        e.preventDefault();

        const role = (user.role || "").toLowerCase();
        if (role !== "admin") {
            const digitsOnly = String(form.phone || "").replace(/\D/g, "");
            if (!/^\d{10}$/.test(digitsOnly)) {
                setProfileErrors((prev) => ({ ...prev, phone: "Phone number must be exactly 10 digits" }));
                toast.error('Phone number must be exactly 10 digits');
                return;
            }
            if (digitsOnly !== form.phone) {
                setForm((s) => ({ ...s, phone: digitsOnly }));
            }
        }

        setIsSaving(true);
        try {
            // upload photo first if selected
            let updatedUser = { ...user };
            if (selectedFile) {
                const fd = new FormData();
                fd.append('photo', selectedFile);
                const pres = await api.post('/auth/photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
                updatedUser = pres.data.user || updatedUser;
                setPhotoPreview(updatedUser.profilePhoto || photoPreview);
            }

            // update profile fields
            const payload = { name: form.name, phone: form.phone, location: form.location };
            const res = await api.put('/auth/update', payload);
            updatedUser = res.data.user || updatedUser;
            setUser(updatedUser);
            // update localStorage to keep token+role intact
            const stored = JSON.parse(localStorage.getItem('user') || '{}');
            localStorage.setItem('user', JSON.stringify({ ...stored, name: updatedUser.name, id: updatedUser._id, profilePhoto: updatedUser.profilePhoto }));
            toast.success('Profile updated successfully');
        } catch (err) {
            toast.error('Failed to save profile');
        } finally {
            setIsSaving(false);
        }
    }

    async function handleChangePassword(e) {
        e.preventDefault();
        const current = String(e.target.currentPassword.value || "").trim();
        const pass = String(e.target.newPassword.value || "");
        const confirm = String(e.target.confirmPassword.value || "");

        const nextErrors = { currentPassword: "", newPassword: "", confirmPassword: "" };

        if (!current) {
            nextErrors.currentPassword = "Current password is required";
        }

        if (!pass) {
            nextErrors.newPassword = "New password is required";
        } else if (pass.length < 8) {
            nextErrors.newPassword = "New password must be at least 8 characters";
        } else if (!/[a-z]/.test(pass)) {
            nextErrors.newPassword = "Include at least one lowercase letter";
        } else if (!/[A-Z]/.test(pass)) {
            nextErrors.newPassword = "Include at least one uppercase letter";
        } else if (!/\d/.test(pass)) {
            nextErrors.newPassword = "Include at least one number";
        } else if (!/[^A-Za-z0-9]/.test(pass)) {
            nextErrors.newPassword = "Include at least one special character";
        } else if (pass === current) {
            nextErrors.newPassword = "New password must be different from current password";
        }

        if (!confirm) {
            nextErrors.confirmPassword = "Please confirm your new password";
        } else if (pass !== confirm) {
            nextErrors.confirmPassword = "Passwords do not match";
        }

        if (nextErrors.currentPassword || nextErrors.newPassword || nextErrors.confirmPassword) {
            setPasswordErrors(nextErrors);
            toast.error(nextErrors.currentPassword || nextErrors.newPassword || nextErrors.confirmPassword);
            return;
        }

        try {
            await api.post('/auth/change-password', { currentPassword: current, newPassword: pass });
            toast.success('Password changed successfully');
            setPasswordErrors({ currentPassword: "", newPassword: "", confirmPassword: "" });
            setNewPasswordDraft("");
            e.target.reset();
        } catch (err) {
            console.error('Change password error', err?.response?.data || err.message);
            toast.error(err?.response?.data?.message || 'Failed to change password');
        }
    }

    const passwordStrength = useMemo(() => {
        const p = newPasswordDraft;
        if (!p) {
            return { label: 'Not set', width: '0%', color: 'bg-gray-300', text: 'text-gray-500' };
        }

        let score = 0;
        if (p.length >= 8) score += 1;
        if (/[a-z]/.test(p)) score += 1;
        if (/[A-Z]/.test(p)) score += 1;
        if (/\d/.test(p)) score += 1;
        if (/[^A-Za-z0-9]/.test(p)) score += 1;

        if (score <= 2) return { label: 'Weak', width: '35%', color: 'bg-red-500', text: 'text-red-600' };
        if (score <= 4) return { label: 'Medium', width: '65%', color: 'bg-amber-500', text: 'text-amber-600' };
        return { label: 'Strong', width: '100%', color: 'bg-emerald-500', text: 'text-emerald-600' };
    }, [newPasswordDraft]);

    const handleNotificationClick = async () => {
        const next = !showNotifications;
        setShowNotifications(next);
        if (next) {
            await fetchNotifications();
        }
    };

    const markAllNotificationsRead = async () => {
        try {
            await api.patch('/notifications/markAllRead');
            const updated = notificationsList.map((n) => ({ ...n, read: true }));
            setNotificationsList(updated);
            setNotifications(0);
        } catch (e) {
            console.error('Mark all read failed', e);
        }
    };

    const isNotificationsEnabledRole = ['donor', 'volunteer', 'admin'].includes((user.role || '').toLowerCase());

    return (
        <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-cyan-50 p-4 md:p-6">
            <Toaster position="top-right" />

            <div className="relative max-w-7xl mx-auto">
                <div className="absolute -top-4 -left-4 w-24 h-24 bg-emerald-200 rounded-full opacity-20"></div>
                <div className="absolute -bottom-4 -right-4 w-32 h-32 bg-cyan-200 rounded-full opacity-20"></div>

                <div className="relative z-10">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900 bg-gradient-to-r from-emerald-600 to-cyan-600 bg-clip-text text-transparent">
                                Profile Dashboard
                            </h1>
                            <p className="text-gray-600 mt-2">Manage your account and track your impact</p>
                        </div>

                        <div className="flex items-center space-x-4">
                            {isNotificationsEnabledRole && (
                                <>
                                    <button
                                        onClick={handleNotificationClick}
                                        className="relative p-3 bg-white rounded-xl shadow-md hover:shadow-lg transition-all duration-300 border border-emerald-100 group"
                                    >
                                        <Bell className="w-5 h-5 text-emerald-600 group-hover:scale-110 transition-transform" />
                                        {notifications > 0 && (
                                            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-red-500 text-white text-xs rounded-full flex items-center justify-center animate-pulse">
                                                {notifications > 99 ? '99+' : notifications}
                                            </span>
                                        )}
                                    </button>
                                    {showNotifications && (
                                        <div className="absolute right-0 mt-14 w-96 bg-white rounded-xl shadow-lg border border-emerald-100 z-50">
                                            <div className="p-3 border-b">
                                                <div className="flex items-center justify-between">
                                                    <div className="font-semibold flex items-center gap-2">
                                                        <Bell className="w-4 h-4 text-emerald-600" />
                                                        Notifications
                                                    </div>
                                                    <div className="text-xs text-slate-500">{notificationsList.filter(n => !n.read).length} new</div>
                                                </div>
                                            </div>
                                            <div className="max-h-64 overflow-y-auto">
                                                {notificationsLoading && (
                                                    <div className="p-4 text-sm text-slate-500 flex items-center gap-2">
                                                        <Bell className="w-4 h-4 text-emerald-500" />
                                                        Loading notifications...
                                                    </div>
                                                )}
                                                {!notificationsLoading && notificationsList.length === 0 && (
                                                    <div className="p-4 text-sm text-slate-500 flex items-center gap-2">
                                                        <Bell className="w-4 h-4 text-emerald-500" />
                                                        No notifications
                                                    </div>
                                                )}
                                                {!notificationsLoading && notificationsList.map((n) => (
                                                    <div key={n._id} className={`p-3 hover:bg-emerald-50/60 border-b ${n.read ? 'opacity-70' : ''}`}>
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="flex items-start gap-2">
                                                                <Bell className="w-4 h-4 text-emerald-600 mt-0.5" />
                                                                <div>
                                                                    <div className="font-medium text-sm">{n.title}</div>
                                                                    <div className="text-xs text-slate-600">{n.message}</div>
                                                                </div>
                                                            </div>
                                                            <div className="text-xs text-slate-400 whitespace-nowrap">{new Date(n.createdAt).toLocaleString()}</div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                            <div className="p-2 flex items-center justify-center gap-2 text-xs text-slate-500 border-t">
                                                <button onClick={markAllNotificationsRead} className="px-3 py-1 rounded hover:bg-emerald-50">Mark all read</button>
                                                <button onClick={() => setShowNotifications(false)} className="px-3 py-1 rounded hover:bg-slate-50">Close</button>
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}

                            <div className="bg-white rounded-xl shadow-md p-3 border border-emerald-100">
                                <div className="flex items-center gap-2">
                                    <Clock className="w-4 h-4 text-emerald-600" />
                                    <span className="text-sm text-gray-600">Last login: {lastLogin}</span>
                                </div>
                            </div>
                            {['donor', 'volunteer'].includes((user.role || '').toLowerCase()) && (
                                <button onClick={() => setShowHistoryModal(true)} className="ml-3 px-4 py-2 bg-white border border-emerald-100 rounded-xl text-emerald-700 hover:shadow-md">View History</button>
                            )}
                        </div>
                    </div>

                    {/* Quick Stats Bar */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-emerald-100 shadow-sm">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Account Status</p>
                                    <div className="flex items-center mt-1">
                                        <div className="w-2 h-2 bg-emerald-500 rounded-full mr-2"></div>
                                        <p className="font-semibold text-gray-900">Active</p>
                                    </div>
                                </div>
                                <Shield className="w-8 h-8 text-emerald-500" />
                            </div>
                        </div>

                        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-emerald-100 shadow-sm">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Member Since</p>
                                    <p className="font-semibold text-gray-900 mt-1">
                                        {new Date(user.createdAt || Date.now()).toLocaleDateString('en-US', {
                                            month: 'short',
                                            year: 'numeric'
                                        })}
                                    </p>
                                </div>
                                <Calendar className="w-8 h-8 text-cyan-500" />
                            </div>
                        </div>

                        <div className="bg-white/80 backdrop-blur-sm rounded-xl p-4 border border-emerald-100 shadow-sm">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm text-gray-500">Account Type</p>
                                    <div className="flex items-center mt-1 gap-2">
                                        <div className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded-md text-xs font-medium">
                                            {user.role?.toUpperCase() || "USER"}
                                        </div>
                                        {user.role?.toLowerCase() === "donor" && (
                                            <Star className="w-4 h-4 text-amber-500" />
                                        )}
                                    </div>
                                </div>
                                <Users className="w-8 h-8 text-emerald-600" />
                            </div>
                        </div>
                    </div>

                    {/* History Modal */}
                    {showHistoryModal && (
                        <div className="fixed inset-0 z-50 flex items-center justify-center">
                            <div className="absolute inset-0 bg-black/40" onClick={() => setShowHistoryModal(false)} />
                            <div className="relative w-full max-w-4xl mx-auto bg-white rounded-2xl shadow-xl p-6 z-50 overflow-y-auto max-h-[80vh]">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="text-lg font-bold">Donation History</h3>
                                    <button onClick={() => setShowHistoryModal(false)} className="text-sm text-slate-600 px-3 py-2 rounded hover:bg-slate-50">Close</button>
                                </div>
                                <div className="space-y-4">
                                    {(!donations || donations.length === 0) ? (
                                        <div className="text-center text-sm text-slate-500">No donations found.</div>
                                    ) : (
                                        (() => {
                                            const q = (historyQuery || '').toLowerCase().trim();
                                            let list = donations.slice();
                                            if (historyStatus !== 'all') list = list.filter(x => x.status === historyStatus);
                                            if (q) {
                                                list = list.filter(x => {
                                                    return (x.type || '').toLowerCase().includes(q)
                                                        || (x.assignedTo?.userId?.name || x.assignedTo?.name || '').toLowerCase().includes(q)
                                                        || (x.assignedTo?.userId?.email || x.assignedTo?.email || '').toLowerCase().includes(q)
                                                        || (x._id || '').toLowerCase().includes(q);
                                                });
                                            }
                                            const total = list.length;
                                            const pages = Math.max(1, Math.ceil(total / historyPageSize));
                                            const page = Math.min(historyPage, pages);
                                            const start = (page - 1) * historyPageSize;
                                            const pageItems = list.slice(start, start + historyPageSize);
                                            return (
                                                <div>
                                                    <div className="flex items-center gap-3 mb-4">
                                                        <input value={historyQuery} onChange={(e) => { setHistoryQuery(e.target.value); setHistoryPage(1); }} placeholder="Search type, volunteer, email or id" className="flex-1 px-3 py-2 border rounded-lg" />
                                                        <select value={historyStatus} onChange={(e) => { setHistoryStatus(e.target.value); setHistoryPage(1); }} className="px-3 py-2 border rounded-lg">
                                                            <option value="all">All</option>
                                                            <option value="pending">Pending</option>
                                                            <option value="approved">Approved</option>
                                                            <option value="assigned">Assigned</option>
                                                            <option value="inProgress">In Progress</option>
                                                            <option value="completed">Completed</option>
                                                            <option value="verified">Verified</option>
                                                        </select>
                                                    </div>
                                                    {pageItems.map((d) => (
                                                        <div key={d._id} className="p-4 border rounded-lg">
                                                            <div className="flex items-start justify-between">
                                                                <div>
                                                                    <div className="text-sm text-slate-600">{d.type} • {d.quantity} {d.type === 'money' ? 'USD' : 'units'}</div>
                                                                    <div className="flex items-center gap-2">
                                                                        <div className="font-semibold text-slate-900">Status: {d.status}</div>
                                                                        {d.deleted && (
                                                                            <span className="text-xs bg-red-50 text-red-700 px-2 py-0.5 rounded-full border border-red-100">Deleted by admin</span>
                                                                        )}
                                                                    </div>
                                                                    <div className="text-xs text-slate-500">Created: {new Date(d.createdAt).toLocaleString()}</div>
                                                                </div>
                                                                <div className="text-right">
                                                                    <div className="text-sm font-medium">Volunteer</div>
                                                                    <div className="text-sm text-slate-700">{d.assignedTo?.userId?.name || d.assignedTo?.name || 'Unassigned'}</div>
                                                                    <div className="text-xs text-slate-500">{d.assignedTo?.userId?.phone || d.assignedTo?.phone || ''}</div>
                                                                    {d.deleted && d.deletedAt && (
                                                                        <div className="mt-1 text-xs text-red-600">Deleted on {new Date(d.deletedAt).toLocaleString()}</div>
                                                                    )}
                                                                    {(d.assignedTo?.userId?.email || d.assignedTo?.email) && (
                                                                        <div className="mt-1 text-xs">
                                                                            <a href={`/volunteer/${d.assignedTo?.userId?._id || d.assignedTo?._id}`} className="text-emerald-600 hover:underline">View Profile</a>
                                                                            <span className="mx-2">•</span>
                                                                            <a href={`mailto:${d.assignedTo?.userId?.email || d.assignedTo?.email}`} className="text-slate-600 hover:underline">{d.assignedTo?.userId?.email || d.assignedTo?.email}</a>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                            {d.completionProof && (
                                                                <div className="mt-3">
                                                                    <img src={d.completionProof} alt="proof" className="w-full h-40 object-contain rounded-lg border" />
                                                                </div>
                                                            )}
                                                            {d.deleted && (
                                                                <div className="mt-3 text-sm text-red-600">This donation was deleted by an admin but is retained here for historical record.</div>
                                                            )}
                                                        </div>
                                                    ))}
                                                    {/* Pagination controls */}
                                                    <div className="flex items-center justify-between mt-4">
                                                        <div className="text-sm text-slate-600">Showing {start + 1}-{Math.min(start + historyPageSize, total)} of {total}</div>
                                                        <div className="flex items-center gap-2">
                                                            <button disabled={page <= 1} onClick={() => setHistoryPage(p => Math.max(1, p - 1))} className="px-3 py-1 border rounded disabled:opacity-50">Prev</button>
                                                            <div className="text-sm">Page {page} / {pages}</div>
                                                            <button disabled={page >= pages} onClick={() => setHistoryPage(p => Math.min(pages, p + 1))} className="px-3 py-1 border rounded disabled:opacity-50">Next</button>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })()
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Left Column - Profile Card */}
                        <div className="lg:col-span-1 space-y-6">
                            {/* Profile Card */}
                            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-emerald-200 relative overflow-hidden">
                                <div className="absolute -top-10 -right-10 w-40 h-40 bg-gradient-to-br from-emerald-100 to-cyan-100 rounded-full opacity-50"></div>

                                <div className="relative z-10 flex flex-col items-center">
                                    <div className="relative mb-6">
                                        <div className="w-40 h-40 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 overflow-hidden border-8 border-white shadow-2xl relative">
                                            {photoPreview ? (
                                                <img
                                                    src={photoPreview}
                                                    alt="avatar"
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <span className="text-5xl font-bold text-white">
                                                        {(user.name || "").charAt(0).toUpperCase()}
                                                    </span>
                                                </div>
                                            )}
                                            <div className="absolute bottom-0 w-full bg-gradient-to-t from-black/30 to-transparent h-12"></div>
                                        </div>
                                        <label className="absolute bottom-4 right-4 bg-white p-3 rounded-full shadow-xl cursor-pointer hover:bg-emerald-50 transition-all duration-300 border-2 border-emerald-300 group">
                                            <Camera className="w-5 h-5 text-emerald-700 group-hover:scale-110 transition-transform" />
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handlePhoto}
                                                className="hidden"
                                            />
                                        </label>
                                    </div>

                                    <div className="text-center mb-6">
                                        <h2 className="text-2xl font-bold text-gray-900 mb-2">{form.name || "User"}</h2>
                                        <div className="inline-flex items-center gap-2 mt-2 px-4 py-2 rounded-full bg-gradient-to-r from-emerald-100 to-cyan-100 text-emerald-800 text-sm font-medium border border-emerald-300">
                                            <User className="w-4 h-4" />
                                            {user.role?.toLowerCase() || "User"} Account
                                        </div>
                                    </div>

                                    {/* Contact Info */}
                                    <div className="w-full space-y-3 mb-6">
                                        <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                                            <Mail className="w-5 h-5 text-emerald-600" />
                                            <span className="text-gray-700 truncate">{form.email}</span>
                                        </div>
                                        {form.phone && (
                                            <div className="flex items-center gap-3 p-3 bg-cyan-50 rounded-lg border border-cyan-200">
                                                <Phone className="w-5 h-5 text-cyan-600" />
                                                <span className="text-gray-700">{form.phone}</span>
                                            </div>
                                        )}
                                        {form.location && (
                                            <div className="flex items-center gap-3 p-3 bg-emerald-50 rounded-lg border border-emerald-200">
                                                <MapPin className="w-5 h-5 text-emerald-600" />
                                                <span className="text-gray-700 truncate">{form.location}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Activity Summary Card */}
                            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-emerald-200">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="p-3 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-xl">
                                        <TrendingUp className="w-6 h-6 text-white" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-semibold text-gray-900">Your Impact</h3>
                                        <p className="text-sm text-gray-500">Track your contributions</p>
                                    </div>
                                </div>

                                {activity ? (
                                    <div className="space-y-6">
                                        {user.role?.toLowerCase() === "donor" ? (
                                            <>
                                                <div className="p-4 bg-gradient-to-r from-emerald-50 to-white rounded-xl border border-emerald-200">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <div className="flex items-center gap-3">
                                                            <div className="p-2 bg-emerald-100 rounded-lg">
                                                                <Gift className="w-6 h-6 text-emerald-600" />
                                                            </div>
                                                            <div>
                                                                <p className="text-sm text-gray-500">Total Donations</p>
                                                                <p className="text-2xl font-bold text-gray-900">{activity.totalDonations}</p>
                                                            </div>
                                                        </div>
                                                        <div className="text-right">
                                                            <div className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-medium">
                                                                <Heart className="w-3 h-3" />
                                                                Contributor
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="mt-3 h-2 bg-emerald-100 rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-full"
                                                            style={{ width: `${Math.min(activity.totalDonations * 20, 100)}%` }}
                                                        ></div>
                                                    </div>
                                                </div>

                                                <div className="p-4 bg-gradient-to-r from-cyan-50 to-white rounded-xl border border-cyan-200">
                                                    <div className="flex items-center gap-3">
                                                        <div className="p-2 bg-cyan-100 rounded-lg">
                                                            <Target className="w-6 h-6 text-cyan-600" />
                                                        </div>
                                                        <div>
                                                            <p className="text-sm text-gray-500">Active Campaigns</p>
                                                            <p className="text-2xl font-bold text-gray-900">{activity.activeCampaigns}</p>
                                                        </div>
                                                    </div>
                                                    <p className="text-xs text-gray-500 mt-2">Currently supporting</p>
                                                </div>
                                            </>
                                        ) : (
                                            <>
                                                <div className="p-4 bg-gradient-to-r from-emerald-50 to-white rounded-xl border border-emerald-200">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <div className="flex items-center gap-3">
                                                            <div className="p-2 bg-emerald-100 rounded-lg">
                                                                <CheckCircle className="w-6 h-6 text-emerald-600" />
                                                            </div>
                                                            <div>
                                                                <p className="text-sm text-gray-500">Completed Tasks</p>
                                                                <p className="text-2xl font-bold text-gray-900">{activity.completedTasks}</p>
                                                            </div>
                                                        </div>
                                                        <div className="text-right">
                                                            <div className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-medium">
                                                                <Star className="w-3 h-3" />
                                                                Volunteer
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div className="mt-3 h-2 bg-emerald-100 rounded-full overflow-hidden">
                                                        <div
                                                            className="h-full bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-full"
                                                            style={{ width: `${Math.min(activity.completedTasks * 20, 100)}%` }}
                                                        ></div>
                                                    </div>
                                                </div>

                                                <div className="p-4 bg-gradient-to-r from-amber-50 to-white rounded-xl border border-amber-200">
                                                    <div className="flex items-center gap-3">
                                                        <div className="p-2 bg-amber-100 rounded-lg">
                                                            <Award className="w-6 h-6 text-amber-600" />
                                                        </div>
                                                        <div>
                                                            <p className="text-sm text-gray-500">Reward Points</p>
                                                            <p className="text-2xl font-bold text-gray-900">{activity.points}</p>
                                                        </div>
                                                    </div>
                                                    <div className="mt-3 flex items-center justify-between">
                                                        <div className="text-xs text-gray-500">Earn more points by completing tasks</div>
                                                        <div className="text-xs font-medium text-amber-600 bg-amber-100 px-2 py-1 rounded">Level {Math.floor(activity.points / 100) + 1}</div>
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                ) : (
                                    <div className="text-center py-8">
                                        <div className="w-16 h-16 mx-auto mb-4 bg-emerald-100 rounded-full flex items-center justify-center">
                                            <TrendingUp className="w-8 h-8 text-emerald-500" />
                                        </div>
                                        <p className="text-gray-500">Start your journey to see impact stats!</p>
                                        <button
                                            onClick={fetchActivity}
                                            className="mt-4 text-emerald-600 hover:text-emerald-700 font-medium text-sm"
                                        >
                                            Refresh Data
                                        </button>
                                    </div>
                                )}

                                {/* Impact Message */}
                                <div className="mt-6 pt-6 border-t border-emerald-100">
                                    <div className="text-center">
                                        <Heart className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                                        <p className="text-sm text-gray-600">
                                            Every contribution makes a difference. Thank you for being part of our community!
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Right Column - Forms */}
                        <div className="lg:col-span-2 space-y-8">
                            {/* Profile Information Card */}
                            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-emerald-200">
                                <div className="flex items-center justify-between mb-6">
                                    <div className="flex items-center gap-3">
                                        <div className="p-3 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-xl">
                                            <User className="w-6 h-6 text-white" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-semibold text-gray-900">Profile Information</h3>
                                            <p className="text-sm text-gray-500">Update your personal details</p>
                                        </div>
                                    </div>
                                    <div className="hidden md:block">
                                        <div className="flex items-center gap-2 text-sm text-emerald-600">
                                            <Shield className="w-4 h-4" />
                                            <span>Secure Connection</span>
                                        </div>
                                    </div>
                                </div>

                                <form onSubmit={handleSave} className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                                <User className="w-4 h-4 text-emerald-600" />
                                                Full Name
                                            </label>
                                            <div className="relative">
                                                <input
                                                    name="name"
                                                    value={form.name}
                                                    className="w-full px-4 py-3.5 rounded-xl border-2 border-emerald-200 bg-emerald-50/50 text-gray-600 cursor-not-allowed"
                                                    disabled
                                                />
                                                <div className="absolute inset-y-0 right-3 flex items-center">
                                                    <span className="text-xs text-emerald-600 bg-emerald-100 px-2 py-1 rounded">Locked</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                                <Mail className="w-4 h-4 text-emerald-600" />
                                                Email Address
                                            </label>
                                            <div className="relative">
                                                <input
                                                    name="email"
                                                    value={form.email}
                                                    onChange={handleChange}
                                                    className="w-full px-4 py-3.5 rounded-xl border-2 border-emerald-200 bg-emerald-50/50 text-gray-600 cursor-not-allowed"
                                                    disabled
                                                />
                                                <div className="absolute inset-y-0 right-3 flex items-center">
                                                    <span className="text-xs text-emerald-600 bg-emerald-100 px-2 py-1 rounded">Verified</span>
                                                </div>
                                            </div>
                                        </div>

                                        {user.role?.toLowerCase() !== "admin" && (
                                            <>
                                                <div>
                                                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                                        <Phone className="w-4 h-4 text-emerald-600" />
                                                        Phone Number
                                                    </label>
                                                    <div className="relative">
                                                        <input
                                                            name="phone"
                                                            value={form.phone}
                                                            onChange={handleChange}
                                                            className={`w-full px-4 py-3.5 rounded-xl border-2 focus:ring-2 transition-all outline-none bg-white shadow-sm ${profileErrors.phone ? 'border-red-300 focus:border-red-500 focus:ring-red-200' : 'border-emerald-200 focus:border-emerald-500 focus:ring-emerald-200'}`}
                                                            placeholder="Enter 10-digit phone number"
                                                            inputMode="numeric"
                                                            maxLength={10}
                                                        />
                                                        <div className="absolute inset-y-0 right-3 flex items-center">
                                                            <Phone className="w-4 h-4 text-emerald-400" />
                                                        </div>
                                                    </div>
                                                    {profileErrors.phone && (
                                                        <p className="mt-2 text-xs text-red-600">{profileErrors.phone}</p>
                                                    )}
                                                </div>

                                                <div>
                                                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                                                        <MapPin className="w-4 h-4 text-emerald-600" />
                                                        Location
                                                    </label>
                                                    <div className="relative">
                                                        <input
                                                            name="location"
                                                            value={form.location}
                                                            onChange={handleChange}
                                                            className="w-full px-4 py-3.5 rounded-xl border-2 border-emerald-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none bg-white shadow-sm"
                                                            placeholder="City, State, Country"
                                                        />
                                                        <div className="absolute inset-y-0 right-3 flex items-center">
                                                            <MapPin className="w-4 h-4 text-emerald-400" />
                                                        </div>
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </div>

                                    {/* Save Button */}
                                    <div className="flex justify-end pt-6 border-t border-emerald-100">
                                        <button
                                            type="submit"
                                            disabled={isSaving}
                                            className="group relative inline-flex items-center gap-3 bg-gradient-to-r from-emerald-500 to-cyan-500 text-white px-8 py-4 rounded-xl font-semibold hover:from-emerald-600 hover:to-cyan-600 transition-all duration-300 shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
                                        >
                                            <div className="absolute inset-0 bg-gradient-to-r from-emerald-600 to-cyan-600 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                                            <span className="relative z-10 flex items-center gap-2">
                                                {isSaving ? (
                                                    <>
                                                        <Loader2 className="w-5 h-5 animate-spin" />
                                                        Saving Changes...
                                                    </>
                                                ) : (
                                                    <>
                                                        <Save className="w-5 h-5" />
                                                        Save Changes
                                                    </>
                                                )}
                                            </span>
                                            <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/20 rounded-full"></div>
                                        </button>
                                    </div>
                                </form>
                            </div>

                            {/* Security Card */}
                            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-emerald-200">
                                <div className="flex items-center justify-between mb-6">
                                    <div className="flex items-center gap-3">
                                        <div className="p-3 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-xl">
                                            <Lock className="w-6 h-6 text-white" />
                                        </div>
                                        <div>
                                            <h3 className="text-xl font-semibold text-gray-900">Security Settings</h3>
                                            <p className="text-sm text-gray-500">Manage your account security</p>
                                        </div>
                                    </div>
                                    <div className="hidden md:block">
                                        <div className="text-xs text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full">
                                            Last changed: 3 months ago
                                        </div>
                                    </div>
                                </div>

                                <form onSubmit={handleChangePassword} className="space-y-6">
                                    <div className="space-y-5">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-3">
                                                <span className="flex items-center gap-2">
                                                    <Lock className="w-4 h-4 text-emerald-600" />
                                                    Current Password
                                                </span>
                                            </label>
                                            <div className="relative">
                                                <input
                                                    name="currentPassword"
                                                    type="password"
                                                    placeholder="Enter your current password"
                                                    className="w-full px-4 py-3.5 rounded-xl border-2 border-emerald-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none bg-white shadow-sm pr-12"
                                                    onChange={() => setPasswordErrors((prev) => ({ ...prev, currentPassword: '' }))}
                                                    required
                                                />
                                                <div className="absolute inset-y-0 right-3 flex items-center">
                                                    <div className="flex items-center gap-1">
                                                        <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                                                        <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                                                        <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                                                    </div>
                                                </div>
                                            </div>
                                            {passwordErrors.currentPassword && (
                                                <p className="text-xs text-red-600 mt-2">{passwordErrors.currentPassword}</p>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-3">
                                                    New Password
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        name="newPassword"
                                                        type="password"
                                                        placeholder="Create new password"
                                                        className="w-full px-4 py-3.5 rounded-xl border-2 border-emerald-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none bg-white shadow-sm"
                                                        minLength={8}
                                                        onChange={(e) => {
                                                            setNewPasswordDraft(e.target.value);
                                                            setPasswordErrors((prev) => ({ ...prev, newPassword: '' }));
                                                        }}
                                                        required
                                                    />
                                                    <div className="absolute inset-y-0 right-3 flex items-center">
                                                        <Lock className="w-4 h-4 text-emerald-400" />
                                                    </div>
                                                </div>
                                                <p className="text-xs text-gray-500 mt-2">Must be at least 8 characters</p>
                                                {passwordErrors.newPassword && (
                                                    <p className="text-xs text-red-600 mt-1">{passwordErrors.newPassword}</p>
                                                )}
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-3">
                                                    Confirm Password
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        name="confirmPassword"
                                                        type="password"
                                                        placeholder="Confirm new password"
                                                        className="w-full px-4 py-3.5 rounded-xl border-2 border-emerald-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all outline-none bg-white shadow-sm"
                                                        onChange={() => setPasswordErrors((prev) => ({ ...prev, confirmPassword: '' }))}
                                                        required
                                                    />
                                                    <div className="absolute inset-y-0 right-3 flex items-center">
                                                        <Lock className="w-4 h-4 text-emerald-400" />
                                                    </div>
                                                </div>
                                                <p className="text-xs text-gray-500 mt-2">Must match new password</p>
                                                {passwordErrors.confirmPassword && (
                                                    <p className="text-xs text-red-600 mt-1">{passwordErrors.confirmPassword}</p>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Password Strength Indicator */}
                                    <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200">
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-sm font-medium text-gray-700">Password Strength</span>
                                            <span className={`text-sm font-medium ${passwordStrength.text}`}>{passwordStrength.label}</span>
                                        </div>
                                        <div className="h-2 bg-emerald-100 rounded-full overflow-hidden">
                                            <div className={`h-full transition-all duration-300 ${passwordStrength.color}`} style={{ width: passwordStrength.width }}></div>
                                        </div>
                                        <p className="text-xs text-gray-500 mt-2">
                                            Use a combination of letters, numbers, and symbols for maximum security
                                        </p>
                                    </div>

                                    {/* Update Button */}
                                    <div className="flex justify-end pt-6 border-t border-emerald-100">
                                        <button
                                            type="submit"
                                            className="group relative inline-flex items-center gap-3 bg-gradient-to-r from-emerald-500 to-cyan-500 text-white px-8 py-4 rounded-xl font-semibold hover:from-emerald-600 hover:to-cyan-600 transition-all duration-300 shadow-lg hover:shadow-xl"
                                        >
                                            <div className="absolute inset-0 bg-gradient-to-r from-emerald-600 to-cyan-600 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
                                            <span className="relative z-10 flex items-center gap-2">
                                                <Lock className="w-5 h-5" />
                                                Update Password
                                            </span>
                                        </button>
                                    </div>
                                </form>
                            </div>

                            {/* Additional Features Section */}
                            <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl p-6 border border-emerald-200">
                                <h3 className="text-xl font-semibold text-gray-900 mb-6">Additional Features</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="p-4 bg-gradient-to-r from-emerald-50 to-white rounded-xl border border-emerald-200 transition-all duration-300 shadow-sm">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 bg-emerald-100 rounded-lg">
                                                    <Bell className="w-5 h-5 text-emerald-600" />
                                                </div>
                                                <h4 className="font-medium text-gray-900">Messages Settings</h4>
                                            </div>
                                            <div className="text-xs text-emerald-600 bg-emerald-50 px-2 py-1 rounded">Preferences</div>
                                        </div>
                                        <p className="text-sm text-gray-500 mb-3">In-app messages only</p>
                                        <div className="space-y-2">
                                            <label className="flex items-center justify-between">
                                                <div>
                                                    <div className="text-sm font-medium">In-App Messages</div>
                                                    <div className="text-xs text-slate-500">Show messages inside the app</div>
                                                </div>
                                                <input type="checkbox" checked={prefs.inApp} onChange={(e) => setPrefs(p => ({ ...p, inApp: e.target.checked }))} />
                                            </label>
                                        </div>
                                        <div className="mt-4 flex justify-end">
                                            <button onClick={async () => {
                                                try {
                                                    const res = await api.put('/notifications/preferences', { inApp: prefs.inApp });
                                                    setPrefs(res.data);
                                                    toast.success('Preferences saved');
                                                } catch (err) {
                                                    console.error('Save prefs failed', err?.response?.data || err.message);
                                                    toast.error('Failed to save preferences');
                                                }
                                            }} className="px-4 py-2 bg-emerald-600 text-white rounded-lg">Save</button>
                                        </div>
                                    </div>

                                    <button className="group p-4 bg-gradient-to-r from-cyan-50 to-white rounded-xl border border-cyan-200 hover:border-cyan-400 transition-all duration-300 hover:shadow-md text-left">
                                        <div className="flex items-center justify-between mb-2">
                                            <div className="p-2 bg-cyan-100 rounded-lg group-hover:scale-110 transition-transform">
                                                <Shield className="w-5 h-5 text-cyan-600" />
                                            </div>
                                            <span className="text-xs text-cyan-600 bg-cyan-50 px-2 py-1 rounded">Secure</span>
                                        </div>
                                        <h4 className="font-medium text-gray-900 mb-1">Privacy Controls</h4>
                                        <p className="text-sm text-gray-500">Manage your data privacy</p>
                                    </button>

                                    <button
                                        onClick={() => window.location.href = '/dashboard'}
                                        className="group p-4 bg-gradient-to-r from-emerald-50 to-white rounded-xl border border-emerald-200 hover:border-emerald-400 transition-all duration-300 hover:shadow-md text-left md:col-span-2"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="p-3 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-lg group-hover:scale-110 transition-transform">
                                                <Heart className="w-6 h-6 text-white" />
                                            </div>
                                            <div>
                                                <h4 className="font-medium text-gray-900 mb-1">Back to Dashboard</h4>
                                                <p className="text-sm text-gray-500">Return to your main dashboard</p>
                                            </div>
                                            <div className="ml-auto">
                                                <div className="text-emerald-600 group-hover:translate-x-2 transition-transform">→</div>
                                            </div>
                                        </div>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="mt-12 pt-8 border-t border-emerald-100">
                        <div className="text-center">
                            <div className="flex items-center justify-center space-x-2 mb-2">
                                <Heart className="w-5 h-5 text-emerald-600" />
                                <p className="text-gray-600 font-medium">Making a difference together</p>
                            </div>
                            <p className="text-sm text-gray-500">Your profile is secured with enterprise-grade encryption</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
} 