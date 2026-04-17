import mongoose from "mongoose";

/**
 * Landing Page Content Model
 * -----------------------
 * Stores all dynamic content for the landing page sections.
 * Allows admin to manage hero, features, about, testimonials, and other sections.
 */

const landingPageSchema = new mongoose.Schema(
  {
    // Hero Section
    hero: {
      title: { type: String, required: true, default: "Together We Can Heal Our World" },
      subtitle: {
        type: String,
        required: true,
        default: "Join our global movement for sustainable change. Every donation, every volunteer hour, every action creates ripples of hope across communities worldwide."
      },
      ctaText: { type: String, required: true, default: "Join Our Mission" },
      ctaLink: { type: String, required: true, default: "/signup" },
      backgroundImage: { type: String, required: true },
      isActive: { type: Boolean, default: true }
    },

    // Features Section
    features: [{
      title: { type: String, required: true },
      description: { type: String, required: true },
      icon: { type: String, required: true },
      color: { type: String, required: true },
      image: { type: String },
      imageAlt: { type: String },
      isActive: { type: Boolean, default: true },
      order: { type: Number, default: 0 }
    }],

    // About Section
    about: {
      title: { type: String, required: true, default: "About Our Mission" },
      description: { type: String, required: true },
      image: { type: String },
      imageAlt: { type: String },
      isActive: { type: Boolean, default: true }
    },

    // Statistics Section
    stats: [{
      label: { type: String, required: true },
      value: { type: String, required: true },
      icon: { type: String, required: true },
      trend: { type: String },
      description: { type: String },
      isActive: { type: Boolean, default: true },
      order: { type: Number, default: 0 }
    }],

    // Testimonials Section
    testimonials: [{
      name: { type: String, required: true },
      role: { type: String, required: true },
      content: { type: String, required: true },
      rating: { type: Number, min: 1, max: 5, default: 5 },
      image: { type: String },
      imageAlt: { type: String },
      isActive: { type: Boolean, default: true },
      order: { type: Number, default: 0 }
    }],

    // Focus Areas Section
    focusAreas: [{
      title: { type: String, required: true },
      description: { type: String, required: true },
      icon: { type: String, required: true },
      color: { type: String, required: true },
      isActive: { type: Boolean, default: true },
      order: { type: Number, default: 0 }
    }],

    // Projects Section
    projects: [{
      title: { type: String, required: true },
      icon: { type: String, required: true },
      progress: { type: Number, min: 0, max: 100, default: 0 },
      donors: { type: Number, default: 0 },
      color: { type: String, required: true },
      location: { type: String, required: true },
      status: { type: String, required: true, default: "Ongoing" },
      image: { type: String },
      imageAlt: { type: String },
      isActive: { type: Boolean, default: true },
      order: { type: Number, default: 0 }
    }],

    // Partners Section
    partners: [{
      name: { type: String, required: true },
      logo: { type: String, required: true },
      website: { type: String },
      isActive: { type: Boolean, default: true },
      order: { type: Number, default: 0 }
    }],

    // News & Events Section
    newsEvents: [{
      title: { type: String, required: true },
      date: { type: String, required: true },
      type: { type: String, required: true }, // e.g., 'Event', 'Campaign', 'Report'
      image: { type: String },
      isActive: { type: Boolean, default: true },
      order: { type: Number, default: 0 }
    }],

    // Section Visibility Controls
    sectionVisibility: {
      hero: { type: Boolean, default: true },
      features: { type: Boolean, default: true },
      about: { type: Boolean, default: true },
      stats: { type: Boolean, default: true },
      testimonials: { type: Boolean, default: true },
      focusAreas: { type: Boolean, default: true },
      projects: { type: Boolean, default: true },
      partners: { type: Boolean, default: true },
      newsEvents: { type: Boolean, default: true }
    },

    // Metadata
    lastUpdated: { type: Date, default: Date.now },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }
  },
  { timestamps: true }
);

// Index for efficient queries
landingPageSchema.index({ lastUpdated: -1 });

export default mongoose.model("LandingPage", landingPageSchema);
