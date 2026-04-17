import { useEffect, useState, useMemo, useRef } from "react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import toast, { Toaster } from "react-hot-toast";
import { API_BASE_URL } from '../../utils/apiBase';
import Invoice from '../../donor/components/Invoice';
import {
  CheckCircle,
  UserPlus,
  Award,
  Users,
  Package,
  Calendar,
  UserCheck,
  Trash2,
  TrendingUp,
  Clock,
  CheckSquare,
  UserX,
  AlertTriangle,
  PlusCircle,
  Edit2,
  Filter,
  Phone,
  Mail,
  MapPin,
  BarChart3,
  PieChart,
  LineChart,
  Download,
  ChevronRight,
  Shield,
  Zap,
  Target,
  AlertCircle,
  Heart,
  Gift,
  Sparkles,
  Globe,
  Star,
  FileText,
  ExternalLink,
  RefreshCw,
  Settings,
  Bell,
  Search,
  Menu,
  X,
  ChevronDown,
  MoreVertical,
  Eye,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  CreditCard,
  Truck,
  PackageCheck,
  ShoppingBag,
  Users2,
  Activity,
  CircleDollarSign,
  Layers,
  LayoutDashboard,
  Briefcase,
  ClipboardList,
  ScrollText
} from "lucide-react";

// Charts & export libs
import { Bar, Pie, Line } from "react-chartjs-2";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Tooltip, Legend, Filler } from 'chart.js';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import * as XLSX from 'xlsx';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Tooltip, Legend, Filler);

