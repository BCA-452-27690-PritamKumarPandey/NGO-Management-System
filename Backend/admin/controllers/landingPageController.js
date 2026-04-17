import mongoose from "mongoose";
import LandingPage from "../../models/LandingPage.js";
import { createNotification } from '../../utils/notifications.js';

/**
 * Landing Page Controller
 * ---------------------
 * Handles CRUD operations for landing page content management.
 * Only admin users can modify landing page content.
 */

// Get current landing page content
export const getLandingPageContent = async (req, res) => {
  try {
    let content = await LandingPage.findOne().sort({ lastUpdated: -1 });

    if (!content) {
      // Create default content if none exists, with required fields
      content = await LandingPage.create({
        hero: {
          backgroundImage: "https://via.placeholder.com/1200x600?text=Hero+Background"
        },
        about: {
          description: "We are committed to driving sustainable change across communities by mobilizing donors, volunteers, and partners."
        }
      });
    }

    res.status(200).json({
      success: true,
      data: content,
      message: "Landing page content retrieved successfully"
    });
  } catch (error) {
    console.error("Error fetching landing page content:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch landing page content"
    });
  }
};

// Update hero section
export const updateHeroSection = async (req, res) => {
  try {
    const { title, subtitle, ctaText, ctaLink, backgroundImage, isActive } = req.body;

    let content = await LandingPage.findOne();
    if (!content) {
      // Initialize with required defaults to satisfy schema
      content = await LandingPage.create({
        hero: {
          backgroundImage: backgroundImage || "https://via.placeholder.com/1200x600?text=Hero+Background"
        },
        about: {
          description: "About content pending."
        }
      });
    }

    content.hero = {
      ...content.hero,
      title,
      subtitle,
      ctaText,
      ctaLink,
      backgroundImage,
      isActive: isActive !== undefined ? isActive : content.hero?.isActive
    };

    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;

    await content.save();

    // Create notification for content update
    await createNotification({
      userId: req.user.id,
      title: "Hero Section Updated",
      message: `Hero section has been updated successfully`,
      type: "success"
    });

    res.status(200).json({
      success: true,
      data: content.hero,
      message: "Hero section updated successfully"
    });
  } catch (error) {
    console.error("Error updating hero section:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update hero section"
    });
  }
};

// Add new feature
export const addFeature = async (req, res) => {
  try {
    const { title, description, icon, color, image, imageAlt, isActive, order } = req.body;

    let content = await LandingPage.findOne();
    if (!content) {
      content = await LandingPage.create({ features: [] });
    }

    const newFeature = {
      title,
      description,
      icon,
      color,
      image,
      imageAlt,
      isActive: isActive !== undefined ? isActive : true,
      order: order || content.features.length
    };

    content.features.push(newFeature);
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;

    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Feature Added",
      message: `New feature "${title}" has been added`,
      type: "success"
    });

    res.status(201).json({
      success: true,
      data: newFeature,
      message: "Feature added successfully"
    });
  } catch (error) {
    console.error("Error adding feature:", error);
    res.status(500).json({
      success: false,
      message: "Failed to add feature"
    });
  }
};

// Update feature
export const updateFeature = async (req, res) => {
  try {
    const { featureId } = req.params;
    const updateData = req.body;

    let content = await LandingPage.findOne();
    if (!content) {
      return res.status(404).json({
        success: false,
        message: "Landing page content not found"
      });
    }

    const featureIndex = content.features.findIndex(f => f._id.toString() === featureId);
    if (featureIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Feature not found"
      });
    }

    content.features[featureIndex] = {
      ...content.features[featureIndex],
      ...updateData
    };

    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;

    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Feature Updated",
      message: `Feature "${updateData.title || content.features[featureIndex].title}" has been updated`,
      type: "success"
    });

    res.status(200).json({
      success: true,
      data: content.features[featureIndex],
      message: "Feature updated successfully"
    });
  } catch (error) {
    console.error("Error updating feature:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update feature"
    });
  }
};

