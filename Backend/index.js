import './config/env.js';
import express from 'express';
import cors from 'cors';
import authRoutes from './idle/routes/authRoutes.js';
import connectDB from './config/db.js';
import donationRoutes from "./donor/routes/donationRoutes.js";
import volunteerRoutes from "./volunteer/routes/volunteerRoutes.js";
import campaignRoutes from "./admin/routes/campaignRoutes.js";
import certificateRoutes from './volunteer/routes/certificateRoutes.js';
import volunteerNeedRoutes from './volunteer/routes/volunteerNeedRoutes.js';
import notificationRoutes from './idle/routes/notificationRoutes.js';
import paymentRoutes from './donor/routes/paymentRoutes.js';
import uploadRoutes from './idle/routes/uploadRoutes.js';
import landingPageRoutes from './admin/routes/landingPageRoutes.js';
import analyticsRoutes from './admin/routes/analyticsRoutes.js';
import socialShareRoutes from './idle/routes/socialShareRoutes.js';
import invoiceRoutes from './donor/routes/invoiceRoutes.js';
import testRoutes from './idle/routes/testRoutes.js';
connectDB();
const app = express();
app.use(cors());
app.use(express.json());
// serve uploaded files
app.use('/uploads', express.static('uploads'));
app.use('/api/auth', authRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/volunteers', volunteerRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/volunteer-needs', volunteerNeedRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/landing-page', landingPageRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/social-share', socialShareRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/test', testRoutes);

const PORT = process.env.PORT || 5000;
// Only start a standalone server when not running as a serverless function
if (!process.env.VERCEL && process.env.NODE_ENV !== 'production') {
    app.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
}

export default app; 