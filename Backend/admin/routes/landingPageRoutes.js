import express from "express";
import {
  getLandingPageContent,
  updateHeroSection,
  addFeature,
  updateFeature,
  deleteFeature,
  updateAboutSection,
  addTestimonial,
  updateTestimonial,
  deleteTestimonial,
  updateSectionVisibility,
  bulkUpdateContent,
  addFocusArea,
  updateFocusArea,
  deleteFocusArea,
  addProject,
  updateProject,
  deleteProject,
  addStat,
  updateStat,
  deleteStat,
  addPartner,
  updatePartner,
  deletePartner,
  addNews,
  updateNews,
  deleteNews
} from "../controllers/landingPageController.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";
import { roleMiddleware } from "../../middleware/roleMiddleware.js";

const router = express.Router();

// Apply admin authentication middleware to all routes
// You'll need to create or import your existing auth middleware

// GET landing page content (public endpoint for frontend)
router.get("/content", getLandingPageContent);

// HERO SECTION ROUTES
router.put("/hero", authMiddleware, roleMiddleware("admin"), updateHeroSection);

// FEATURES ROUTES
router.post("/features", authMiddleware, roleMiddleware("admin"), addFeature);
router.put("/features/:featureId", authMiddleware, roleMiddleware("admin"), updateFeature);
router.delete("/features/:featureId", authMiddleware, roleMiddleware("admin"), deleteFeature);

// ABOUT SECTION ROUTES
router.put("/about", authMiddleware, roleMiddleware("admin"), updateAboutSection);

// TESTIMONIALS ROUTES
router.post("/testimonials", authMiddleware, roleMiddleware("admin"), addTestimonial);
router.put("/testimonials/:testimonialId", authMiddleware, roleMiddleware("admin"), updateTestimonial);
router.delete("/testimonials/:testimonialId", authMiddleware, roleMiddleware("admin"), deleteTestimonial);

// FOCUS AREAS ROUTES
router.post("/focus-areas", authMiddleware, roleMiddleware("admin"), addFocusArea);
router.put("/focus-areas/:areaId", authMiddleware, roleMiddleware("admin"), updateFocusArea);
router.delete("/focus-areas/:areaId", authMiddleware, roleMiddleware("admin"), deleteFocusArea);

// PROJECTS ROUTES
router.post("/projects", authMiddleware, roleMiddleware("admin"), addProject);
router.put("/projects/:projectId", authMiddleware, roleMiddleware("admin"), updateProject);
router.delete("/projects/:projectId", authMiddleware, roleMiddleware("admin"), deleteProject);

// STATS ROUTES
router.post("/stats", authMiddleware, roleMiddleware("admin"), addStat);
router.put("/stats/:statId", authMiddleware, roleMiddleware("admin"), updateStat);
router.delete("/stats/:statId", authMiddleware, roleMiddleware("admin"), deleteStat);

// PARTNERS ROUTES
router.post("/partners", authMiddleware, roleMiddleware("admin"), addPartner);
router.put("/partners/:partnerId", authMiddleware, roleMiddleware("admin"), updatePartner);
router.delete("/partners/:partnerId", authMiddleware, roleMiddleware("admin"), deletePartner);

// NEWS & EVENTS ROUTES
router.post("/news", authMiddleware, roleMiddleware("admin"), addNews);
router.put("/news/:newsId", authMiddleware, roleMiddleware("admin"), updateNews);
router.delete("/news/:newsId", authMiddleware, roleMiddleware("admin"), deleteNews);

// SECTION VISIBILITY ROUTES
router.put("/visibility", authMiddleware, roleMiddleware("admin"), updateSectionVisibility);

// BULK UPDATE ROUTES
router.put("/bulk-update", authMiddleware, roleMiddleware("admin"), bulkUpdateContent);

export default router;