// Delete feature
export const deleteFeature = async (req, res) => {
  try {
    const { featureId } = req.params;

    let content = await LandingPage.findOne();
    if (!content) {
      return res.status(404).json({
        success: false,
        message: "Landing page content not found"
      });
    }

    const featureIndex = content.features.findIndex(f => f._id.toString() === featureId);
    if (featureIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Feature not found"
      });
    }

    const deletedFeature = content.features[featureIndex];
    content.features.splice(featureIndex, 1);
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;

    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Feature Deleted",
      message: `Feature "${deletedFeature.title}" has been deleted`,
      type: "warning"
    });

    res.status(200).json({
      success: true,
      message: "Feature deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting feature:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete feature"
    });
  }
};

// Update about section
export const updateAboutSection = async (req, res) => {
  try {
    const { title, description, image, imageAlt, isActive } = req.body;

    let content = await LandingPage.findOne();
    if (!content) {
      // Initialize with required defaults to satisfy schema
      content = await LandingPage.create({
        hero: {
          backgroundImage: "https://via.placeholder.com/1200x600?text=Hero+Background"
        },
        about: {
          description: description ?? "We are an NGO focused on impactful projects."
        }
      });
    }

    content.about = {
      ...content.about,
      title,
      description,
      image,
      imageAlt,
      isActive: isActive !== undefined ? isActive : content.about?.isActive
    };

    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;

    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "About Section Updated",
      message: `About section has been updated successfully`,
      type: "success"
    });

    res.status(200).json({
      success: true,
      data: content.about,
      message: "About section updated successfully"
    });
  } catch (error) {
    console.error("Error updating about section:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update about section"
    });
  }
};

// Add testimonial
export const addTestimonial = async (req, res) => {
  try {
    const { name, role, testimonialContent, content: contentBody, rating, image, imageAlt, isActive, order } = req.body;

    let landingPageContent = await LandingPage.findOne();
    if (!landingPageContent) {
      landingPageContent = await LandingPage.create({ testimonials: [] });
    }

    const newTestimonial = {
      name,
      role,
      content: contentBody ?? testimonialContent,
      rating: rating || 5,
      image,
      imageAlt,
      isActive: isActive !== undefined ? isActive : true,
      order: order || landingPageContent.testimonials.length
    };

    landingPageContent.testimonials.push(newTestimonial);
    landingPageContent.lastUpdated = new Date();
    landingPageContent.updatedBy = req.user.id;

    await landingPageContent.save();

    await createNotification({
      userId: req.user.id,
      title: "Testimonial Added",
      message: `New testimonial from "${name}" has been added`,
      type: "success"
    });

    res.status(201).json({
      success: true,
      data: newTestimonial,
      message: "Testimonial added successfully"
    });
  } catch (error) {
    console.error("Error adding testimonial:", error);
    res.status(500).json({
      success: false,
      message: "Failed to add testimonial"
    });
  }
};

// Update testimonial
export const updateTestimonial = async (req, res) => {
  try {
    const { testimonialId } = req.params;
    const updateData = req.body;

    let landingPageContent = await LandingPage.findOne();
    if (!landingPageContent) {
      return res.status(404).json({
        success: false,
        message: "Landing page content not found"
      });
    }

    const testimonialIndex = landingPageContent.testimonials.findIndex(t => t._id.toString() === testimonialId);
    if (testimonialIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Testimonial not found"
      });
    }

    landingPageContent.testimonials[testimonialIndex] = {
      ...landingPageContent.testimonials[testimonialIndex],
      ...updateData
    };

    landingPageContent.lastUpdated = new Date();
    landingPageContent.updatedBy = req.user.id;

    await landingPageContent.save();

    await createNotification({
      userId: req.user.id,
      title: "Testimonial Updated",
      message: `Testimonial from "${updateData.name || landingPageContent.testimonials[testimonialIndex].name}" has been updated`,
      type: "success"
    });

    res.status(200).json({
      success: true,
      data: landingPageContent.testimonials[testimonialIndex],
      message: "Testimonial updated successfully"
    });
  } catch (error) {
    console.error("Error updating testimonial:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update testimonial"
    });
  }
};

