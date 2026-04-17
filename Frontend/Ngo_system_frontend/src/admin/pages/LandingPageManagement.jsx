import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiEdit2,
  FiPlus,
  FiTrash2,
  FiEye,
  FiEyeOff,
  FiSave,
  FiImage,
  FiType,
  FiAlignLeft,
  FiStar,
  FiTarget,
  FiUsers,
  FiTrendingUp,
  FiAward,
  FiGlobe,
  FiCalendar,
  FiChevronDown,
  FiChevronUp,
  FiMenu,
  FiX,
  FiSettings,
  FiLayout,
  FiTool,
  FiBarChart2,
  FiHeart,
  FiMapPin,
  FiClock,
  FiUser,
  FiMail,
  FiLink,
  FiCamera,
  FiUpload,
  FiCheckCircle,
  FiAlertCircle,
  FiInfo,
  FiHelpCircle
} from 'react-icons/fi';
import { toast } from 'react-hot-toast';
import { API_BASE_URL } from '../../utils/apiBase';

const LandingPageManagement = () => {
  const [activeTab, setActiveTab] = useState('hero');
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState(null);
  const [expandedSections, setExpandedSections] = useState({});
  const [previewMode, setPreviewMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Fetch landing page content
  const fetchContent = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/api/landing-page/content`);
      const data = await response.json();

      if (data.success) {
        setContent(data.data);
      } else {
        toast.error('Failed to fetch landing page content');
      }
    } catch (error) {
      console.error('Error fetching content:', error);
      toast.error('Error fetching landing page content');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContent();
  }, []);

  // Toggle section expansion
  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  // Save changes
  const saveChanges = async (section, data) => {
    try {
      setLoading(true);
      const token = (() => {
        try { return JSON.parse(localStorage.getItem('user'))?.token; } catch { return null; }
      })();

      let endpoint = '';
      let method = '';

      switch (section) {
        case 'hero':
          endpoint = `${API_BASE_URL}/api/landing-page/hero`;
          method = 'PUT';
          break;
        case 'about':
          endpoint = `${API_BASE_URL}/api/landing-page/about`;
          method = 'PUT';
          break;
        case 'visibility':
          endpoint = `${API_BASE_URL}/api/landing-page/visibility`;
          method = 'PUT';
          break;
        default:
          endpoint = `${API_BASE_URL}/api/landing-page/bulk-update`;
          method = 'PUT';
      }

      const requestBody = section === 'visibility' ? { sectionVisibility: data } : data;

      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(requestBody)
      });

      const result = await response.json();

      if (result.success) {
        toast.success(`${section.charAt(0).toUpperCase() + section.slice(1)} section updated successfully`);
        fetchContent();
      } else {
        toast.error(result.message || 'Failed to update section');
      }
    } catch (error) {
      console.error('Error saving changes:', error);
      toast.error('Error saving changes');
    } finally {
      setLoading(false);
    }
  };

  // Add new item
  const addNewItem = async (type, itemData) => {
    try {
      setLoading(true);
      const token = (() => {
        try { return JSON.parse(localStorage.getItem('user'))?.token; } catch { return null; }
      })();

      let endpoint = '';
      switch (type) {
        case 'feature':
          endpoint = `${API_BASE_URL}/api/landing-page/features`;
          break;
        case 'testimonial':
          endpoint = `${API_BASE_URL}/api/landing-page/testimonials`;
          break;
        case 'focusArea':
          endpoint = `${API_BASE_URL}/api/landing-page/focus-areas`;
          break;
        case 'project':
          endpoint = `${API_BASE_URL}/api/landing-page/projects`;
          break;
        case 'stat':
          endpoint = `${API_BASE_URL}/api/landing-page/stats`;
          break;
        case 'partner':
          endpoint = `${API_BASE_URL}/api/landing-page/partners`;
          break;
        case 'news':
          endpoint = `${API_BASE_URL}/api/landing-page/news`;
          break;
        default:
          return;
      }

      const normalizedItemData = type === 'project'
        ? {
          title: (itemData?.title || '').trim() || 'New Project',
          icon: (itemData?.icon || '').trim() || 'FiGlobe',
          progress: Number(itemData?.progress ?? 0),
          donors: Number(itemData?.donors ?? 0),
          color: (itemData?.color || '').trim() || 'from-indigo-500 to-purple-600',
          location: (itemData?.location || '').trim() || 'Location',
          status: (itemData?.status || '').trim() || 'Ongoing',
          image: itemData?.image || '',
          imageAlt: itemData?.imageAlt || '',
          isActive: itemData?.isActive !== undefined ? itemData.isActive : true,
          order: Number(itemData?.order ?? 0)
        }
        : itemData;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(normalizedItemData)
      });

      const result = await response.json();

      if (result.success) {
        toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} added successfully`);
        fetchContent();
      } else {
        toast.error(result.message || `Failed to add ${type}`);
      }
    } catch (error) {
      console.error('Error adding item:', error);
      toast.error(`Error adding ${type}`);
    } finally {
      setLoading(false);
    }
  };

  // Update item
  const updateItem = async (type, itemId, itemData) => {
    try {
      setLoading(true);
      const token = (() => {
        try { return JSON.parse(localStorage.getItem('user'))?.token; } catch { return null; }
      })();

      if (!itemId) {
        toast.error('Unable to save: item ID is missing');
        return;
      }

      let endpoint = '';
      switch (type) {
        case 'feature':
          endpoint = `${API_BASE_URL}/api/landing-page/features/${itemId}`;
          break;
        case 'testimonial':
          endpoint = `${API_BASE_URL}/api/landing-page/testimonials/${itemId}`;
          break;
        case 'focusArea':
          endpoint = `${API_BASE_URL}/api/landing-page/focus-areas/${itemId}`;
          break;
        case 'project':
          endpoint = `${API_BASE_URL}/api/landing-page/projects/${itemId}`;
          break;
        case 'stat':
          endpoint = `${API_BASE_URL}/api/landing-page/stats/${itemId}`;
          break;
        case 'partner':
          endpoint = `${API_BASE_URL}/api/landing-page/partners/${itemId}`;
          break;
        case 'news':
          endpoint = `${API_BASE_URL}/api/landing-page/news/${itemId}`;
          break;
        default:
          return;
      }

      const normalizedItemData = type === 'project'
        ? {
          title: (itemData?.title || '').trim() || 'New Project',
          icon: (itemData?.icon || '').trim() || 'FiGlobe',
          progress: Number(itemData?.progress ?? 0),
          donors: Number(itemData?.donors ?? 0),
          color: (itemData?.color || '').trim() || 'from-indigo-500 to-purple-600',
          location: (itemData?.location || '').trim() || 'Location',
          status: (itemData?.status || '').trim() || 'Ongoing',
          image: itemData?.image || '',
          imageAlt: itemData?.imageAlt || '',
          isActive: itemData?.isActive !== undefined ? itemData.isActive : true,
          order: Number(itemData?.order ?? 0)
        }
        : itemData;

      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(normalizedItemData)
      });

      const result = await response.json();

      if (result.success) {
        toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} updated successfully`);
        fetchContent();
      } else {
        toast.error(result.message || `Failed to update ${type}`);
      }
    } catch (error) {
      console.error('Error updating item:', error);
      toast.error(`Error updating ${type}`);
    } finally {
      setLoading(false);
    }
  };

  // Delete item
  const deleteItem = async (type, itemId) => {
    try {
      setLoading(true);
      const token = (() => {
        try { return JSON.parse(localStorage.getItem('user'))?.token; } catch { return null; }
      })();

      let endpoint = '';
      switch (type) {
        case 'feature':
          endpoint = `${API_BASE_URL}/api/landing-page/features/${itemId}`;
          break;
        case 'testimonial':
          endpoint = `${API_BASE_URL}/api/landing-page/testimonials/${itemId}`;
          break;
        case 'focusArea':
          endpoint = `${API_BASE_URL}/api/landing-page/focus-areas/${itemId}`;
          break;
        case 'project':
          endpoint = `${API_BASE_URL}/api/landing-page/projects/${itemId}`;
          break;
        case 'stat':
          endpoint = `${API_BASE_URL}/api/landing-page/stats/${itemId}`;
          break;
        case 'partner':
          endpoint = `${API_BASE_URL}/api/landing-page/partners/${itemId}`;
          break;
        case 'news':
          endpoint = `${API_BASE_URL}/api/landing-page/news/${itemId}`;
          break;
        default:
          return;
      }

      const response = await fetch(endpoint, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const result = await response.json();

      if (result.success) {
        toast.success(`${type.charAt(0).toUpperCase() + type.slice(1)} deleted successfully`);
        fetchContent();
      } else {
        toast.error(result.message || `Failed to delete ${type}`);
      }
    } catch (error) {
      console.error('Error deleting item:', error);
      toast.error(`Error deleting ${type}`);
    } finally {
      setLoading(false);
    }
  };

  // Tab configuration with enhanced styling
  const tabs = [
    { id: 'hero', label: 'Hero Section', icon: <FiImage />, color: 'from-blue-500 to-indigo-600' },
    { id: 'features', label: 'Features', icon: <FiStar />, color: 'from-purple-500 to-pink-600' },
    { id: 'about', label: 'About', icon: <FiAlignLeft />, color: 'from-green-500 to-emerald-600' },
    { id: 'stats', label: 'Statistics', icon: <FiTrendingUp />, color: 'from-orange-500 to-red-600' },
    { id: 'testimonials', label: 'Testimonials', icon: <FiAward />, color: 'from-yellow-500 to-amber-600' },
    { id: 'focusAreas', label: 'Focus Areas', icon: <FiTarget />, color: 'from-cyan-500 to-blue-600' },
    { id: 'projects', label: 'Projects', icon: <FiGlobe />, color: 'from-indigo-500 to-purple-600' },
    { id: 'partners', label: 'Trusted Partners', icon: <FiUsers />, color: 'from-teal-500 to-green-600' },
    { id: 'news', label: 'News & Events', icon: <FiCalendar />, color: 'from-pink-500 to-rose-600' },
    { id: 'visibility', label: 'Visibility', icon: <FiEye />, color: 'from-gray-600 to-gray-800' }
  ];

  if (loading && !content) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-20 w-20 border-4 border-emerald-200 border-t-emerald-600 mx-auto"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <FiSettings className="text-emerald-600 text-2xl animate-pulse" />
            </div>
          </div>
          <p className="mt-4 text-gray-600 font-medium">Loading your content...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Modern Header */}
      <div className="bg-white/80 backdrop-blur-md shadow-lg border-b border-gray-200/80 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center gap-4">
              <div className="bg-gradient-to-r from-emerald-500 to-green-600 p-3 rounded-xl shadow-lg">
                <FiEdit2 className="text-white text-2xl" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                  Landing Page Management
                </h1>
                <p className="text-sm text-gray-500">Customize your website content</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Mobile menu button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                {mobileMenuOpen ? <FiX className="text-2xl" /> : <FiMenu className="text-2xl" />}
              </button>

              <button
                onClick={() => setPreviewMode(!previewMode)}
                className={`px-6 py-2.5 rounded-xl font-medium transition-all duration-300 flex items-center gap-2 shadow-md hover:shadow-xl transform hover:-translate-y-0.5 ${previewMode
                  ? 'bg-gradient-to-r from-emerald-600 to-green-600 text-white'
                  : 'bg-white text-gray-700 border-2 border-gray-200 hover:border-emerald-300'
                  }`}
              >
                {previewMode ? <FiEye className="text-lg" /> : <FiEdit2 className="text-lg" />}
                <span>{previewMode ? 'Preview Mode' : 'Edit Mode'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar - Desktop */}
          <div className={`lg:w-72 ${mobileMenuOpen ? 'block' : 'hidden lg:block'}`}>
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-4 sticky top-24">
              <div className="mb-4 px-4 py-3 bg-gradient-to-r from-emerald-50 to-green-50 rounded-xl">
                <h3 className="font-semibold text-emerald-800 flex items-center gap-2">
                  <FiLayout className="text-emerald-600" />
                  Content Sections
                </h3>
                <p className="text-xs text-emerald-600 mt-1">Select a section to edit</p>
              </div>
              <nav className="space-y-2">
                {tabs.map((tab) => (
                  <motion.button
                    key={tab.id}
                    whileHover={{ scale: 1.02, x: 4 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-left font-medium transition-all duration-300 ${activeTab === tab.id
                      ? `bg-gradient-to-r ${tab.color} text-white shadow-lg`
                      : 'text-gray-600 hover:bg-gray-50 hover:shadow-md'
                      }`}
                  >
                    <span className={`text-lg ${activeTab === tab.id ? 'text-white' : 'text-gray-500'}`}>
                      {tab.icon}
                    </span>
                    <span className="flex-1">{tab.label}</span>
                    {activeTab === tab.id && (
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        className="w-2 h-2 bg-white rounded-full"
                      />
                    )}
                  </motion.button>
                ))}
              </nav>
            </div>
          </div>

          {/* Main Content */}
          <div className="flex-1">
            {previewMode ? (
              /* Enhanced Preview Mode */
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-8"
              >
                <div className="mb-8">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-gradient-to-r from-emerald-500 to-green-600 rounded-xl flex items-center justify-center">
                      <FiEye className="text-white text-xl" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                        Preview Mode
                      </h2>
                      <p className="text-gray-500">This is how your landing page will appear to visitors</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-8">
                  {/* Hero Preview */}
                  {(content?.sectionVisibility?.hero ?? true) && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-2xl overflow-hidden border border-gray-200 shadow-lg group hover:shadow-2xl transition-all duration-500"
                    >
                      <div className="relative h-64">
                        <img
                          src={content?.hero?.backgroundImage || 'https://images.unsplash.com/photo-1469571486292-0ba58a3f068b?ixlib=rb-4.0.3'}
                          alt="Hero Background"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/30 to-transparent"></div>
                        <div className="absolute bottom-6 left-6 right-6 text-white">
                          <motion.h3
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-3xl font-bold mb-2"
                          >
                            {content?.hero?.title || 'Hero Title'}
                          </motion.h3>
                          <p className="text-lg text-white/90">{content?.hero?.subtitle || 'Hero subtitle'}</p>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* Features Preview */}
                  {(content?.sectionVisibility?.features ?? true) && (content?.features?.length > 0) && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.1 }}
                    >
                      <h3 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
                        <FiStar className="text-yellow-500" />
                        Features
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {content.features.map((f, i) => (
                          <motion.div
                            key={f._id || i}
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: i * 0.05 }}
                            className="p-6 bg-gradient-to-br from-white to-gray-50 border border-gray-200 rounded-xl shadow-md hover:shadow-xl transition-all duration-300"
                          >
                            <div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-green-600 rounded-xl flex items-center justify-center mb-4">
                              {f.icon ? <div className="text-white text-xl">{f.icon}</div> : <FiStar className="text-white text-xl" />}
                            </div>
                            <h4 className="font-semibold text-gray-900 mb-2">{f.title}</h4>
                            <p className="text-sm text-gray-600">{f.description}</p>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  )}

                  {/* Rest of the preview sections with similar enhancements */}
                  {/* ... (other preview sections remain with enhanced styling) ... */}
                </div>
              </motion.div>
            ) : (
              /* Enhanced Edit Mode */
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                  className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl overflow-hidden"
                >
                  {/* Dynamic Tab Content */}
                  {renderTabContent()}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  // Function to render tab content based on active tab
  function renderTabContent() {
    if (!content) return null;

    switch (activeTab) {
      case 'hero':
        return (
          <div className="p-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
                  <FiImage className="text-white text-xl" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                    Hero Section
                  </h2>
                  <p className="text-sm text-gray-500">Customize your main banner</p>
                </div>
              </div>
              <button
                onClick={() => saveChanges('hero', content.hero)}
                className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl hover:shadow-xl transition-all duration-300 flex items-center gap-2 transform hover:-translate-y-0.5"
              >
                <FiSave />
                Save Changes
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="bg-gradient-to-br from-gray-50 to-white p-6 rounded-xl border border-gray-200">
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <FiType className="text-emerald-600" />
                    Title
                  </label>
                  <input
                    type="text"
                    value={content.hero?.title || ''}
                    onChange={(e) => setContent(prev => ({
                      ...prev,
                      hero: { ...prev.hero, title: e.target.value }
                    }))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                    placeholder="Enter hero title"
                  />
                </div>

                <div className="bg-gradient-to-br from-gray-50 to-white p-6 rounded-xl border border-gray-200">
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <FiAlignLeft className="text-emerald-600" />
                    Subtitle
                  </label>
                  <textarea
                    value={content.hero?.subtitle || ''}
                    onChange={(e) => setContent(prev => ({
                      ...prev,
                      hero: { ...prev.hero, subtitle: e.target.value }
                    }))}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                    placeholder="Enter hero subtitle"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-gradient-to-br from-gray-50 to-white p-6 rounded-xl border border-gray-200">
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <FiLink className="text-emerald-600" />
                    CTA Text
                  </label>
                  <input
                    type="text"
                    value={content.hero?.ctaText || ''}
                    onChange={(e) => setContent(prev => ({
                      ...prev,
                      hero: { ...prev.hero, ctaText: e.target.value }
                    }))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                    placeholder="e.g., Learn More"
                  />
                </div>

                <div className="bg-gradient-to-br from-gray-50 to-white p-6 rounded-xl border border-gray-200">
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <FiLink className="text-emerald-600" />
                    CTA Link
                  </label>
                  <input
                    type="text"
                    value={content.hero?.ctaLink || ''}
                    onChange={(e) => setContent(prev => ({
                      ...prev,
                      hero: { ...prev.hero, ctaLink: e.target.value }
                    }))}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                    placeholder="/get-started"
                  />
                </div>

                <div className="bg-gradient-to-br from-gray-50 to-white p-6 rounded-xl border border-gray-200">
                  <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                    <FiCamera className="text-emerald-600" />
                    Background Image URL
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={content.hero?.backgroundImage || ''}
                      onChange={(e) => setContent(prev => ({
                        ...prev,
                        hero: { ...prev.hero, backgroundImage: e.target.value }
                      }))}
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                      placeholder="https://example.com/image.jpg"
                    />
                    <button className="px-4 py-3 bg-gray-100 text-gray-600 rounded-xl hover:bg-gray-200 transition-colors">
                      <FiUpload />
                    </button>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-gray-50 to-white p-6 rounded-xl border border-gray-200">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <div className="relative">
                      <input
                        type="checkbox"
                        checked={content.hero?.isActive || false}
                        onChange={(e) => setContent(prev => ({
                          ...prev,
                          hero: { ...prev.hero, isActive: e.target.checked }
                        }))}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
                    </div>
                    <span className="text-sm font-medium text-gray-700">Active Section</span>
                  </label>
                </div>
              </div>
            </div>

            {/* Image Preview */}
            {content.hero?.backgroundImage && (
              <div className="mt-6 p-4 bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200">
                <p className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                  <FiEye className="text-emerald-600" />
                  Background Preview
                </p>
                <img
                  src={content.hero.backgroundImage}
                  alt="Preview"
                  className="w-full h-48 object-cover rounded-xl shadow-md"
                  onError={(e) => {
                    e.target.src = 'https://via.placeholder.com/800x400?text=Invalid+Image+URL';
                  }}
                />
              </div>
            )}
          </div>
        );

      case 'features':
        return (
          <div className="p-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
                  <FiStar className="text-white text-xl" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                    Features
                  </h2>
                  <p className="text-sm text-gray-500">Manage your feature highlights</p>
                </div>
              </div>
            </div>

            {/* Add New Feature Card */}
            <div className="mb-8 bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl border-2 border-dashed border-purple-200 p-6">
              <div className="flex items-center gap-2 mb-4">
                <FiPlus className="text-purple-600" />
                <h3 className="font-semibold text-purple-900">Add New Feature</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  placeholder="Feature Title"
                  className="px-4 py-3 border border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white"
                  onChange={(e) => setContent(prev => ({
                    ...prev,
                    newFeature: { ...(prev?.newFeature || {}), title: e.target.value }
                  }))}
                  value={content?.newFeature?.title || ''}
                />
                <input
                  placeholder="Icon (e.g., FiStar)"
                  className="px-4 py-3 border border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white"
                  onChange={(e) => setContent(prev => ({
                    ...prev,
                    newFeature: { ...(prev?.newFeature || {}), icon: e.target.value }
                  }))}
                  value={content?.newFeature?.icon || ''}
                />
                <input
                  placeholder="Color (e.g., from-purple-400 to-pink-500)"
                  className="px-4 py-3 border border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white md:col-span-2"
                  onChange={(e) => setContent(prev => ({
                    ...prev,
                    newFeature: { ...(prev?.newFeature || {}), color: e.target.value }
                  }))}
                  value={content?.newFeature?.color || ''}
                />
                <textarea
                  placeholder="Feature Description"
                  rows={3}
                  className="px-4 py-3 border border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white md:col-span-2"
                  onChange={(e) => setContent(prev => ({
                    ...prev,
                    newFeature: { ...(prev?.newFeature || {}), description: e.target.value }
                  }))}
                  value={content?.newFeature?.description || ''}
                />
                <input
                  placeholder="Image URL (optional)"
                  className="px-4 py-3 border border-purple-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all bg-white md:col-span-2"
                  onChange={(e) => setContent(prev => ({
                    ...prev,
                    newFeature: { ...(prev?.newFeature || {}), image: e.target.value }
                  }))}
                  value={content?.newFeature?.image || ''}
                />
              </div>
              <div className="flex justify-end mt-4">
                <button
                  onClick={() => {
                    const nf = content?.newFeature || {};
                    if (!nf.title || !nf.description || !nf.icon || !nf.color) {
                      toast.error('Please fill all required fields');
                      return;
                    }
                    addNewItem('feature', { ...nf, isActive: true });
                    setContent(prev => ({ ...prev, newFeature: {} }));
                  }}
                  className="px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:shadow-xl transition-all duration-300 flex items-center gap-2 transform hover:-translate-y-0.5"
                >
                  <FiPlus />
                  Create Feature
                </button>
              </div>
            </div>

            {/* Features List */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Existing Features</h3>
              {content.features?.map((feature, index) => (
                <motion.div
                  key={feature._id || index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl flex items-center justify-center flex-shrink-0">
                      {feature.icon ? <div className="text-white text-xl">{feature.icon}</div> : <FiStar className="text-white text-xl" />}
                    </div>
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        value={feature.title}
                        onChange={(e) => {
                          const updatedFeatures = [...content.features];
                          updatedFeatures[index] = { ...updatedFeatures[index], title: e.target.value };
                          setContent(prev => ({ ...prev, features: updatedFeatures }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                        placeholder="Feature title"
                      />
                      <input
                        type="text"
                        value={feature.icon}
                        onChange={(e) => {
                          const updatedFeatures = [...content.features];
                          updatedFeatures[index] = { ...updatedFeatures[index], icon: e.target.value };
                          setContent(prev => ({ ...prev, features: updatedFeatures }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                        placeholder="Icon name"
                      />
                      <input
                        type="text"
                        value={feature.color}
                        onChange={(e) => {
                          const updatedFeatures = [...content.features];
                          updatedFeatures[index] = { ...updatedFeatures[index], color: e.target.value };
                          setContent(prev => ({ ...prev, features: updatedFeatures }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all md:col-span-2"
                        placeholder="Color class"
                      />
                      <textarea
                        value={feature.description}
                        onChange={(e) => {
                          const updatedFeatures = [...content.features];
                          updatedFeatures[index] = { ...updatedFeatures[index], description: e.target.value };
                          setContent(prev => ({ ...prev, features: updatedFeatures }));
                        }}
                        rows={3}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all md:col-span-2"
                        placeholder="Feature description"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateItem('feature', feature._id, content.features[index])}
                        className="p-3 bg-blue-100 text-blue-600 rounded-xl hover:bg-blue-200 transition-colors"
                        title="Save changes"
                      >
                        <FiSave />
                      </button>
                      <button
                        onClick={() => deleteItem('feature', feature._id)}
                        className="p-3 bg-red-100 text-red-600 rounded-xl hover:bg-red-200 transition-colors"
                        title="Delete feature"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case 'about':
        return (
          <div className="p-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-lg">
                  <FiAlignLeft className="text-white text-xl" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                    About Section
                  </h2>
                  <p className="text-sm text-gray-500">Tell your organization's story</p>
                </div>
              </div>
              <button
                onClick={() => saveChanges('about', content.about)}
                className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl hover:shadow-xl transition-all duration-300 flex items-center gap-2 transform hover:-translate-y-0.5"
              >
                <FiSave />
                Save Changes
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-gradient-to-br from-gray-50 to-white p-6 rounded-xl border border-gray-200">
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                  <FiType className="text-emerald-600" />
                  Title
                </label>
                <input
                  type="text"
                  value={content.about?.title || ''}
                  onChange={(e) => setContent(prev => ({
                    ...prev,
                    about: { ...prev.about, title: e.target.value }
                  }))}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                  placeholder="About Us"
                />
              </div>

              <div className="bg-gradient-to-br from-gray-50 to-white p-6 rounded-xl border border-gray-200 lg:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                  <FiAlignLeft className="text-emerald-600" />
                  Description
                </label>
                <textarea
                  value={content.about?.description || ''}
                  onChange={(e) => setContent(prev => ({
                    ...prev,
                    about: { ...prev.about, description: e.target.value }
                  }))}
                  rows={8}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                  placeholder="Write about your organization..."
                />
              </div>
            </div>

            {/* Character count */}
            <div className="mt-4 text-right text-sm text-gray-500">
              {content.about?.description?.length || 0} characters
            </div>
          </div>
        );

      case 'stats':
        return (
          <div className="p-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-600 rounded-xl flex items-center justify-center shadow-lg">
                  <FiTrendingUp className="text-white text-xl" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                    Statistics
                  </h2>
                  <p className="text-sm text-gray-500">Showcase your impact with numbers</p>
                </div>
              </div>
              <button
                onClick={() => addNewItem('stat', {
                  label: 'New Metric',
                  value: '0',
                  icon: 'FiTrendingUp',
                  isActive: true
                })}
                className="px-6 py-3 bg-gradient-to-r from-orange-500 to-red-600 text-white rounded-xl hover:shadow-xl transition-all duration-300 flex items-center gap-2 transform hover:-translate-y-0.5"
              >
                <FiPlus />
                Add Stat
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {content.stats?.map((stat, index) => (
                <motion.div
                  key={stat._id || index}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-orange-500 to-red-600 rounded-xl flex items-center justify-center flex-shrink-0">
                      {stat.icon ? <div className="text-white text-xl">{stat.icon}</div> : <FiTrendingUp className="text-white text-xl" />}
                    </div>
                    <div className="flex-1 space-y-3">
                      <input
                        type="text"
                        value={stat.label}
                        onChange={(e) => {
                          const updated = [...content.stats];
                          updated[index] = { ...updated[index], label: e.target.value };
                          setContent(prev => ({ ...prev, stats: updated }));
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all"
                        placeholder="Label"
                      />
                      <input
                        type="text"
                        value={stat.value}
                        onChange={(e) => {
                          const updated = [...content.stats];
                          updated[index] = { ...updated[index], value: e.target.value };
                          setContent(prev => ({ ...prev, stats: updated }));
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all"
                        placeholder="Value"
                      />
                      <input
                        type="text"
                        value={stat.icon}
                        onChange={(e) => {
                          const updated = [...content.stats];
                          updated[index] = { ...updated[index], icon: e.target.value };
                          setContent(prev => ({ ...prev, stats: updated }));
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all"
                        placeholder="Icon"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateItem('stat', stat._id, content.stats[index])}
                        className="p-2 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200 transition-colors"
                      >
                        <FiSave />
                      </button>
                      <button
                        onClick={() => deleteItem('stat', stat._id)}
                        className="p-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200 transition-colors"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case 'testimonials':
        return (
          <div className="p-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-r from-yellow-500 to-amber-600 rounded-xl flex items-center justify-center shadow-lg">
                  <FiAward className="text-white text-xl" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                    Testimonials
                  </h2>
                  <p className="text-sm text-gray-500">Share what people say about you</p>
                </div>
              </div>
              <button
                onClick={() => addNewItem('testimonial', {
                  name: 'New Person',
                  role: 'Role',
                  content: 'Testimonial content',
                  rating: 5,
                  isActive: true
                })}
                className="px-6 py-3 bg-gradient-to-r from-yellow-500 to-amber-600 text-white rounded-xl hover:shadow-xl transition-all duration-300 flex items-center gap-2 transform hover:-translate-y-0.5"
              >
                <FiPlus />
                Add Testimonial
              </button>
            </div>

            <div className="space-y-4">
              {content.testimonials?.map((testimonial, index) => (
                <motion.div
                  key={testimonial._id || index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-yellow-500 to-amber-600 rounded-xl flex items-center justify-center flex-shrink-0">
                      <FiUser className="text-white text-xl" />
                    </div>
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        value={testimonial.name}
                        onChange={(e) => {
                          const updated = [...content.testimonials];
                          updated[index] = { ...updated[index], name: e.target.value };
                          setContent(prev => ({ ...prev, testimonials: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all"
                        placeholder="Name"
                      />
                      <input
                        type="text"
                        value={testimonial.role}
                        onChange={(e) => {
                          const updated = [...content.testimonials];
                          updated[index] = { ...updated[index], role: e.target.value };
                          setContent(prev => ({ ...prev, testimonials: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all"
                        placeholder="Role"
                      />
                      <textarea
                        value={testimonial.content}
                        onChange={(e) => {
                          const updated = [...content.testimonials];
                          updated[index] = { ...updated[index], content: e.target.value };
                          setContent(prev => ({ ...prev, testimonials: updated }));
                        }}
                        rows={3}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all md:col-span-2"
                        placeholder="Testimonial content"
                      />
                      <div className="flex items-center gap-2">
                        <label className="text-sm text-gray-600">Rating:</label>
                        <select
                          value={testimonial.rating}
                          onChange={(e) => {
                            const updated = [...content.testimonials];
                            updated[index] = { ...updated[index], rating: parseInt(e.target.value) };
                            setContent(prev => ({ ...prev, testimonials: updated }));
                          }}
                          className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all"
                        >
                          {[1, 2, 3, 4, 5].map(rating => (
                            <option key={rating} value={rating}>{rating} Stars</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateItem('testimonial', testimonial._id, content.testimonials[index])}
                        className="p-3 bg-blue-100 text-blue-600 rounded-xl hover:bg-blue-200 transition-colors"
                      >
                        <FiSave />
                      </button>
                      <button
                        onClick={() => deleteItem('testimonial', testimonial._id)}
                        className="p-3 bg-red-100 text-red-600 rounded-xl hover:bg-red-200 transition-colors"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case 'focusAreas':
        return (
          <div className="p-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                  <FiTarget className="text-white text-xl" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                    Focus Areas
                  </h2>
                  <p className="text-sm text-gray-500">Define your key areas of impact</p>
                </div>
              </div>
              <button
                onClick={() => addNewItem('focusArea', {
                  title: 'New Focus Area',
                  description: 'Focus area description',
                  icon: 'FiTarget',
                  color: 'from-cyan-400 to-blue-500',
                  isActive: true
                })}
                className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-xl hover:shadow-xl transition-all duration-300 flex items-center gap-2 transform hover:-translate-y-0.5"
              >
                <FiPlus />
                Add Focus Area
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              {content.focusAreas?.map((area, index) => (
                <motion.div
                  key={area._id || index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
                      {area.icon ? <div className="text-white text-xl">{area.icon}</div> : <FiTarget className="text-white text-xl" />}
                    </div>
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        value={area.title}
                        onChange={(e) => {
                          const updated = [...content.focusAreas];
                          updated[index] = { ...updated[index], title: e.target.value };
                          setContent(prev => ({ ...prev, focusAreas: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all"
                        placeholder="Focus area title"
                      />
                      <input
                        type="text"
                        value={area.icon}
                        onChange={(e) => {
                          const updated = [...content.focusAreas];
                          updated[index] = { ...updated[index], icon: e.target.value };
                          setContent(prev => ({ ...prev, focusAreas: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all"
                        placeholder="Icon name"
                      />
                      <input
                        type="text"
                        value={area.color || ''}
                        onChange={(e) => {
                          const updated = [...content.focusAreas];
                          updated[index] = { ...updated[index], color: e.target.value };
                          setContent(prev => ({ ...prev, focusAreas: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all md:col-span-2"
                        placeholder="Color class"
                      />
                      <textarea
                        value={area.description}
                        onChange={(e) => {
                          const updated = [...content.focusAreas];
                          updated[index] = { ...updated[index], description: e.target.value };
                          setContent(prev => ({ ...prev, focusAreas: updated }));
                        }}
                        rows={3}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all md:col-span-2"
                        placeholder="Focus area description"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateItem('focusArea', area._id, content.focusAreas[index])}
                        className="p-3 bg-blue-100 text-blue-600 rounded-xl hover:bg-blue-200 transition-colors"
                      >
                        <FiSave />
                      </button>
                      <button
                        onClick={() => deleteItem('focusArea', area._id)}
                        className="p-3 bg-red-100 text-red-600 rounded-xl hover:bg-red-200 transition-colors"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case 'projects':
        return (
          <div className="p-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                  <FiGlobe className="text-white text-xl" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                    Projects
                  </h2>
                  <p className="text-sm text-gray-500">Manage your ongoing projects</p>
                </div>
              </div>
              <button
                onClick={() => addNewItem('project', {
                  title: 'New Project',
                  icon: 'FiGlobe',
                  progress: 0,
                  donors: 0,
                  color: 'from-indigo-400 to-purple-500',
                  location: 'Location',
                  status: 'Ongoing',
                  image: '',
                  isActive: true
                })}
                className="px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-xl hover:shadow-xl transition-all duration-300 flex items-center gap-2 transform hover:-translate-y-0.5"
              >
                <FiPlus />
                Add Project
              </button>
            </div>

            <div className="space-y-4">
              {content.projects?.map((project, index) => (
                <motion.div
                  key={project._id || index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
                      {project.icon ? <div className="text-white text-xl">{project.icon}</div> : <FiGlobe className="text-white text-xl" />}
                    </div>
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
                      <input
                        type="text"
                        value={project.title}
                        onChange={(e) => {
                          const updated = [...content.projects];
                          updated[index] = { ...updated[index], title: e.target.value };
                          setContent(prev => ({ ...prev, projects: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                        placeholder="Project title"
                      />
                      <input
                        type="text"
                        value={project.location || ''}
                        onChange={(e) => {
                          const updated = [...content.projects];
                          updated[index] = { ...updated[index], location: e.target.value };
                          setContent(prev => ({ ...prev, projects: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                        placeholder="Location"
                      />
                      <input
                        type="text"
                        value={project.status || ''}
                        onChange={(e) => {
                          const updated = [...content.projects];
                          updated[index] = { ...updated[index], status: e.target.value };
                          setContent(prev => ({ ...prev, projects: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                        placeholder="Status"
                      />
                      <input
                        type="number"
                        value={project.progress || 0}
                        onChange={(e) => {
                          const updated = [...content.projects];
                          updated[index] = { ...updated[index], progress: parseInt(e.target.value) || 0 };
                          setContent(prev => ({ ...prev, projects: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                        placeholder="Progress (%)"
                      />
                      <input
                        type="number"
                        value={project.donors || 0}
                        onChange={(e) => {
                          const updated = [...content.projects];
                          updated[index] = { ...updated[index], donors: parseInt(e.target.value) || 0 };
                          setContent(prev => ({ ...prev, projects: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                        placeholder="Donors"
                      />
                      <input
                        type="text"
                        value={project.image}
                        onChange={(e) => {
                          const updated = [...content.projects];
                          updated[index] = { ...updated[index], image: e.target.value };
                          setContent(prev => ({ ...prev, projects: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                        placeholder="Image URL"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateItem('project', project._id, content.projects[index])}
                        className="p-3 bg-blue-100 text-blue-600 rounded-xl hover:bg-blue-200 transition-colors"
                      >
                        <FiSave />
                      </button>
                      <button
                        onClick={() => deleteItem('project', project._id)}
                        className="p-3 bg-red-100 text-red-600 rounded-xl hover:bg-red-200 transition-colors"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case 'partners':
        return (
          <div className="p-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-r from-teal-500 to-green-600 rounded-xl flex items-center justify-center shadow-lg">
                  <FiUsers className="text-white text-xl" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                    Trusted Partners
                  </h2>
                  <p className="text-sm text-gray-500">Showcase your partners and collaborators</p>
                </div>
              </div>
              <button
                onClick={() => addNewItem('partner', {
                  name: 'New Partner',
                  logo: 'https://example.com/logo.png',
                  website: '',
                  isActive: true
                })}
                className="px-6 py-3 bg-gradient-to-r from-teal-500 to-green-600 text-white rounded-xl hover:shadow-xl transition-all duration-300 flex items-center gap-2 transform hover:-translate-y-0.5"
              >
                <FiPlus />
                Add Partner
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {content.partners?.map((partner, index) => (
                <motion.div
                  key={partner._id || index}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-start gap-4">
                    {partner.logo && (
                      <img
                        src={partner.logo}
                        alt={partner.name}
                        className="w-16 h-16 object-contain rounded-xl bg-white p-2 border border-gray-200"
                      />
                    )}
                    <div className="flex-1 space-y-3">
                      <input
                        type="text"
                        value={partner.name}
                        onChange={(e) => {
                          const updated = [...content.partners];
                          updated[index] = { ...updated[index], name: e.target.value };
                          setContent(prev => ({ ...prev, partners: updated }));
                        }}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all"
                        placeholder="Partner name"
                      />
                      <input
                        type="text"
                        value={partner.logo || ''}
                        onChange={(e) => {
                          const updated = [...content.partners];
                          updated[index] = { ...updated[index], logo: e.target.value };
                          setContent(prev => ({ ...prev, partners: updated }));
                        }}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all"
                        placeholder="Logo URL"
                      />
                      <input
                        type="text"
                        value={partner.website || ''}
                        onChange={(e) => {
                          const updated = [...content.partners];
                          updated[index] = { ...updated[index], website: e.target.value };
                          setContent(prev => ({ ...prev, partners: updated }));
                        }}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition-all"
                        placeholder="Website URL"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateItem('partner', partner._id, content.partners[index])}
                        className="p-3 bg-blue-100 text-blue-600 rounded-xl hover:bg-blue-200 transition-colors"
                      >
                        <FiSave />
                      </button>
                      <button
                        onClick={() => deleteItem('partner', partner._id)}
                        className="p-3 bg-red-100 text-red-600 rounded-xl hover:bg-red-200 transition-colors"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case 'news':
        return (
          <div className="p-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-r from-pink-500 to-rose-600 rounded-xl flex items-center justify-center shadow-lg">
                  <FiCalendar className="text-white text-xl" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                    News & Events
                  </h2>
                  <p className="text-sm text-gray-500">Keep your audience updated</p>
                </div>
              </div>
              <button
                onClick={() => addNewItem('news', {
                  title: 'New Announcement',
                  date: new Date().toLocaleDateString('en-US'),
                  type: 'Event',
                  image: '',
                  isActive: true
                })}
                className="px-6 py-3 bg-gradient-to-r from-pink-500 to-rose-600 text-white rounded-xl hover:shadow-xl transition-all duration-300 flex items-center gap-2 transform hover:-translate-y-0.5"
              >
                <FiPlus />
                Add News / Event
              </button>
            </div>

            <div className="space-y-4">
              {content.newsEvents?.map((item, index) => (
                <motion.div
                  key={item._id || index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-gradient-to-br from-gray-50 to-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all duration-300"
                >
                  <div className="flex items-start gap-4">
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-20 h-20 object-cover rounded-xl border border-gray-200"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    )}
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => {
                          const updated = [...content.newsEvents];
                          updated[index] = { ...updated[index], title: e.target.value };
                          setContent(prev => ({ ...prev, newsEvents: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition-all md:col-span-2"
                        placeholder="Title"
                      />
                      <input
                        type="text"
                        value={item.date || ''}
                        onChange={(e) => {
                          const updated = [...content.newsEvents];
                          updated[index] = { ...updated[index], date: e.target.value };
                          setContent(prev => ({ ...prev, newsEvents: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition-all"
                        placeholder="Date"
                      />
                      <input
                        type="text"
                        value={item.type || ''}
                        onChange={(e) => {
                          const updated = [...content.newsEvents];
                          updated[index] = { ...updated[index], type: e.target.value };
                          setContent(prev => ({ ...prev, newsEvents: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition-all"
                        placeholder="Type"
                      />
                      <input
                        type="text"
                        value={item.image || ''}
                        onChange={(e) => {
                          const updated = [...content.newsEvents];
                          updated[index] = { ...updated[index], image: e.target.value };
                          setContent(prev => ({ ...prev, newsEvents: updated }));
                        }}
                        className="px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition-all md:col-span-4"
                        placeholder="Image URL"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateItem('news', item._id, content.newsEvents[index])}
                        className="p-3 bg-blue-100 text-blue-600 rounded-xl hover:bg-blue-200 transition-colors"
                      >
                        <FiSave />
                      </button>
                      <button
                        onClick={() => deleteItem('news', item._id)}
                        className="p-3 bg-red-100 text-red-600 rounded-xl hover:bg-red-200 transition-colors"
                      >
                        <FiTrash2 />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case 'visibility':
        return (
          <div className="p-8">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gradient-to-r from-gray-600 to-gray-800 rounded-xl flex items-center justify-center shadow-lg">
                  <FiEye className="text-white text-xl" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
                    Section Visibility
                  </h2>
                  <p className="text-sm text-gray-500">Control which sections are visible</p>
                </div>
              </div>
              <button
                onClick={() => saveChanges('visibility', content.sectionVisibility)}
                className="px-6 py-3 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-xl hover:shadow-xl transition-all duration-300 flex items-center gap-2 transform hover:-translate-y-0.5"
              >
                <FiSave />
                Save Settings
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(content.sectionVisibility || {}).map(([section, isVisible]) => (
                <motion.div
                  key={section}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-6 rounded-xl border-2 transition-all duration-300 ${isVisible
                    ? 'bg-gradient-to-br from-emerald-50 to-green-50 border-emerald-200'
                    : 'bg-gradient-to-br from-gray-50 to-gray-100 border-gray-200'
                    }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-3 rounded-xl ${isVisible ? 'bg-emerald-500' : 'bg-gray-400'}`}>
                        {isVisible ? <FiEye className="text-white" /> : <FiEyeOff className="text-white" />}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 capitalize">
                          {section.replace(/([A-Z])/g, ' $1').trim()}
                        </h3>
                        <p className="text-sm text-gray-500">
                          {isVisible ? 'Visible to visitors' : 'Hidden from visitors'}
                        </p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isVisible}
                        onChange={(e) => {
                          setContent(prev => ({
                            ...prev,
                            sectionVisibility: {
                              ...prev.sectionVisibility,
                              [section]: e.target.checked
                            }
                          }));
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-14 h-7 bg-gray-300 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-emerald-600"></div>
                    </label>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        );

      default:
        return null;
    }
  }
};

export default LandingPageManagement;