export default function AdminDashboard() {
  const [donations, setDonations] = useState([]);
  const [users, setUsers] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [assigning, setAssigning] = useState({});
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all");
  const [feedbacksMap, setFeedbacksMap] = useState({});
  const [campaigns, setCampaigns] = useState([]);
  const [generatingCerts, setGeneratingCerts] = useState({});
  const [showCampaignForm, setShowCampaignForm] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState(null);
  const [campaignForm, setCampaignForm] = useState({ title: '', description: '', goalAmount: 0, goalItems: 0, isEmergency: false, startDate: '', endDate: '' });
  const [campaignFormErrors, setCampaignFormErrors] = useState({});
  const [certificates, setCertificates] = useState([]);
  const [selectedVolunteerId, setSelectedVolunteerId] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [selectedCertificate, setSelectedCertificate] = useState(null);
  const [showInvoice, setShowInvoice] = useState(false);
  const [selectedDonationForInvoice, setSelectedDonationForInvoice] = useState(null);

  const token = JSON.parse(localStorage.getItem("user"))?.token;
  const dashboardRef = useRef(null);

  // ---------------- FETCH FUNCTIONS ----------------
  const fetchAllDonations = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/donations`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      // Support both legacy array response and paginated object response.
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.donations)
          ? res.data.donations
          : [];

      setDonations(list);
    } catch (err) {
      console.error('Failed to fetch donations:', err);
      toast.error('Failed to fetch donations');
    }
  };

  const fetchAllVolunteers = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/volunteers`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setVolunteers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to fetch volunteers:', err);
      toast.error('Failed to fetch volunteers');
    }
  };

  const fetchAllUsers = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/auth/users`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to fetch users:', err);
      setUsers([]);
    }
  };

  const fetchAllCampaigns = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/campaigns`);
      setCampaigns(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      toast.error('Failed to fetch campaigns');
    }
  };

  const fetchAllPayments = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/payments/transactions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setPayments(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to fetch payments:', err);
      toast.error('Failed to fetch payments');
    }
  };

  const fetchFeedbacksForVolunteer = async (volId) => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/volunteers/${volId}/feedbacks`, { headers: { Authorization: `Bearer ${token}` } });
      setFeedbacksMap(prev => ({ ...prev, [volId]: res.data }));
    } catch (err) {
      toast.error('Failed to fetch feedbacks');
    }
  };

  const moderateFeedbackAction = async (volId, feedbackId, action) => {
    try {
      await axios.post(`http://localhost:5000/api/volunteers/${volId}/feedback/${feedbackId}/moderate`, { action }, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Feedback updated');
      fetchFeedbacksForVolunteer(volId);
    } catch (err) {
      toast.error('Failed to moderate feedback');
    }
  };

  // ---------------- INVOICE FUNCTIONS ----------------
  const handleGenerateInvoice = (donation) => {
    setSelectedDonationForInvoice(donation);
    setShowInvoice(true);
  };

  const handleSendInvoiceEmail = async (donationId) => {
    try {
      const res = await axios.post(`${API_BASE_URL}/api/invoices/send`, {
        donationId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.data.success) {
        toast.success('Invoice sent successfully via email');
      } else {
        toast.error(res.data.message || 'Failed to send invoice');
      }
    } catch (err) {
      console.error('Invoice email error:', err);
      toast.error('Failed to send invoice');
    }
  };

  const handleDownloadInvoice = async (element, filename) => {
    try {
      // Import html2canvas and jsPDF dynamically
      const html2canvas = (await import('html2canvas')).default;
      const jsPDF = (await import('jspdf')).default;

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');

      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      pdf.save(filename);
      toast.success('Invoice downloaded successfully');
    } catch (err) {
      console.error('Invoice download error:', err);
      toast.error('Failed to download invoice');
    }
  };

  // ---------------- INITIAL LOAD ----------------
  useEffect(() => {
    if (!token) return setLoading(false);
    const fetchData = async () => {
      await Promise.all([fetchAllDonations(), fetchAllVolunteers(), fetchAllCampaigns(), fetchCertificates(), fetchAllUsers()]);
      setLoading(false);
    };
    fetchData();
    const onStorage = (e) => {
      if (e.key === 'donationCreated') {
        try {
          fetchAllDonations();
        } catch (err) {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [token]);

  const handleOpenCreateCampaign = () => {
    setEditingCampaign(null);
    setCampaignForm({ title: '', description: '', goalAmount: 0, goalItems: 0, isEmergency: false, startDate: '', endDate: '' });
    setCampaignFormErrors({});
    setShowCampaignForm(true);
  };

  const handleEditCampaign = (c) => {
    setEditingCampaign(c);
    setCampaignForm({
      title: c.title || '',
      description: c.description || '',
      goalAmount: c.goalAmount || 0,
      goalItems: c.goalItems || 0,
      isEmergency: !!c.isEmergency,
      startDate: c.startDate ? new Date(c.startDate).toISOString().slice(0, 10) : '',
      endDate: c.endDate ? new Date(c.endDate).toISOString().slice(0, 10) : '',
    });
    setCampaignFormErrors({});
    setShowCampaignForm(true);
  };

  const validateCampaignForm = () => {
    const errors = {};

    if (!campaignForm.title?.trim()) errors.title = 'Campaign title is required';
    if (!campaignForm.description?.trim()) errors.description = 'Description is required';

    const goalAmount = Number(campaignForm.goalAmount);
    const goalItems = Number(campaignForm.goalItems);

    if (!Number.isFinite(goalAmount) || goalAmount <= 0) {
      errors.goalAmount = 'Goal amount must be greater than 0';
    }

    if (!Number.isFinite(goalItems) || goalItems <= 0) {
      errors.goalItems = 'Goal items must be greater than 0';
    }

    if (!campaignForm.startDate) errors.startDate = 'Start date is required';
    if (!campaignForm.endDate) errors.endDate = 'End date is required';

    if (campaignForm.startDate && campaignForm.endDate) {
      const start = new Date(campaignForm.startDate);
      const end = new Date(campaignForm.endDate);
      if (end < start) {
        errors.endDate = 'End date cannot be earlier than start date';
      }
    }

    setCampaignFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmitCampaign = async (e) => {
    e.preventDefault();
    if (!validateCampaignForm()) {
      toast.error('Please fix the campaign form errors');
      return;
    }
    try {
      if (editingCampaign) {
        await axios.put(`${API_BASE_URL}/api/campaigns/${editingCampaign._id}`, campaignForm, { headers: { Authorization: `Bearer ${token}` } });
        toast.success('Campaign updated');
      } else {
        await axios.post(`${API_BASE_URL}/api/campaigns`, campaignForm, { headers: { Authorization: `Bearer ${token}` } });
        toast.success('Campaign created');
      }
      setShowCampaignForm(false);
      setEditingCampaign(null);
      setCampaignForm({ title: '', description: '', goalAmount: 0, goalItems: 0, isEmergency: false, startDate: '', endDate: '' });
      setCampaignFormErrors({});
      fetchAllCampaigns();
      fetchAllDonations();
    } catch (err) {
      toast.error('Failed to save campaign');
    }
  };

  const handleDeleteCampaign = async (id) => {
    if (!window.confirm('Delete campaign?')) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/campaigns/${id}`, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Campaign deleted');
      fetchAllCampaigns();
      fetchAllDonations();
    } catch (err) {
      toast.error('Failed to delete campaign');
    }
  };

  // ---------------- ACTION HANDLERS ----------------
  const handleApprove = async (id) => {
    try {
      await axios.patch(
        `${API_BASE_URL}/api/donations/${id}/approve`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Donation approved successfully");
      fetchAllDonations();
    } catch (err) {
      toast.error("Failed to approve donation");
    }
  };

  const handleAssign = async (donationId) => {
    const volunteerId = assigning[donationId];
    if (!volunteerId) return toast.error("Select a volunteer first!");
    try {
      await axios.patch(
        `${API_BASE_URL}/api/donations/${donationId}/assign`,
        { volunteerId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Donation assigned successfully");
      fetchAllDonations();
      fetchAllVolunteers();
      setAssigning(prev => ({ ...prev, [donationId]: null }));
    } catch (err) {
      toast.error("Failed to assign donation");
    }
  };

  const handleCompletionApproval = async (id) => {
    try {
      await axios.post(
        `${API_BASE_URL}/api/donations/${id}/approveCompletion`,
        { points: 10 },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Completion Approved & Points Awarded!");
      fetchAllDonations();
      fetchAllVolunteers();
      fetchCertificates();
    } catch {
      toast.error("Failed to approve completion");
    }
  };

  const fetchCertificates = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/api/certificates`, { headers: { Authorization: `Bearer ${token}` } });
      setCertificates(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      // ignore
    }
  };

  const handleApproveCertificate = async (id) => {
    try {
      await axios.post(`${API_BASE_URL}/api/certificates/${id}/approve`, {}, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Certificate issued');
      fetchCertificates();
    } catch (err) { toast.error('Failed to issue'); }
  };

  const handleRejectCertificate = async (id) => {
    try {
      await axios.post(`${API_BASE_URL}/api/certificates/${id}/reject`, {}, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Certificate rejected');
      fetchCertificates();
    } catch (err) { toast.error('Failed to reject'); }
  };

  const handleReissueCertificate = async (id) => {
    try {
      await axios.post(`${API_BASE_URL}/api/certificates/${id}/reissue`, {}, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Certificate re-issued');
      fetchCertificates();
    } catch (err) { toast.error('Failed to re-issue'); }
  };

  const handleDeleteDonation = async (id) => {
    if (!window.confirm("Are you sure?")) return;
    try {
      await axios.delete(`${API_BASE_URL}/api/donations/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Donation deleted!");
      fetchAllDonations();
    } catch {
      toast.error("Failed to delete donation");
    }
  };

  const handleGenerateFromDonation = async (donationId) => {
    setGeneratingCerts((prev) => ({ ...prev, [`donor-${donationId}`]: true }));
    try {
      await axios.post(`${API_BASE_URL}/api/certificates/from-donation/${donationId}`, {}, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Certificate generated for donor');
      fetchCertificates();
      fetchAllDonations();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to generate donor certificate');
    } finally {
      setGeneratingCerts((prev) => ({ ...prev, [`donor-${donationId}`]: false }));
    }
  };

  const handleDeleteVolunteer = async (id) => {
    if (!window.confirm("Are you sure?")) return;
    try {
      await axios.delete(`http://localhost:5000/api/volunteers/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success("Volunteer deleted!");
      fetchAllVolunteers();
    } catch {
      toast.error("Failed to delete volunteer");
    }
  };

  // ---------------- FILTERED DONATIONS ----------------
  const filteredDonations = donations.filter(donation => {
    switch (activeFilter) {
      case "pending": return donation.status === "pending";
      case "approved": return donation.status === "approved";
      case "assigned": return donation.status === "assigned";
      case "completed": return donation.status === "completed";
      case "approvedByAdmin": return donation.status === "approvedByAdmin";
      case "verified": return donation.status === "verified";
      default: return true;
    }
  });

  // Keep dashboard data fresh without manual reload.
  useEffect(() => {
    if (!token) return;

    const refreshDashboard = () => {
      fetchAllDonations();
      fetchAllVolunteers();
      fetchCertificates();
      fetchAllUsers();
    };

    const intervalId = window.setInterval(refreshDashboard, 15000);
    const onFocus = () => refreshDashboard();
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") refreshDashboard();
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [token]);

  const stats = {
    totalDonations: donations.length,
    pendingDonations: donations.filter((d) => d.status === "pending").length,
    completedDonations: donations.filter((d) => d.status === "completed").length,
    totalVolunteers: volunteers.length,
    assignedDonations: donations.filter((d) => d.status === "assigned").length,
  };

  // Monthly donations (counts by month)
  const monthlyData = useMemo(() => {
    const map = {};
    donations.forEach(d => {
      const dt = new Date(d.createdAt);
      const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      map[key] = (map[key] || 0) + 1;
    });
    const keys = Object.keys(map).sort();
    return { labels: keys, counts: keys.map(k => map[k]) };
  }, [donations]);

  const statusDistribution = useMemo(() => {
    const counts = { pending: 0, approved: 0, assigned: 0, completed: 0 };
    donations.forEach(d => { counts[d.status] = (counts[d.status] || 0) + 1; });
    return counts;
  }, [donations]);

  // Chart datasets with enhanced styling
  const barData = {
    labels: monthlyData.labels,
    datasets: [{
      label: 'Donations',
      data: monthlyData.counts,
      backgroundColor: 'rgba(16, 185, 129, 0.8)',
      borderRadius: 8,
      borderSkipped: false,
      hoverBackgroundColor: 'rgba(16, 185, 129, 1)',
    }]
  };

  const lineData = {
    labels: monthlyData.labels,
    datasets: [{
      label: 'Donations Over Time',
      data: monthlyData.counts,
      borderColor: '#10B981',
      backgroundColor: 'rgba(16, 185, 129, 0.1)',
      tension: 0.4,
      fill: true,
      pointBackgroundColor: '#059669',
      pointBorderColor: '#ffffff',
      pointBorderWidth: 2,
      pointRadius: 4,
      pointHoverRadius: 6,
    }]
  };

  const pieData = {
    labels: ['Pending', 'Approved', 'Assigned', 'Completed'],
    datasets: [{
      data: [statusDistribution.pending, statusDistribution.approved, statusDistribution.assigned, statusDistribution.completed],
      backgroundColor: ['#F59E0B', '#10B981', '#EF4444', '#059669'],
      borderWidth: 2,
      borderColor: '#ffffff',
      hoverOffset: 10,
    }]
  };

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(donations.map(d => ({
      id: d._id,
      type: d.type,
      quantity: d.quantity,
      status: d.status,
      donor: d.donorId?.name,
      createdAt: new Date(d.createdAt).toLocaleDateString()
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Donations');
    XLSX.writeFile(wb, `donations_report_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success('Excel report exported!');
  };

  const exportUsersToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      users.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        phone: u.phone || '',
        location: u.location || '',
        role: u.role || '',
        verified: u.isVerified ? 'Yes' : 'No',
        createdAt: u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '',
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Users');
    XLSX.writeFile(wb, `users_report_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success('Users Excel exported!');
  };

  const exportCertificatesToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      certificates.map((c) => ({
        id: c._id,
        recipientName: c.recipientName,
        role: c.role || '',
        status: c.status || '',
        donationId: c.donationId || '',
        uniqueId: c.uniqueId || '',
        issueDate: c.issueDate ? new Date(c.issueDate).toLocaleDateString() : '',
        createdAt: c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '',
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Certificates');
    XLSX.writeFile(wb, `certificates_report_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success('Certificates Excel exported!');
  };

  const exportInvoicesToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(
      donations.map((d) => ({
        donationId: d._id,
        donorName: d.donorId?.name || '',
        donorEmail: d.donorId?.email || '',
        donationType: d.type || '',
        quantityOrAmount: d.quantity || '',
        status: d.status || '',
        paymentStatus: d.paymentStatus || 'N/A',
        paymentMethod: d.paymentMethod || 'N/A',
        paymentId: d.paymentId || 'N/A',
        paymentDate: d.paymentDate ? new Date(d.paymentDate).toLocaleDateString() : '',
        assignedVolunteer: d.assignedTo?.userId?.name || '',
        campaign: d.campaignId?.title || '',
        createdAt: d.createdAt ? new Date(d.createdAt).toLocaleDateString() : '',
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Invoice_Donations');
    XLSX.writeFile(wb, `invoice_donation_report_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success('Invoice/Donation Excel exported!');
  };

  const exportToPDF = async () => {
    if (!dashboardRef.current) return;

    const original = dashboardRef.current;
    const clone = original.cloneNode(true);

    const origList = [original, ...original.querySelectorAll("*")];
    const cloneList = [clone, ...clone.querySelectorAll("*")];

    const propertiesToInline = [
      'backgroundColor', 'color', 'borderTopColor', 'borderRightColor', 'borderBottomColor', 'borderLeftColor',
      'boxShadow', 'outlineColor', 'textDecorationColor', 'fill', 'stroke'
    ];

    const normalizeColor = (input) => {
      if (!input || typeof input !== 'string' || !input.includes('oklch')) return input;
      try {
        const temp = document.createElement('div');
        temp.style.color = input;
        temp.style.position = 'fixed';
        temp.style.left = '-9999px';
        document.body.appendChild(temp);
        const out = window.getComputedStyle(temp).color;
        document.body.removeChild(temp);
        if (out && !out.includes('oklch')) return out;
      } catch (e) { }
      return input;
    };

    for (let i = 0; i < origList.length && i < cloneList.length; i++) {
      const o = origList[i];
      const c = cloneList[i];
      try {
        const cs = window.getComputedStyle(o);
        propertiesToInline.forEach((prop) => {
          let val = cs[prop];
          if (val && val !== 'none' && val !== 'transparent') {
            try { val = normalizeColor(val); } catch (e) { }
            if (val && val !== 'none' && val !== 'transparent') c.style[prop] = val;
          }
        });
        const bg = cs.backgroundImage;
        if (bg && bg !== 'none') c.style.backgroundImage = bg;
      } catch (e) { }
    }

    clone.style.position = 'fixed';
    clone.style.left = '-9999px';
    clone.style.top = '0';
    clone.style.zIndex = '-9999';
    document.body.appendChild(clone);

    const canvas = await html2canvas(clone, { scale: 2, useCORS: true });
    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    const imgProps = pdf.getImageProperties(imgData);
    const imgWidth = pdfWidth;
    const imgHeight = (imgProps.height * imgWidth) / imgProps.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pdfHeight;

    while (heightLeft > -1) {
      position = heightLeft - imgHeight;
      if (heightLeft <= 0) break;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;
    }

    document.body.removeChild(clone);
    pdf.save(`admin_dashboard_${new Date().toISOString().split('T')[0]}.pdf`);
    toast.success('PDF report exported!');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "pending": return "bg-amber-100 text-amber-800 border-amber-200";
      case "approved": return "bg-emerald-100 text-emerald-800 border-emerald-200";
      case "assigned": return "bg-red-100 text-red-800 border-red-200";
      case "completed": return "bg-green-100 text-green-800 border-green-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "pending": return <Clock className="w-3 h-3" />;
      case "approved": return <CheckCircle className="w-3 h-3" />;
      case "assigned": return <UserCheck className="w-3 h-3" />;
      case "completed": return <Award className="w-3 h-3" />;
      default: return <Package className="w-3 h-3" />;
    }
  };

  if (loading)
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center"
        >
          <div className="relative">
            <div className="animate-spin rounded-full h-20 w-20 border-4 border-emerald-200 border-t-emerald-600 mx-auto mb-6"></div>
            <Sparkles className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-emerald-500 animate-pulse" />
          </div>
          <p className="text-gray-700 font-medium text-lg">Loading Dashboard...</p>
          <p className="text-gray-400 text-sm mt-2">Please wait while we fetch your data</p>
        </motion.div>
      </div>
    );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-gray-100 to-gray-50">
      <Toaster
        position="top-right"
        toastOptions={{
          className: "bg-white border border-gray-200 shadow-xl rounded-xl",
          duration: 3000,
          success: {
            iconTheme: { primary: '#10B981', secondary: '#fff' },
          },
          error: {
            iconTheme: { primary: '#EF4444', secondary: '#fff' },
          },
        }}
      />

      {/* Mobile Menu Button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-2 bg-white rounded-lg shadow-lg border border-gray-200"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Main Content - Header Removed */}
      <div ref={dashboardRef} className="p-4 md:p-6 lg:p-8 pt-6">
        <div className="max-w-7xl mx-auto">
          {/* Stats Grid - Modern Glassmorphism Design */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mb-8"
          >
            {[
              { label: "Total Donations", value: stats.totalDonations, icon: Heart, color: "from-rose-500 to-pink-500", bgColor: "bg-rose-50", textColor: "text-rose-600", change: "+12%", trend: "up" },
              { label: "Pending", value: stats.pendingDonations, icon: Clock, color: "from-amber-500 to-yellow-500", bgColor: "bg-amber-50", textColor: "text-amber-600", change: "+3", trend: "up" },
              { label: "Assigned", value: stats.assignedDonations, icon: UserCheck, color: "from-red-500 to-pink-500", bgColor: "bg-red-50", textColor: "text-red-600", change: "+8", trend: "up" },
              { label: "Completed", value: stats.completedDonations, icon: CheckCircle, color: "from-green-500 to-emerald-500", bgColor: "bg-green-50", textColor: "text-green-600", change: "+24%", trend: "up" },
              { label: "Volunteers", value: stats.totalVolunteers, icon: Users, color: "from-blue-500 to-cyan-500", bgColor: "bg-blue-50", textColor: "text-blue-600", change: "+5", trend: "up" },
            ].map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * idx }}
                whileHover={{ y: -5, transition: { duration: 0.2 } }}
                className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 p-5 border border-gray-100 group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={`${stat.bgColor} p-3 rounded-xl group-hover:scale-110 transition-transform duration-300`}>
                    <stat.icon className={`w-5 h-5 ${stat.textColor}`} />
                  </div>
                  <div className="flex items-center gap-1 bg-green-50 px-2 py-1 rounded-full">
                    <TrendingUp className="w-3 h-3 text-green-600" />
                    <span className="text-xs font-medium text-green-600">{stat.change}</span>
                  </div>
                </div>
                <div>
                  <p className="text-2xl md:text-3xl font-bold text-gray-900">{stat.value}</p>
                  <p className="text-sm text-gray-500 mt-1 font-medium">{stat.label}</p>
                </div>
                <div className="mt-3 h-1 bg-gray-100 rounded-full overflow-hidden">
                  <div className={`h-full bg-gradient-to-r ${stat.color} rounded-full transition-all duration-500`} style={{ width: `${Math.min((stat.value / (stats.totalDonations || 1)) * 100, 100)}%` }} />
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* Analytics & Export Section - Enhanced */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-8"
          >
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <div className="bg-gradient-to-r from-emerald-600 to-green-600 p-2 rounded-xl">
                      <BarChart3 className="w-5 h-5 text-white" />
                    </div>
                    Analytics Dashboard
                  </h3>
                  <p className="text-gray-600 text-sm mt-1">Visual insights and performance metrics</p>
                </div>
                <div className="flex items-center gap-3 mt-4 md:mt-0">
                  <button
                    onClick={exportToExcel}
                    className="px-4 py-2.5 bg-gray-900 hover:bg-gray-800 text-white rounded-xl text-sm font-medium flex items-center gap-2 transition-all duration-300 shadow-md hover:shadow-lg"
                  >
                    <FileText className="w-4 h-4" />
                    Excel
                  </button>
                </div>
              </div>

              <div className="grid lg:grid-cols-3 gap-6">
                {/* Bar Chart */}
                <div className="bg-gradient-to-br from-gray-50 to-white p-5 rounded-xl border border-gray-200 hover:shadow-lg transition-shadow">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-emerald-600" />
                      Monthly Donations
                    </h4>
                    <div className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                      {monthlyData.labels.length} months
                    </div>
                  </div>
                  <div className="h-52">
                    <Bar
                      data={barData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: { display: false },
                          tooltip: { backgroundColor: '#1F2937', titleColor: '#fff', bodyColor: '#fff' }
                        },
                        scales: {
                          y: { beginAtZero: true, grid: { color: '#E5E7EB' } },
                          x: { grid: { display: false } }
                        }
                      }}
                    />
                  </div>
                </div>

                {/* Pie Chart */}
                <div className="bg-gradient-to-br from-gray-50 to-white p-5 rounded-xl border border-gray-200 hover:shadow-lg transition-shadow">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                      <PieChart className="w-4 h-4 text-red-600" />
                      Status Distribution
                    </h4>
                    <div className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                      {donations.length} total
                    </div>
                  </div>
                  <div className="h-52">
                    <Pie
                      data={pieData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: { position: 'bottom', labels: { font: { size: 11 }, usePointStyle: true } },
                          tooltip: {
                            callbacks: {
                              label: (context) => {
                                const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                const percentage = ((context.raw / total) * 100).toFixed(1);
                                return `${context.label}: ${context.raw} (${percentage}%)`;
                              }
                            }
                          }
                        }
                      }}
                    />
                  </div>
                </div>

                {/* Line Chart */}
                <div className="bg-gradient-to-br from-gray-50 to-white p-5 rounded-xl border border-gray-200 hover:shadow-lg transition-shadow">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                      <LineChart className="w-4 h-4 text-emerald-600" />
                      Growth Trend
                    </h4>
                    <ChevronRight className="w-4 h-4 text-gray-400" />
                  </div>
                  <div className="h-52">
                    <Line
                      data={lineData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                          legend: { display: false },
                          tooltip: { backgroundColor: '#1F2937' }
                        },
                        scales: {
                          y: { beginAtZero: true, grid: { color: '#E5E7EB' } },
                          x: { grid: { display: false } }
                        }
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Volunteers Section - Enhanced with Scroll */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mb-8"
          >
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <div className="bg-gradient-to-r from-blue-600 to-cyan-600 p-2 rounded-xl">
                      <Users className="w-5 h-5 text-white" />
                    </div>
                    Volunteer Team
                  </h2>
                  <p className="text-gray-600 text-sm mt-1">Manage and monitor volunteer performance</p>
                </div>
                <div className="mt-3 md:mt-0 flex items-center gap-2">
                  <div className="bg-emerald-100 text-emerald-800 px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2">
                    <Users2 className="w-4 h-4" />
                    {volunteers.length} Active Members
                  </div>
                </div>
              </div>

              {volunteers.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                  <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">No volunteers registered yet</p>
                  <p className="text-gray-400 text-sm mt-1">Volunteers will appear here when they sign up</p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                  {volunteers.map((v, index) => (
                    <motion.div
                      key={v._id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.05 }}
                      whileHover={{ y: -5, transition: { duration: 0.2 } }}
                      className="bg-gradient-to-br from-white to-gray-50 rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-200 overflow-hidden group"
                    >
                      <div className="p-5">
                        <div className="flex items-start justify-between mb-4">
                          <div className="relative">
                            <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-green-600 rounded-2xl flex items-center justify-center text-white font-bold text-2xl shadow-lg">
                              {v.userId?.name?.charAt(0) || "V"}
                            </div>
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-white animate-pulse"></div>
                          </div>
                          <button
                            onClick={() => handleDeleteVolunteer(v._id)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                            title="Delete Volunteer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="mb-4">
                          <p className="font-bold text-gray-900 text-lg truncate">{v.userId?.name || "Unknown User"}</p>
                          <p className="text-sm text-gray-500 mt-1">{v.role || "Volunteer"}</p>

                          <div className="flex items-center justify-between mt-3">
                            <div className="flex items-center gap-1">
                              <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                              <span className="font-semibold text-gray-900">{(v.averageRating || 0).toFixed(1)}</span>
                              <span className="text-xs text-gray-500">rating</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              <span className="text-xs text-green-600 font-medium">Active</span>
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            setSelectedVolunteerId(selectedVolunteerId === v._id ? null : v._id);
                            fetchFeedbacksForVolunteer(v._id);
                          }}
                          className="w-full text-sm text-emerald-600 hover:text-emerald-800 font-medium hover:bg-emerald-50 py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2"
                        >
                          <MessageSquare className="w-4 h-4" />
                          {selectedVolunteerId === v._id ? "Hide Feedback" : "View Feedback"}
                        </button>

                        <AnimatePresence>
                          {selectedVolunteerId === v._id && feedbacksMap[v._id] && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: "auto" }}
                              exit={{ opacity: 0, height: 0 }}
                              className="mt-4 space-y-3 max-h-48 overflow-y-auto"
                            >
                              {feedbacksMap[v._id].length === 0 ? (
                                <div className="text-center text-sm text-gray-500 py-3 bg-gray-50 rounded-lg">
                                  No feedbacks yet
                                </div>
                              ) : (
                                feedbacksMap[v._id].map(f => (
                                  <div key={f._id} className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                                    <div className="flex justify-between items-start mb-2">
                                      <div>
                                        <div className="font-medium text-sm text-gray-900">{f.donorId?.name || 'Anonymous'}</div>
                                        <div className="text-xs text-gray-400 mt-0.5">{new Date(f.createdAt).toLocaleDateString()}</div>
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                        <span className="text-sm font-semibold text-amber-600">{f.rating}</span>
                                      </div>
                                    </div>
                                    {f.comment && (
                                      <p className="text-sm text-gray-700 bg-white p-2 rounded border border-gray-100 mt-2">
                                        "{f.comment}"
                                      </p>
                                    )}
                                    <div className="mt-3 flex gap-2">
                                      <button
                                        onClick={() => moderateFeedbackAction(v._id, f._id, 'hide')}
                                        className="flex-1 text-xs text-amber-600 hover:text-amber-800 hover:bg-amber-50 py-1.5 rounded transition-colors"
                                      >
                                        Hide
                                      </button>
                                      <button
                                        onClick={() => moderateFeedbackAction(v._id, f._id, 'show')}
                                        className="flex-1 text-xs text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 py-1.5 rounded transition-colors"
                                      >
                                        Show
                                      </button>
                                      <button
                                        onClick={() => moderateFeedbackAction(v._id, f._id, 'delete')}
                                        className="flex-1 text-xs text-red-600 hover:text-red-800 hover:bg-red-50 py-1.5 rounded transition-colors"
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  </div>
                                ))
                              )}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>

          {/* Campaigns Section - Enhanced with Scroll */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mb-8"
          >
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <div className="bg-gradient-to-r from-purple-600 to-pink-600 p-2 rounded-xl">
                      <Target className="w-5 h-5 text-white" />
                    </div>
                    Campaign Management
                  </h2>
                  <p className="text-gray-600 text-sm mt-1">Create and monitor fundraising campaigns</p>
                </div>
                <button
                  onClick={handleOpenCreateCampaign}
                  className="mt-3 md:mt-0 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white rounded-xl font-medium flex items-center gap-2 shadow-md hover:shadow-lg transition-all duration-300"
                >
                  <PlusCircle className="w-5 h-5" />
                  New Campaign
                </button>
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                {/* Active Campaigns */}
                <div className="bg-gradient-to-br from-gray-50 to-white rounded-xl p-5 border border-gray-200">
                  <div className="flex items-center justify-between mb-5">
                    <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                      <Activity className="w-5 h-5 text-emerald-600" />
                      Active Campaigns
                    </h4>
                    <span className="bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full text-sm font-medium">
                      {campaigns.filter(c => {
                        const now = new Date();
                        const starts = c.startDate ? new Date(c.startDate) : null;
                        const ends = c.endDate ? new Date(c.endDate) : null;
                        if (starts && starts > now) return false;
                        if (ends && ends < now) return false;
                        return true;
                      }).length} active
                    </span>
                  </div>

                  <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                    {campaigns.filter(c => {
                      const now = new Date();
                      const starts = c.startDate ? new Date(c.startDate) : null;
                      const ends = c.endDate ? new Date(c.endDate) : null;
                      if (starts && starts > now) return false;
                      if (ends && ends < now) return false;
                      return true;
                    }).map(c => {
                      const related = donations.filter(d => d.campaignId && String(d.campaignId._id) === String(c._id));
                      let totalMoney = 0; let totalItems = 0;
                      related.forEach(d => { if (d.type === 'money') totalMoney += d.quantity || 0; else totalItems += d.quantity || 0; });
                      const amountProgress = c.goalAmount ? Math.min((totalMoney / c.goalAmount) * 100, 100) : 0;
                      const itemsProgress = c.goalItems ? Math.min((totalItems / c.goalItems) * 100, 100) : 0;
                      const isEmergency = !!c.isEmergency;

                      return (
                        <motion.div
                          key={c._id}
                          whileHover={{ scale: 1.02 }}
                          className={`p-4 rounded-xl border transition-all ${isEmergency ? 'border-red-200 bg-red-50/30' : 'border-gray-200 bg-white'} hover:shadow-md`}
                        >
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <h5 className="font-semibold text-gray-900">{c.title}</h5>
                                {isEmergency && (
                                  <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                                    <AlertTriangle className="w-3 h-3" />
                                    Emergency
                                  </span>
                                )}
                              </div>
                              <p className="text-sm text-gray-600 line-clamp-2">{c.description}</p>
                            </div>
                            <div className="flex items-center gap-1 ml-2">
                              <button
                                onClick={() => handleEditCampaign(c)}
                                className="p-1.5 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteCampaign(c._id)}
                                className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-3 mt-3">
                            {c.goalAmount > 0 && (
                              <div>
                                <div className="flex items-center justify-between text-xs text-gray-700 mb-1">
                                  <span className="flex items-center gap-1">
                                    <CircleDollarSign className="w-3 h-3" />
                                    Amount Raised
                                  </span>
                                  <span className="font-semibold text-emerald-700">{Math.round(amountProgress)}%</span>
                                </div>
                                <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${amountProgress}%` }}
                                    className="bg-gradient-to-r from-emerald-500 to-green-500 h-2 rounded-full"
                                  />
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                  ${totalMoney.toLocaleString()} of ${c.goalAmount.toLocaleString()}
                                </div>
                              </div>
                            )}

                            {c.goalItems > 0 && (
                              <div>
                                <div className="flex items-center justify-between text-xs text-gray-700 mb-1">
                                  <span className="flex items-center gap-1">
                                    <Gift className="w-3 h-3" />
                                    Items Collected
                                  </span>
                                  <span className="font-semibold text-red-700">{Math.round(itemsProgress)}%</span>
                                </div>
                                <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                                  <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${itemsProgress}%` }}
                                    className="bg-gradient-to-r from-red-500 to-pink-500 h-2 rounded-full"
                                  />
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                  {totalItems.toLocaleString()} of {c.goalItems.toLocaleString()} items
                                </div>
                              </div>
                            )}
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>

                {/* Emergency Campaigns */}
                <div className="bg-gradient-to-br from-red-50 to-orange-50 rounded-xl p-5 border border-red-200">
                  <div className="flex items-center justify-between mb-5">
                    <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-red-600" />
                      Emergency Campaigns
                    </h4>
                    <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm font-medium">
                      {campaigns.filter(c => c.isEmergency).length} urgent
                    </span>
                  </div>

                  <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                    {campaigns.filter(c => c.isEmergency).length === 0 ? (
                      <div className="text-center py-12 bg-white/50 rounded-xl">
                        <Shield className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-500">No emergency campaigns</p>
                        <p className="text-xs text-gray-400 mt-1">Create an emergency campaign when needed</p>
                      </div>
                    ) : (
                      campaigns.filter(c => c.isEmergency).map(c => (
                        <motion.div
                          key={c._id}
                          whileHover={{ scale: 1.02 }}
                          className="p-4 bg-white rounded-xl border border-red-200 shadow-sm"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h5 className="font-semibold text-gray-900">{c.title}</h5>
                                <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium animate-pulse">
                                  URGENT
                                </span>
                              </div>
                              <p className="text-sm text-gray-600 mb-3">{c.description}</p>

                              <div className="flex items-center gap-4 text-xs text-gray-500">
                                {c.startDate && (
                                  <div className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    <span>Starts: {new Date(c.startDate).toLocaleDateString()}</span>
                                  </div>
                                )}
                                {c.endDate && (
                                  <div className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    <span>Ends: {new Date(c.endDate).toLocaleDateString()}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-col gap-1 ml-3">
                              <button
                                onClick={() => handleEditCampaign(c)}
                                className="p-1.5 text-gray-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteCampaign(c._id)}
                                className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </motion.div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Donations Management Section - Enhanced with Scroll */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mb-8"
          >
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <div className="flex flex-col md:flex-row md:items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <div className="bg-gradient-to-r from-emerald-600 to-green-600 p-2 rounded-xl">
                      <Package className="w-5 h-5 text-white" />
                    </div>
                    Donation Management
                  </h2>
                  <p className="text-gray-600 text-sm mt-1">Approve, assign, and track all donations</p>
                </div>

                <div className="flex items-center gap-4 mt-4 md:mt-0">
                  <div className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-xl">
                    <Filter className="w-4 h-4 text-gray-500" />
                    <select
                      value={activeFilter}
                      onChange={(e) => setActiveFilter(e.target.value)}
                      className="bg-transparent border-none text-sm focus:outline-none cursor-pointer"
                    >
                      <option value="all">All Donations</option>
                      <option value="pending">Pending Approval</option>
                      <option value="approved">Approved</option>
                      <option value="assigned">Assigned</option>
                      <option value="completed">Completed</option>
                      <option value="approvedByAdmin">Approved By Admin</option>
                      <option value="verified">Verified</option>
                    </select>
                  </div>
                  <div className="bg-emerald-100 text-emerald-800 px-4 py-2 rounded-xl text-sm font-medium">
                    {filteredDonations.length} donations
                  </div>
                </div>
              </div>

              {filteredDonations.length === 0 ? (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-20 bg-gradient-to-br from-gray-50 to-white rounded-xl border-2 border-dashed border-gray-300"
                >
                  <Package className="w-20 h-20 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-600 mb-2">No donations found</h3>
                  <p className="text-gray-500">Try changing your filter criteria</p>
                </motion.div>
              ) : (
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6 max-h-[700px] overflow-y-auto pr-2 custom-scrollbar">
                  {filteredDonations.map((d, index) => (
                    <motion.div
                      key={d._id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      whileHover={{ y: -5, transition: { duration: 0.2 } }}
                      className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-200 overflow-hidden group"
                    >
                      <div className="p-5">
                        {/* Header with status */}
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex flex-col gap-2">
                            <div className={`px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 ${getStatusColor(d.status)}`}>
                              {getStatusIcon(d.status)}
                              {d.status.charAt(0).toUpperCase() + d.status.slice(1)}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
                                {d.quantity} {d.type}
                              </span>
                            </div>
                          </div>
                          <button
                            onClick={() => handleDeleteDonation(d._id)}
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                            title="Delete Donation"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <h4 className="text-xl font-bold text-gray-900 capitalize mb-3">
                          {d.type === 'others' ? (d.customType || 'Other') : d.type} Donation
                        </h4>

                        {/* Donor Details */}
                        <div className="space-y-3 mb-5">
                          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                            <div className="w-10 h-10 bg-gradient-to-br from-emerald-100 to-green-100 rounded-xl flex items-center justify-center">
                              <UserCheck className="w-5 h-5 text-emerald-600" />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">{d.donorId?.name || "Anonymous Donor"}</p>
                              <p className="text-xs text-gray-500">Donor</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3">
                            {d.donorId?.phone && (
                              <div className="flex items-center gap-2 text-xs bg-gray-50 p-2 rounded-lg">
                                <Phone className="w-3 h-3 text-gray-400" />
                                <span className="text-gray-600 truncate">{d.donorId.phone}</span>
                              </div>
                            )}
                            {d.donorId?.email && (
                              <div className="flex items-center gap-2 text-xs bg-gray-50 p-2 rounded-lg">
                                <Mail className="w-3 h-3 text-gray-400" />
                                <span className="text-gray-600 truncate">{d.donorId.email}</span>
                              </div>
                            )}
                          </div>

                          {d.campaignId && (
                            <div className="flex items-center gap-2 text-xs bg-amber-50 p-2 rounded-lg border border-amber-200">
                              <Target className="w-3 h-3 text-amber-600" />
                              <span className="text-gray-700">Campaign: </span>
                              <span className={`font-medium ${d.campaignId.isEmergency ? 'text-red-600' : 'text-emerald-600'}`}>
                                {d.campaignId.title}
                              </span>
                              {d.campaignId.isEmergency && (
                                <AlertTriangle className="w-3 h-3 text-red-500 ml-1" />
                              )}
                            </div>
                          )}

                          <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-gray-100">
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3 h-3" />
                              <span>{new Date(d.createdAt).toLocaleDateString()}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Users className="w-3 h-3" />
                              <span>{d.assignedTo?.userId?.name || "Unassigned"}</span>
                            </div>
                          </div>

                          {d.completionProof && (
                            <div className="flex items-center gap-3 mt-3">
                              <img
                                src={d.completionProof}
                                alt="completion proof"
                                className="w-16 h-14 object-cover rounded-lg border border-gray-200 shadow-sm"
                              />
                              <button
                                onClick={() => window.open(d.completionProof, "_blank")}
                                className="text-xs text-emerald-600 hover:text-emerald-800 font-medium hover:bg-emerald-50 px-2 py-1 rounded-lg transition-colors"
                              >
                                View Full
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Action Buttons */}
                        <div className="space-y-2.5">
                          {d.status === "pending" && (
                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => handleApprove(d._id)}
                              className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all duration-300"
                            >
                              <CheckCircle className="w-4 h-4" />
                              Approve Donation
                            </motion.button>
                          )}

                          {d.status === "approved" && (
                            <>
                              <select
                                value={assigning[d._id] || ""}
                                onChange={(e) => setAssigning((prev) => ({ ...prev, [d._id]: e.target.value }))}
                                className="w-full border border-gray-300 bg-white p-3 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                              >
                                <option value="">Select volunteer...</option>
                                {volunteers.map((v) => (
                                  <option key={v._id} value={v._id}>
                                    {v.userId?.name} - {v.role}
                                  </option>
                                ))}
                              </select>
                              <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => handleAssign(d._id)}
                                className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all duration-300"
                              >
                                <UserPlus className="w-4 h-4" />
                                Assign Volunteer
                              </motion.button>
                            </>
                          )}

                          {d.status === "completed" && (
                            <motion.button
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => handleCompletionApproval(d._id)}
                              className="w-full bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all duration-300"
                            >
                              <Award className="w-4 h-4" />
                              Approve & Award Points
                            </motion.button>
                          )}

                          {["approvedByAdmin", "verified"].includes(d.status) && (
                            <>
                              <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => handleGenerateFromDonation(d._id)}
                                disabled={!!generatingCerts[`donor-${d._id}`]}
                                className="w-full bg-gradient-to-r from-emerald-500 to-emerald-700 hover:from-emerald-600 hover:to-emerald-800 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
                              >
                                <FileText className="w-4 h-4" />
                                {generatingCerts[`donor-${d._id}`] ? "Generating..." : "Donor Certificate"}
                              </motion.button>
                              <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => handleGenerateInvoice(d)}
                                className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all duration-300"
                              >
                                <FileText className="w-4 h-4" />
                                Generate Invoice
                              </motion.button>
                            </>
                          )}

                          {d.status === "assigned" && (
                            <>
                              <select
                                value={assigning[d._id] || (d.assignedTo?._id || "")}
                                onChange={(e) => setAssigning((prev) => ({ ...prev, [d._id]: e.target.value }))}
                                className="w-full border border-gray-300 bg-white p-3 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                              >
                                <option value="">Reassign volunteer...</option>
                                {volunteers.map((v) => (
                                  <option key={v._id} value={v._id}>
                                    {v.userId?.name} - {v.role}
                                  </option>
                                ))}
                              </select>
                              <motion.button
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                onClick={() => handleAssign(d._id)}
                                className="w-full bg-gradient-to-r from-red-600 to-pink-600 hover:from-red-700 hover:to-pink-700 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all duration-300"
                              >
                                <RefreshCw className="w-4 h-4" />
                                Reassign Volunteer
                              </motion.button>
                            </>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>

          {/* Certificates Management Section - Enhanced with Scroll */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="mb-8"
          >
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <div className="bg-gradient-to-r from-purple-600 to-indigo-600 p-2 rounded-xl">
                      <ScrollText className="w-6 h-6 text-white" />
                    </div>
                    Certificate Management
                  </h3>
                  <p className="text-gray-600 text-sm mt-1">Approve, preview and issue certificates</p>
                </div>
                <button
                  onClick={fetchCertificates}
                  className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-xl text-sm font-medium flex items-center gap-2 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Refresh
                </button>
              </div>

              {certificates.length === 0 ? (
                <div className="text-center py-16 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                  <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 font-medium text-lg">No certificate requests yet</p>
                  <p className="text-gray-400 text-sm mt-2">Certificates will appear here when requested</p>
                </div>
              ) : (
                <div className="max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
                  <div className="grid gap-3">
                    {certificates.map((c, idx) => (
                      <motion.div
                        key={c._id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.03 }}
                        className="flex flex-col sm:flex-row sm:items-center justify-between bg-gradient-to-r from-gray-50 to-white p-4 rounded-xl border border-gray-200 hover:shadow-md hover:border-purple-200 transition-all duration-300 gap-4"
                      >
                        <div className="flex items-center gap-4 flex-1">
                          <div className={`p-3 rounded-xl transition-all duration-300 ${c.status === 'issued'
                            ? 'bg-gradient-to-br from-green-100 to-emerald-100 shadow-sm'
                            : 'bg-gradient-to-br from-amber-100 to-yellow-100 shadow-sm'
                            }`}>
                            <Award className={`w-6 h-6 ${c.status === 'issued'
                              ? 'text-green-600'
                              : 'text-amber-600'
                              }`} />
                          </div>
                          <div className="flex-1">
                            <div className="font-semibold text-gray-900 text-base flex items-center gap-2">
                              {c.recipientName}
                              {c.status === 'issued' && (
                                <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full flex items-center gap-1">
                                  <CheckCircle className="w-3 h-3" />
                                  Issued
                                </span>
                              )}
                            </div>
                            <div className="text-sm text-gray-500 mt-1 flex flex-wrap items-center gap-2">
                              <span className="capitalize px-2 py-0.5 bg-gray-100 rounded-full text-xs font-medium">
                                {c.role}
                              </span>
                              <span className="text-gray-300">•</span>
                              <span className="text-xs text-gray-500">Donation ID: {c.donationId?.slice(-6) || '—'}</span>
                              <span className="text-gray-300">•</span>
                              <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${c.status === 'issued'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-amber-100 text-amber-700'
                                }`}>
                                {c.status === 'issued' ? 'Active' : 'Pending Review'}
                              </span>
                            </div>
                            {c.createdAt && (
                              <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                Requested: {new Date(c.createdAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric'
                                })}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                          {c.filePath && (
                            <a
                              href={`${API_BASE_URL}${c.filePath}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3 py-2 bg-white border border-gray-300 hover:border-purple-400 hover:bg-purple-50 rounded-lg text-sm font-medium flex items-center gap-1 transition-all duration-200"
                            >
                              <FileText className="w-4 h-4" />
                              Download Certificate
                            </a>
                          )}
                          {c.status !== 'issued' && (
                            <button
                              onClick={() => handleApproveCertificate(c._id)}
                              className="px-3 py-2 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white rounded-lg text-sm font-medium flex items-center gap-1 transition-all duration-200 shadow-sm hover:shadow-md"
                            >
                              <CheckCircle className="w-4 h-4" />
                              Issue Now
                            </button>
                          )}
                          {c.status === 'issued' && (
                            <button
                              onClick={() => handleReissueCertificate(c._id)}
                              className="px-3 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-lg text-sm font-medium flex items-center gap-1 transition-all duration-200 shadow-sm hover:shadow-md"
                            >
                              <RefreshCw className="w-4 h-4" />
                              Re-issue
                            </button>
                          )}
                          <button
                            onClick={() => handleRejectCertificate(c._id)}
                            className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-sm font-medium transition-all duration-200 border border-red-200 hover:border-red-300"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>

          {/* Final Export Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
          >
            <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <div className="mb-6">
                <h3 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <div className="bg-gradient-to-r from-gray-800 to-gray-900 p-2 rounded-xl">
                    <Download className="w-5 h-5 text-white" />
                  </div>
                  Export Reports (Excel)
                </h3>
                <p className="text-gray-600 text-sm mt-1">Download complete data sheets for users, certificates, and invoice donations</p>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <button
                  onClick={exportUsersToExcel}
                  className="px-4 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all duration-300 shadow-md hover:shadow-lg"
                >
                  <Users className="w-4 h-4" />
                  Export Users
                </button>

                <button
                  onClick={exportCertificatesToExcel}
                  className="px-4 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all duration-300 shadow-md hover:shadow-lg"
                >
                  <ScrollText className="w-4 h-4" />
                  Export Certificates
                </button>

                <button
                  onClick={exportInvoicesToExcel}
                  className="px-4 py-3 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all duration-300 shadow-md hover:shadow-lg"
                >
                  <FileText className="w-4 h-4" />
                  Export Invoice/Donations
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Campaign Form Modal - Enhanced */}
      <AnimatePresence>
        {showCampaignForm && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl p-6 w-full max-w-2xl shadow-2xl border border-gray-200 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="bg-gradient-to-r from-emerald-600 to-green-600 p-2 rounded-xl">
                    <Target className="w-5 h-5 text-white" />
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">
                    {editingCampaign ? 'Edit Campaign' : 'Create New Campaign'}
                  </h3>
                </div>
                <button
                  onClick={() => {
                    setShowCampaignForm(false);
                    setCampaignFormErrors({});
                  }}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-500" />
                </button>
              </div>

              <form onSubmit={handleSubmitCampaign} className="space-y-5">
                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Campaign Title *
                    </label>
                    <input
                      required
                      value={campaignForm.title}
                      onChange={(e) => {
                        const value = e.target.value;
                        setCampaignForm(prev => ({ ...prev, title: value }));
                        setCampaignFormErrors(prev => ({ ...prev, title: '' }));
                      }}
                      className={`w-full border p-3 rounded-xl focus:ring-2 outline-none transition-all ${campaignFormErrors.title ? 'border-red-400 focus:ring-red-200 focus:border-red-400' : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500'}`}
                      placeholder="Enter campaign title"
                    />
                    {campaignFormErrors.title && <p className="mt-1 text-xs text-red-600">{campaignFormErrors.title}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Campaign Type
                    </label>
                    <label className="flex items-center gap-3 p-3 border border-gray-300 rounded-xl cursor-pointer hover:bg-gray-50 transition-colors">
                      <input
                        type="checkbox"
                        checked={campaignForm.isEmergency}
                        onChange={(e) => setCampaignForm(prev => ({ ...prev, isEmergency: e.target.checked }))}
                        className="rounded text-red-600 focus:ring-red-500 w-4 h-4"
                      />
                      <div>
                        <span className="text-sm font-medium text-gray-900">Mark as Emergency</span>
                        <p className="text-xs text-gray-500">High priority urgent campaign</p>
                      </div>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Description
                  </label>
                  <textarea
                    value={campaignForm.description}
                    onChange={(e) => {
                      const value = e.target.value;
                      setCampaignForm(prev => ({ ...prev, description: value }));
                      setCampaignFormErrors(prev => ({ ...prev, description: '' }));
                    }}
                    rows={3}
                    className={`w-full border p-3 rounded-xl focus:ring-2 outline-none transition-all ${campaignFormErrors.description ? 'border-red-400 focus:ring-red-200 focus:border-red-400' : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500'}`}
                    placeholder="Describe the campaign goals and impact"
                  />
                  {campaignFormErrors.description && <p className="mt-1 text-xs text-red-600">{campaignFormErrors.description}</p>}
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Goal Amount ($)
                    </label>
                    <input
                      type="number"
                      value={campaignForm.goalAmount}
                      onChange={(e) => {
                        setCampaignForm(prev => ({ ...prev, goalAmount: Number(e.target.value) }));
                        setCampaignFormErrors(prev => ({ ...prev, goalAmount: '' }));
                      }}
                      min="1"
                      className={`w-full border p-3 rounded-xl focus:ring-2 outline-none transition-all ${campaignFormErrors.goalAmount ? 'border-red-400 focus:ring-red-200 focus:border-red-400' : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500'}`}
                      placeholder="0"
                    />
                    {campaignFormErrors.goalAmount && <p className="mt-1 text-xs text-red-600">{campaignFormErrors.goalAmount}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Goal Items
                    </label>
                    <input
                      type="number"
                      value={campaignForm.goalItems}
                      onChange={(e) => {
                        setCampaignForm(prev => ({ ...prev, goalItems: Number(e.target.value) }));
                        setCampaignFormErrors(prev => ({ ...prev, goalItems: '' }));
                      }}
                      min="1"
                      className={`w-full border p-3 rounded-xl focus:ring-2 outline-none transition-all ${campaignFormErrors.goalItems ? 'border-red-400 focus:ring-red-200 focus:border-red-400' : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500'}`}
                      placeholder="0"
                    />
                    {campaignFormErrors.goalItems && <p className="mt-1 text-xs text-red-600">{campaignFormErrors.goalItems}</p>}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Start Date
                    </label>
                    <input
                      type="date"
                      value={campaignForm.startDate}
                      onChange={(e) => {
                        const value = e.target.value;
                        setCampaignForm(prev => ({ ...prev, startDate: value }));
                        setCampaignFormErrors(prev => ({ ...prev, startDate: '' }));
                      }}
                      className={`w-full border p-3 rounded-xl focus:ring-2 outline-none transition-all ${campaignFormErrors.startDate ? 'border-red-400 focus:ring-red-200 focus:border-red-400' : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500'}`}
                    />
                    {campaignFormErrors.startDate && <p className="mt-1 text-xs text-red-600">{campaignFormErrors.startDate}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      End Date
                    </label>
                    <input
                      type="date"
                      value={campaignForm.endDate}
                      onChange={(e) => {
                        const value = e.target.value;
                        setCampaignForm(prev => ({ ...prev, endDate: value }));
                        setCampaignFormErrors(prev => ({ ...prev, endDate: '' }));
                      }}
                      className={`w-full border p-3 rounded-xl focus:ring-2 outline-none transition-all ${campaignFormErrors.endDate ? 'border-red-400 focus:ring-red-200 focus:border-red-400' : 'border-gray-300 focus:ring-emerald-500 focus:border-emerald-500'}`}
                    />
                    {campaignFormErrors.endDate && <p className="mt-1 text-xs text-red-600">{campaignFormErrors.endDate}</p>}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-4 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => setShowCampaignForm(false)}
                    className="px-6 py-3 border border-gray-300 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-green-600 text-white rounded-xl font-medium hover:from-emerald-700 hover:to-green-700 shadow-md hover:shadow-lg transition-all duration-300"
                  >
                    {editingCampaign ? 'Update Campaign' : 'Create Campaign'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Invoice Modal */}
      {showInvoice && selectedDonationForInvoice && (
        <Invoice
          isOpen={showInvoice}
          onClose={() => {
            setShowInvoice(false);
            setSelectedDonationForInvoice(null);
          }}
          donation={selectedDonationForInvoice}
          donorInfo={selectedDonationForInvoice?.donorId}
          paymentInfo={
            selectedDonationForInvoice?.paymentStatus ? {
              amount: selectedDonationForInvoice.paymentAmount || selectedDonationForInvoice.quantity,
              method: selectedDonationForInvoice.paymentMethod,
              status: selectedDonationForInvoice.paymentStatus,
              transactionId: selectedDonationForInvoice.paymentId,
              date: selectedDonationForInvoice.paymentDate
            } : null
          }
          onSendEmail={handleSendInvoiceEmail}
          onDownload={handleDownloadInvoice}
          showDownload={false}
        />
      )}

      {/* Custom Scrollbar Styles */}
      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #c1c1c1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #a8a8a8;
        }
      `}</style>
    </div>
  );
}