// Delete testimonial
export const deleteTestimonial = async (req, res) => {
  try {
    const { testimonialId } = req.params;

    let landingPageContent = await LandingPage.findOne();
    if (!landingPageContent) {
      return res.status(404).json({
        success: false,
        message: "Landing page content not found"
      });
    }

    const testimonialIndex = landingPageContent.testimonials.findIndex(t => t._id.toString() === testimonialId);
    if (testimonialIndex === -1) {
      return res.status(404).json({
        success: false,
        message: "Testimonial not found"
      });
    }

    const deletedTestimonial = landingPageContent.testimonials[testimonialIndex];
    landingPageContent.testimonials.splice(testimonialIndex, 1);
    landingPageContent.lastUpdated = new Date();
    landingPageContent.updatedBy = req.user.id;

    await landingPageContent.save();

    await createNotification({
      userId: req.user.id,
      title: "Testimonial Deleted",
      message: `Testimonial from "${deletedTestimonial.name}" has been deleted`,
      type: "warning"
    });

    res.status(200).json({
      success: true,
      message: "Testimonial deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting testimonial:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete testimonial"
    });
  }
};

// Update section visibility
export const updateSectionVisibility = async (req, res) => {
  try {
    const { sectionVisibility } = req.body;

    let content = await LandingPage.findOne();
    if (!content) {
      content = await LandingPage.create({});
    }

    content.sectionVisibility = {
      ...content.sectionVisibility,
      ...sectionVisibility
    };

    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;

    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Section Visibility Updated",
      message: "Section visibility settings have been updated",
      type: "success"
    });

    res.status(200).json({
      success: true,
      data: content.sectionVisibility,
      message: "Section visibility updated successfully"
    });
  } catch (error) {
    console.error("Error updating section visibility:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update section visibility"
    });
  }
};

// Bulk update landing page content
export const bulkUpdateContent = async (req, res) => {
  try {
    const updateData = req.body;

    let content = await LandingPage.findOne();
    if (!content) {
      content = await LandingPage.create({});
    }

    // Update all sections
    Object.keys(updateData).forEach(key => {
      if (content[key] !== undefined) {
        content[key] = updateData[key];
      }
    });

    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;

    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Landing Page Updated",
      message: "Landing page content has been updated successfully",
      type: "success"
    });

    res.status(200).json({
      success: true,
      data: content,
      message: "Landing page content updated successfully"
    });
  } catch (error) {
    console.error("Error bulk updating content:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update landing page content"
    });
  }
};

// Focus Areas CRUD
export const addFocusArea = async (req, res) => {
  try {
    const { title, description, icon, color, isActive, order } = req.body;

    let content = await LandingPage.findOne();
    if (!content) {
      content = await LandingPage.create({ focusAreas: [] });
    }

    const newArea = {
      title,
      description,
      icon,
      color,
      isActive: isActive !== undefined ? isActive : true,
      order: order || content.focusAreas.length
    };

    content.focusAreas.push(newArea);
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;

    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Focus Area Added",
      message: `New focus area "${title}" has been added`,
      type: "success"
    });

    res.status(201).json({
      success: true,
      data: newArea,
      message: "Focus area added successfully"
    });
  } catch (error) {
    console.error("Error adding focus area:", error);
    res.status(500).json({ success: false, message: "Failed to add focus area" });
  }
};

export const updateFocusArea = async (req, res) => {
  try {
    const { areaId } = req.params;
    const updateData = req.body;

    let content = await LandingPage.findOne();
    if (!content) {
      return res.status(404).json({ success: false, message: "Landing page content not found" });
    }

    const idx = content.focusAreas.findIndex(a => a._id.toString() === areaId);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "Focus area not found" });
    }

    content.focusAreas[idx] = { ...content.focusAreas[idx], ...updateData };
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;
    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Focus Area Updated",
      message: `Focus area "${updateData.title || content.focusAreas[idx].title}" has been updated`,
      type: "success"
    });

    res.status(200).json({ success: true, data: content.focusAreas[idx], message: "Focus area updated successfully" });
  } catch (error) {
    console.error("Error updating focus area:", error);
    res.status(500).json({ success: false, message: "Failed to update focus area" });
  }
};

