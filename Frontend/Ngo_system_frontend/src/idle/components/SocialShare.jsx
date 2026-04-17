import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { API_BASE_URL } from '../../utils/apiBase';
import { toast } from 'react-hot-toast';
import {
  Share2,
  Facebook,
  Twitter,
  Linkedin,
  MessageCircle,
  Mail,
  Link,
  Copy,
  CheckCircle,
  TrendingUp,
  Users,
  Eye
} from 'lucide-react';

const SocialShare = ({ type, itemId, title, description, imageUrl }) => {
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareData, setShareData] = useState(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  const generateShareContent = async (platform) => {
    try {
      setLoading(true);
      const user = JSON.parse(localStorage.getItem('user'));
      
      const response = await fetch(`${API_BASE_URL}/api/social-share/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`,
        },
        body: JSON.stringify({
          type,
          itemId,
          platform,
          title,
          description,
          imageUrl
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        setShareData(data.data);
        setShowShareModal(true);
        
        // Track share
        await trackShare(data.data.shareId);
      } else {
        toast.error('Failed to generate share content');
      }
    } catch (error) {
      console.error('Error generating share content:', error);
      toast.error('Error generating share content');
    } finally {
      setLoading(false);
    }
  };

  const trackShare = async (shareId) => {
    try {
      await fetch(`${API_BASE_URL}/api/social-share/track/${shareId}`);
    } catch (error) {
      console.error('Error tracking share:', error);
    }
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Link copied to clipboard!');
    } catch (error) {
      toast.error('Failed to copy link');
    }
  };

  const shareOnPlatform = (platformUrl) => {
    window.open(platformUrl, '_blank', 'width=600,height=400');
  };

  const platforms = [
    {
      name: 'Facebook',
      icon: Facebook,
      color: 'bg-blue-600 hover:bg-blue-700',
      key: 'facebook'
    },
    {
      name: 'Twitter',
      icon: Twitter,
      color: 'bg-sky-500 hover:bg-sky-600',
      key: 'twitter'
    },
    {
      name: 'LinkedIn',
      icon: Linkedin,
      color: 'bg-blue-700 hover:bg-blue-800',
      key: 'linkedin'
    },
    {
      name: 'WhatsApp',
      icon: MessageCircle,
      color: 'bg-green-500 hover:bg-green-600',
      key: 'whatsapp'
    },
    {
      name: 'Email',
      icon: Mail,
      color: 'bg-gray-600 hover:bg-gray-700',
      key: 'email'
    },
    {
      name: 'Copy Link',
      icon: Link,
      color: 'bg-purple-600 hover:bg-purple-700',
      key: 'copy_link'
    }
  ];

  return (
    <div className="inline-block">
      {/* Share Button */}
      <button
        onClick={() => setShowShareModal(true)}
        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl"
      >
        <Share2 className="w-4 h-4" />
        Share
      </button>

      {/* Share Modal */}
      {showShareModal && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowShareModal(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Share this {type}</h3>
              <button
                onClick={() => setShowShareModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <Copy className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Content Preview */}
            {title && (
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-2">{title}</h4>
                {description && (
                  <p className="text-sm text-gray-600">{description}</p>
                )}
              </div>
            )}

            {/* Platform Options */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              {platforms.map((platform) => {
                const Icon = platform.icon;
                const platformUrl = shareData?.platformUrls?.[platform.key];
                
                return (
                  <button
                    key={platform.key}
                    onClick={() => {
                      if (platform.key === 'copy_link') {
                        copyToClipboard(shareData?.shareUrl || window.location.href);
                      } else if (platformUrl) {
                        shareOnPlatform(platformUrl);
                      } else {
                        generateShareContent(platform.key);
                      }
                    }}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg text-white font-medium transition-all duration-300 ${platform.color} ${
                      loading ? 'opacity-50 cursor-not-allowed' : 'hover:scale-105'
                    }`}
                    disabled={loading}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{platform.name}</span>
                    {platform.key === 'copy_link' && copied && (
                      <CheckCircle className="w-4 h-4" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Share Stats */}
            {shareData && (
              <div className="border-t pt-4">
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1">
                      <Eye className="w-4 h-4" />
                      <span>{shareData.clicks || 0} views</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      <span>{shareData.conversions || 0} conversions</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <TrendingUp className="w-4 h-4" />
                    <span>Referral: {shareData.referralCode}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Referral Info */}
            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Referral Bonus:</strong> Share with friends and earn rewards when they sign up using your referral code!
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
};

export default SocialShare;