export const deleteFocusArea = async (req, res) => {
  try {
    const { areaId } = req.params;
    let content = await LandingPage.findOne();
    if (!content) {
      return res.status(404).json({ success: false, message: "Landing page content not found" });
    }

    const idx = content.focusAreas.findIndex(a => a._id.toString() === areaId);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "Focus area not found" });
    }

    const deleted = content.focusAreas[idx];
    content.focusAreas.splice(idx, 1);
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;
    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Focus Area Deleted",
      message: `Focus area "${deleted.title}" has been deleted`,
      type: "warning"
    });

    res.status(200).json({ success: true, message: "Focus area deleted successfully" });
  } catch (error) {
    console.error("Error deleting focus area:", error);
    res.status(500).json({ success: false, message: "Failed to delete focus area" });
  }
};

// Projects CRUD
export const addProject = async (req, res) => {
  try {
    const { title, icon, progress, donors, color, location, status, image, imageAlt, isActive, order } = req.body;

    let content = await LandingPage.findOne();
    if (!content) {
      content = await LandingPage.create({ projects: [] });
    }

    const newProject = {
      title,
      icon,
      progress: progress || 0,
      donors: donors || 0,
      color,
      location,
      status: status || "Ongoing",
      image,
      imageAlt,
      isActive: isActive !== undefined ? isActive : true,
      order: order || content.projects.length
    };

    content.projects.push(newProject);
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;
    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Project Added",
      message: `New project "${title}" has been added`,
      type: "success"
    });

    res.status(201).json({ success: true, data: newProject, message: "Project added successfully" });
  } catch (error) {
    console.error("Error adding project:", error);
    res.status(500).json({ success: false, message: "Failed to add project" });
  }
};

export const updateProject = async (req, res) => {
  try {
    const { projectId } = req.params;
    const updateData = req.body;

    let content = await LandingPage.findOne();
    if (!content) {
      return res.status(404).json({ success: false, message: "Landing page content not found" });
    }

    const idx = content.projects.findIndex(p => p._id.toString() === projectId);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    const current = content.projects[idx];
    const normalizeText = (value, fallback) => {
      const txt = (value ?? fallback ?? '').toString().trim();
      return txt || fallback;
    };
    const normalizeNumber = (value, fallback = 0) => {
      const n = Number(value);
      return Number.isFinite(n) ? n : fallback;
    };

    const merged = {
      title: normalizeText(updateData?.title, current.title || 'New Project'),
      icon: normalizeText(updateData?.icon, current.icon || 'FiGlobe'),
      color: normalizeText(updateData?.color, current.color || 'from-indigo-500 to-purple-600'),
      location: normalizeText(updateData?.location, current.location || 'Location'),
      status: normalizeText(updateData?.status, current.status || 'Ongoing'),
      progress: Math.min(100, Math.max(0, normalizeNumber(updateData?.progress, current.progress ?? 0))),
      donors: Math.max(0, normalizeNumber(updateData?.donors, current.donors ?? 0)),
      image: updateData?.image ?? current.image ?? '',
      imageAlt: updateData?.imageAlt ?? current.imageAlt ?? '',
      isActive: updateData?.isActive !== undefined ? !!updateData.isActive : (current.isActive ?? true),
      order: Math.max(0, normalizeNumber(updateData?.order, current.order ?? idx))
    };

    current.set(merged);
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;
    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Project Updated",
      message: `Project "${merged.title}" has been updated`,
      type: "success"
    });

    res.status(200).json({ success: true, data: current, message: "Project updated successfully" });
  } catch (error) {
    console.error("Error updating project:", error);
    res.status(500).json({
      success: false,
      message: error?.message || "Failed to update project"
    });
  }
};

export const deleteProject = async (req, res) => {
  try {
    const { projectId } = req.params;
    let content = await LandingPage.findOne();
    if (!content) {
      return res.status(404).json({ success: false, message: "Landing page content not found" });
    }

    const idx = content.projects.findIndex(p => p._id.toString() === projectId);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    const deleted = content.projects[idx];
    content.projects.splice(idx, 1);
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;
    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Project Deleted",
      message: `Project "${deleted.title}" has been deleted`,
      type: "warning"
    });

    res.status(200).json({ success: true, message: "Project deleted successfully" });
  } catch (error) {
    console.error("Error deleting project:", error);
    res.status(500).json({ success: false, message: "Failed to delete project" });
  }
};

// Stats CRUD
export const addStat = async (req, res) => {
  try {
    const { label, value, icon, trend, description, isActive, order } = req.body;
    let content = await LandingPage.findOne();
    if (!content) {
      content = await LandingPage.create({ stats: [] });
    }

    const newStat = {
      label,
      value,
      icon,
      trend,
      description,
      isActive: isActive !== undefined ? isActive : true,
      order: order || content.stats.length
    };

    content.stats.push(newStat);
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;
    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Statistic Added",
      message: `New statistic "${label}" has been added`,
      type: "success"
    });

    res.status(201).json({ success: true, data: newStat, message: "Statistic added successfully" });
  } catch (error) {
    console.error("Error adding statistic:", error);
    res.status(500).json({ success: false, message: "Failed to add statistic" });
  }
};

export const updateStat = async (req, res) => {
  try {
    const { statId } = req.params;
    const updateData = req.body;
    let content = await LandingPage.findOne();
    if (!content) {
      return res.status(404).json({ success: false, message: "Landing page content not found" });
    }

    const idx = content.stats.findIndex(s => s._id.toString() === statId);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "Statistic not found" });
    }

    content.stats[idx] = { ...content.stats[idx], ...updateData };
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;
    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Statistic Updated",
      message: `Statistic "${updateData.label || content.stats[idx].label}" has been updated`,
      type: "success"
    });

    res.status(200).json({ success: true, data: content.stats[idx], message: "Statistic updated successfully" });
  } catch (error) {
    console.error("Error updating statistic:", error);
    res.status(500).json({ success: false, message: "Failed to update statistic" });
  }
};

export const deleteStat = async (req, res) => {
  try {
    const { statId } = req.params;
    let content = await LandingPage.findOne();
    if (!content) {
      return res.status(404).json({ success: false, message: "Landing page content not found" });
    }

    const idx = content.stats.findIndex(s => s._id.toString() === statId);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "Statistic not found" });
    }

    const deleted = content.stats[idx];
    content.stats.splice(idx, 1);
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;
    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Statistic Deleted",
      message: `Statistic "${deleted.label}" has been deleted`,
      type: "warning"
    });

    res.status(200).json({ success: true, message: "Statistic deleted successfully" });
  } catch (error) {
    console.error("Error deleting statistic:", error);
    res.status(500).json({ success: false, message: "Failed to delete statistic" });
  }
};

// Partners CRUD
export const addPartner = async (req, res) => {
  try {
    const { name, logo, website, isActive, order } = req.body;
    let content = await LandingPage.findOne();
    if (!content) {
      content = await LandingPage.create({ partners: [] });
    }

    const newPartner = {
      name,
      logo,
      website,
      isActive: isActive !== undefined ? isActive : true,
      order: order || content.partners.length
    };

    content.partners.push(newPartner);
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;
    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Partner Added",
      message: `New partner "${name}" has been added`,
      type: "success"
    });

    res.status(201).json({ success: true, data: newPartner, message: "Partner added successfully" });
  } catch (error) {
    console.error("Error adding partner:", error);
    res.status(500).json({ success: false, message: "Failed to add partner" });
  }
};

export const updatePartner = async (req, res) => {
  try {
    const { partnerId } = req.params;
    const updateData = req.body;
    let content = await LandingPage.findOne();
    if (!content) {
      return res.status(404).json({ success: false, message: "Landing page content not found" });
    }

    const idx = content.partners.findIndex(p => p._id.toString() === partnerId);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "Partner not found" });
    }

    content.partners[idx] = { ...content.partners[idx], ...updateData };
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;
    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Partner Updated",
      message: `Partner "${updateData.name || content.partners[idx].name}" has been updated`,
      type: "success"
    });

    res.status(200).json({ success: true, data: content.partners[idx], message: "Partner updated successfully" });
  } catch (error) {
    console.error("Error updating partner:", error);
    res.status(500).json({ success: false, message: "Failed to update partner" });
  }
};

export const deletePartner = async (req, res) => {
  try {
    const { partnerId } = req.params;
    let content = await LandingPage.findOne();
    if (!content) {
      return res.status(404).json({ success: false, message: "Landing page content not found" });
    }

    const idx = content.partners.findIndex(p => p._id.toString() === partnerId);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "Partner not found" });
    }

    const deleted = content.partners[idx];
    content.partners.splice(idx, 1);
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;
    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "Partner Deleted",
      message: `Partner "${deleted.name}" has been deleted`,
      type: "warning"
    });

    res.status(200).json({ success: true, message: "Partner deleted successfully" });
  } catch (error) {
    console.error("Error deleting partner:", error);
    res.status(500).json({ success: false, message: "Failed to delete partner" });
  }
};

// News & Events CRUD
export const addNews = async (req, res) => {
  try {
    const { title, date, type, image, isActive, order } = req.body;
    let content = await LandingPage.findOne();
    if (!content) {
      content = await LandingPage.create({ newsEvents: [] });
    }

    const newItem = {
      title,
      date,
      type,
      image,
      isActive: isActive !== undefined ? isActive : true,
      order: order || (content.newsEvents?.length || 0)
    };

    content.newsEvents = content.newsEvents || [];
    content.newsEvents.push(newItem);
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;
    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "News Item Added",
      message: `News/Event "${title}" has been added`,
      type: "success"
    });

    res.status(201).json({ success: true, data: newItem, message: "News item added successfully" });
  } catch (error) {
    console.error("Error adding news item:", error);
    res.status(500).json({ success: false, message: "Failed to add news item" });
  }
};

export const updateNews = async (req, res) => {
  try {
    const { newsId } = req.params;
    const updateData = req.body;
    let content = await LandingPage.findOne();
    if (!content) {
      return res.status(404).json({ success: false, message: "Landing page content not found" });
    }

    const idx = (content.newsEvents || []).findIndex(n => n._id.toString() === newsId);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "News item not found" });
    }

    content.newsEvents[idx] = { ...content.newsEvents[idx], ...updateData };
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;
    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "News Item Updated",
      message: `News/Event "${updateData.title || content.newsEvents[idx].title}" has been updated`,
      type: "success"
    });

    res.status(200).json({ success: true, data: content.newsEvents[idx], message: "News item updated successfully" });
  } catch (error) {
    console.error("Error updating news item:", error);
    res.status(500).json({ success: false, message: "Failed to update news item" });
  }
};

export const deleteNews = async (req, res) => {
  try {
    const { newsId } = req.params;
    let content = await LandingPage.findOne();
    if (!content) {
      return res.status(404).json({ success: false, message: "Landing page content not found" });
    }

    const idx = (content.newsEvents || []).findIndex(n => n._id.toString() === newsId);
    if (idx === -1) {
      return res.status(404).json({ success: false, message: "News item not found" });
    }

    const deleted = content.newsEvents[idx];
    content.newsEvents.splice(idx, 1);
    content.lastUpdated = new Date();
    content.updatedBy = req.user.id;
    await content.save();

    await createNotification({
      userId: req.user.id,
      title: "News Item Deleted",
      message: `News/Event "${deleted.title}" has been deleted`,
      type: "warning"
    });

    res.status(200).json({ success: true, message: "News item deleted successfully" });
  } catch (error) {
    console.error("Error deleting news item:", error);
    res.status(500).json({ success: false, message: "Failed to delete news item" });
  }
};
