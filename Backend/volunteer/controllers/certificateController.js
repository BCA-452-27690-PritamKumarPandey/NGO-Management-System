import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import { v4 as uuidv4 } from 'uuid';
import Certificate from '../../models/Certificate.js';
import Donation from '../../models/Donation.js';
import { sendMail, certificateIssuedEmailHtml } from '../../utils/email.js';
import User from '../../models/User.js';

/**
 * Certificate Controller
 * ----------------------
 * Creates and manages PDF certificates for donors and volunteers.
 * - Provides preview and generation routines
 * - Stores PDFs under `uploads/certificates`
 *
 * Comments added for clarity; core behavior unchanged.
 */

const CERT_DIR = path.join(process.cwd(), 'uploads', 'certificates');
if (!fs.existsSync(CERT_DIR)) fs.mkdirSync(CERT_DIR, { recursive: true });

// Admin: list all certificates
export const listCertificates = async (req, res) => {
    try {
        const certs = await Certificate.find().populate('recipientUser', 'name email role');
        res.json(certs);
    } catch (err) {
        res.status(500).json({ message: 'Failed to list certificates' });
    }
};

// User: list own certificates
export const myCertificates = async (req, res) => {
    try {
        const certs = await Certificate.find({ recipientUser: req.user._id });
        res.json(certs);
    } catch (err) {
        res.status(500).json({ message: 'Failed to fetch your certificates' });
    }
};

// Preview certificate (return preview data)
export const previewCertificate = async (req, res) => {
    try {
        const cert = await Certificate.findById(req.params.id);
        if (!cert) return res.status(404).json({ message: 'Certificate not found' });
        res.json({
            previewData: cert.previewData || {
                ngoName: cert.ngoName || process.env.NGO_NAME || 'NGO',
                recipientName: cert.recipientName,
                donationId: cert.donationId,
                taskCompletionDate: cert.taskCompletionDate,
                uniqueId: cert.uniqueId,
            }
        });
    } catch (err) {
        res.status(500).json({ message: 'Failed to preview certificate' });
    }
};

// Generate PDF and mark as issued
const generatePdf = (data, outPath) => {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 36 });
        const stream = fs.createWriteStream(outPath);
        doc.pipe(stream);

        // Layout and styling only; issuance/business logic remains unchanged.
        const pageWidth = doc.page.width;
        const pageHeight = doc.page.height;
        const centerX = pageWidth / 2;
        const contentX = 88;
        const contentWidth = pageWidth - 176;
        const ngoName = data.ngoName || process.env.NGO_NAME || 'NGO';
        const recipientName = data.recipientName || 'Recipient';
        const contributionLabel = data.donationId || 'Service';
        const issuedOn = new Date().toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        const completedOn = data.taskCompletionDate
            ? new Date(data.taskCompletionDate).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            })
            : null;

        // Page frame and color accents
        doc.rect(0, 0, pageWidth, pageHeight).fill('#fffdf5');
        doc.rect(18, 18, pageWidth - 36, pageHeight - 36).lineWidth(3).stroke('#0d47a1');
        doc.rect(28, 28, pageWidth - 56, pageHeight - 56).lineWidth(1.5).stroke('#f59e0b');
        doc.roundedRect(40, 40, pageWidth - 80, 42, 10).fill('#0d47a1');
        doc.roundedRect(40, pageHeight - 58, pageWidth - 80, 22, 10).fill('#f6f0dd');

        // Header and logo (fixed coordinates to avoid overlap)
        const logoY = 84;
        if (data.ngoLogo) {
            try {
                doc.image(data.ngoLogo, centerX - 36, logoY, {
                    width: 72,
                    height: 72,
                    fit: [72, 72],
                    align: 'center',
                    valign: 'center'
                });
            } catch (e) {
                // Draw a simple NGO icon when image loading fails.
                doc.circle(centerX, logoY + 36, 34).lineWidth(2).stroke('#0d47a1');
                doc.polygon(
                    [centerX - 14, logoY + 37],
                    [centerX, logoY + 22],
                    [centerX + 14, logoY + 37]
                ).fill('#1d4ed8');
                doc.rect(centerX - 12, logoY + 37, 24, 14).fill('#1d4ed8');
                doc.rect(centerX - 3, logoY + 42, 6, 9).fill('#fffdf5');
            }
        } else {
            doc.circle(centerX, logoY + 36, 34).lineWidth(2).stroke('#0d47a1');
            doc.polygon(
                [centerX - 14, logoY + 37],
                [centerX, logoY + 22],
                [centerX + 14, logoY + 37]
            ).fill('#1d4ed8');
            doc.rect(centerX - 12, logoY + 37, 24, 14).fill('#1d4ed8');
            doc.rect(centerX - 3, logoY + 42, 6, 9).fill('#fffdf5');
        }

        // Top-right verified icon below the blue border.
        const verifiedIconX = pageWidth - 92;
        const verifiedIconY = 96;
        doc.circle(verifiedIconX, verifiedIconY, 10).lineWidth(1.5).stroke('#1d4ed8');
        doc.moveTo(verifiedIconX - 4, verifiedIconY + 1)
            .lineTo(verifiedIconX - 1, verifiedIconY + 4)
            .lineTo(verifiedIconX + 5, verifiedIconY - 3)
            .lineWidth(1.5)
            .stroke('#1d4ed8');

        doc.font('Helvetica-Bold').fontSize(42).fillColor('#1d4ed8').text('Certificate of Appreciation', contentX, 202, {
            width: contentWidth,
            align: 'center'
        });
        doc.moveTo(centerX - 220, 267).lineTo(centerX + 220, 267).lineWidth(2).stroke('#f59e0b');

        doc.font('Helvetica-Bold').fontSize(20).fillColor('#0d47a1').text(ngoName, contentX, 166, { width: contentWidth, align: 'center' });
        doc.font('Helvetica').fontSize(18).fillColor('#334155').text('This certificate is proudly awarded to', contentX, 286, {
            width: contentWidth,
            align: 'center'
        });

        const recipientFontSize = recipientName.length > 24 ? 46 : 50;
        doc.font('Helvetica-Bold').fontSize(recipientFontSize).fillColor('#0f172a').text(recipientName, contentX, 320, {
            width: contentWidth,
            align: 'center'
        });
        const nameWidth = Math.min(doc.widthOfString(recipientName), contentWidth - 40);
        doc.moveTo(centerX - nameWidth / 2, 380).lineTo(centerX + nameWidth / 2, 380).lineWidth(1.5).stroke('#1d4ed8');

        doc.font('Helvetica').fontSize(16).fillColor('#334155').text(
            'In recognition of their valuable contribution to our community',
            contentX,
            394,
            { width: contentWidth, align: 'center' }
        );
        doc.font('Helvetica-Bold').fontSize(20).fillColor('#111827').text(`Contribution: ${contributionLabel}`, contentX, 422, {
            width: contentWidth,
            align: 'center'
        });

        if (completedOn) {
            doc.font('Helvetica').fontSize(13).fillColor('#475569').text(`Completed on: ${completedOn}`, contentX, 448, {
                width: contentWidth,
                align: 'center'
            });
        }

        doc.font('Helvetica').fontSize(11).fillColor('#64748b').text(`Certificate ID: ${data.uniqueId}`, contentX, 466, {
            width: contentWidth,
            align: 'center'
        });

        // Signature/date strip (anchored below content)
        const signatureY = 500;

        doc.moveTo(centerX - 260, signatureY).lineTo(centerX - 85, signatureY).lineWidth(1).stroke('#64748b');
        if (data.adminSignature) {
            try {
                doc.image(data.adminSignature, centerX - 235, signatureY - 24, { width: 120, height: 20, fit: [120, 20] });
            } catch (e) {
                doc.font('Helvetica-Oblique').fontSize(17).fillColor('#1d4ed8').text('A. Administrator', centerX - 255, signatureY - 22, { width: 170, align: 'center' });
            }
        } else {
            doc.font('Helvetica-Oblique').fontSize(17).fillColor('#1d4ed8').text('A. Administrator', centerX - 255, signatureY - 22, { width: 170, align: 'center' });
        }
        doc.font('Helvetica').fontSize(11).fillColor('#334155').text('Administrator Signature', centerX - 260, signatureY + 5, { width: 175, align: 'center' });

        doc.moveTo(centerX + 85, signatureY).lineTo(centerX + 260, signatureY).lineWidth(1).stroke('#64748b');
        doc.font('Helvetica-Bold').fontSize(12).fillColor('#0f172a').text('Issue Date', centerX + 85, signatureY - 14, { width: 175, align: 'center' });
        doc.font('Helvetica').fontSize(11).fillColor('#334155').text(issuedOn, centerX + 85, signatureY + 5, { width: 175, align: 'center' });

        // Footer and quote
        doc.font('Helvetica-Oblique').fontSize(12).fillColor('#475569').text(
            '"Making a difference in our community, one contribution at a time"',
            contentX,
            536,
            { width: contentWidth, align: 'center' }
        );
        doc.font('Helvetica').fontSize(10).fillColor('#64748b').text(
            `This certificate can be verified online at: ${process.env.APP_URL || 'www.ngo-system.com'}/certificates/verify/${data.uniqueId}`,
            contentX,
            556,
            { width: contentWidth, align: 'center' }
        );

        doc.end();
        stream.on('finish', () => resolve());
        stream.on('error', (e) => reject(e));
    });
};

// Admin approve & issue certificate (generate PDF)
export const approveCertificate = async (req, res) => {
    try {
        const cert = await Certificate.findById(req.params.id).populate('recipientUser', 'name email');
        if (!cert) return res.status(404).json({ message: 'Certificate not found' });

        // prepare data
        const uniqueId = cert.uniqueId || uuidv4();
        const filename = `${uniqueId}.pdf`;
        const outPath = path.join(CERT_DIR, filename);

        const data = {
            ngoName: cert.ngoName || process.env.NGO_NAME || 'NGO',
            ngoLogo: cert.ngoLogo || process.env.NGO_LOGO_PATH,
            recipientName: cert.recipientName,
            donationId: cert.donationId,
            taskCompletionDate: cert.taskCompletionDate,
            uniqueId,
            adminSignature: cert.adminSignature || process.env.ADMIN_SIGNATURE_PATH,
        };

        await generatePdf(data, outPath);

        cert.filePath = `/uploads/certificates/${filename}`;
        cert.status = 'issued';
        cert.uniqueId = uniqueId;
        cert.adminId = req.user.id;
        cert.issuedAt = new Date();
        await cert.save();

        // Send email notification to recipient
        if (cert.recipientUser && cert.recipientUser.email) {
            try {
                const certificateUrl = `${process.env.APP_URL || 'http://localhost:3000'}/certificates/mine`;
                const emailHtml = certificateIssuedEmailHtml(
                    cert.recipientUser.name,
                    certificateUrl,
                    cert.donationId ? 'Donation Contribution' : 'Service Contribution',
                    cert.ngoName
                );

                await sendMail({
                    to: cert.recipientUser.email,
                    subject: '🏆 Certificate of Appreciation Issued!',
                    html: emailHtml
                });

                console.log(`Certificate email sent to ${cert.recipientUser.email}`);
            } catch (emailError) {
                console.error('Failed to send certificate email:', emailError);
                // Don't fail the certificate issuance if email fails
            }
        }

        res.json({ message: 'Certificate issued and email sent', certificate: cert });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to issue certificate' });
    }
};

export const rejectCertificate = async (req, res) => {
    try {
        const cert = await Certificate.findByIdAndUpdate(req.params.id, { status: 'rejected' }, { new: true });
        if (!cert) return res.status(404).json({ message: 'Certificate not found' });
        res.json({ message: 'Certificate rejected', certificate: cert });
    } catch (err) {
        res.status(500).json({ message: 'Failed to reject certificate' });
    }
};

export const reissueCertificate = async (req, res) => {
    try {
        const cert = await Certificate.findById(req.params.id);
        if (!cert) return res.status(404).json({ message: 'Certificate not found' });
        // allow re-issue even if already issued
        const uniqueId = cert.uniqueId || uuidv4();
        const filename = `${uniqueId}.pdf`;
        const outPath = path.join(CERT_DIR, filename);

        const data = {
            ngoName: cert.ngoName || process.env.NGO_NAME || 'NGO',
            ngoLogo: cert.ngoLogo || process.env.NGO_LOGO_PATH,
            recipientName: cert.recipientName,
            donationId: cert.donationId,
            taskCompletionDate: cert.taskCompletionDate,
            uniqueId,
            adminSignature: cert.adminSignature || process.env.ADMIN_SIGNATURE_PATH,
        };

        await generatePdf(data, outPath);

        cert.filePath = `/uploads/certificates/${filename}`;
        cert.status = 'issued';
        cert.uniqueId = uniqueId;
        cert.adminId = req.user.id;
        cert.issuedAt = new Date();
        await cert.save();

        res.json({ message: 'Certificate re-issued', certificate: cert });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to re-issue certificate' });
    }
};

export const downloadCertificate = async (req, res) => {
    try {
        const cert = await Certificate.findById(req.params.id);
        if (!cert) return res.status(404).json({ message: 'Certificate not found' });

        // allow if user is recipient or admin
        if (String(cert.recipientUser) !== String(req.user.id) && req.user.role?.toLowerCase() !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to download' });
        }

        if (!cert.filePath) return res.status(400).json({ message: 'Certificate file not generated yet' });

        const abs = path.join(process.cwd(), cert.filePath.replace('/uploads/', 'uploads/'));
        res.download(abs);
    } catch (err) {
        res.status(500).json({ message: 'Failed to download certificate' });
    }
};

// Public verification
export const verifyPublic = async (req, res) => {
    try {
        const cert = await Certificate.findOne({ uniqueId: req.params.uniqueId }).populate('recipientUser', 'name email');
        if (!cert) return res.status(404).json({ valid: false, message: 'Certificate not found' });
        res.json({ valid: cert.status === 'issued', certificate: cert });
    } catch (err) {
        res.status(500).json({ message: 'Verification error' });
    }
};

// Generate and issue certificate directly from a donation (admin)
export const generateFromDonation = async (req, res) => {
    try {
        const donationId = req.params.donationId;
        const donation = await Donation.findById(donationId).populate('donorId assignedTo');
        if (!donation) return res.status(404).json({ message: 'Donation not found' });

        // Allow generation for post-completion states handled by admin workflow.
        const allowedStatuses = new Set(['completed', 'approvedByAdmin', 'verified']);
        if (!allowedStatuses.has(donation.status)) {
            return res.status(400).json({
                message: 'Certificate can only be generated for completed donations. Current status: ' + donation.status
            });
        }

        // Check if certificate already exists for this donation
        const existingCert = await Certificate.findOne({ donationId: donation._id, role: 'Donor' });
        if (existingCert) {
            return res.status(400).json({
                message: 'Certificate already exists for this donation'
            });
        }

        // create certificate for donor
        const uniqueId = `cert_${donation._id}_${new Date().getTime()}`;
        const certDoc = new Certificate({
            ngoName: process.env.NGO_NAME || 'NGO',
            ngoLogo: process.env.NGO_LOGO_PATH,
            recipientName: donation.donorId?.name || 'Donor',
            recipientUser: donation.donorId?._id,
            role: 'Donor',
            donationId: donation._id,
            taskCompletionDate: donation.verifiedAt || donation.completedAt || new Date(),
            uniqueId,
            status: 'issued', // Set to issued since we're generating PDF immediately
        });
        await certDoc.save();

        // now generate PDF immediately
        const filename = `${uniqueId}.pdf`;
        const outPath = path.join(CERT_DIR, filename);
        const data = {
            ngoName: certDoc.ngoName,
            ngoLogo: certDoc.ngoLogo || process.env.NGO_LOGO_PATH,
            recipientName: certDoc.recipientName,
            donationId: certDoc.donationId,
            taskCompletionDate: certDoc.taskCompletionDate,
            uniqueId,
            adminSignature: process.env.ADMIN_SIGNATURE_PATH,
        };

        await generatePdf(data, outPath);

        certDoc.filePath = `/uploads/certificates/${filename}`;
        certDoc.status = 'issued';
        certDoc.adminId = req.user.id;
        certDoc.issuedAt = new Date();
        await certDoc.save();

        // Send email notification to donor
        if (donation.donorId && donation.donorId.email) {
            try {
                const certificateUrl = `${process.env.APP_URL || 'http://localhost:3000'}/certificates/mine`;
                const emailHtml = certificateIssuedEmailHtml(
                    donation.donorId.name,
                    certificateUrl,
                    donation.type || 'General Donation',
                    certDoc.ngoName
                );

                await sendMail({
                    to: donation.donorId.email,
                    subject: '🏆 Certificate of Appreciation Issued!',
                    html: emailHtml
                });

                console.log(`Certificate email sent to donor ${donation.donorId.email}`);
            } catch (emailError) {
                console.error('Failed to send certificate email to donor:', emailError);
                // Don't fail the certificate generation if email fails
            }
        }

        res.json({ message: 'Certificate generated for donor and email sent', certificate: certDoc });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to generate certificate from donation' });
    }
};

// Generate and issue certificate for volunteer from donation (admin)
export const generateFromVolunteer = async (req, res) => {
    try {
        const donationId = req.params.donationId;
        const donation = await Donation.findById(donationId).populate('donorId assignedTo');
        if (!donation) return res.status(404).json({ message: 'Donation not found' });

        // Allow generation for post-completion states handled by admin workflow.
        const allowedStatuses = new Set(['completed', 'approvedByAdmin', 'verified']);
        if (!allowedStatuses.has(donation.status)) {
            return res.status(400).json({
                message: 'Certificate can only be generated for completed donations. Current status: ' + donation.status
            });
        }

        if (!donation.assignedTo) {
            return res.status(400).json({
                message: 'No volunteer assigned to this donation'
            });
        }

        // Check if certificate already exists for this volunteer and donation
        const existingCert = await Certificate.findOne({
            donationId: donation._id,
            recipientUser: donation.assignedTo._id,
            role: 'Volunteer'
        });
        if (existingCert) {
            return res.status(400).json({
                message: 'Certificate already exists for this volunteer'
            });
        }

        // create certificate for volunteer
        const uniqueId = `cert_vol_${donation._id}_${new Date().getTime()}`;
        const certDoc = new Certificate({
            ngoName: process.env.NGO_NAME || 'NGO',
            ngoLogo: process.env.NGO_LOGO_PATH,
            recipientName: donation.assignedTo?.name || 'Volunteer',
            recipientUser: donation.assignedTo?._id,
            role: 'Volunteer',
            donationId: donation._id,
            taskCompletionDate: donation.verifiedAt || donation.completedAt || new Date(),
            uniqueId,
            status: 'issued', // Set to issued since we're generating PDF immediately
        });
        await certDoc.save();

        // now generate PDF immediately
        const filename = `${uniqueId}.pdf`;
        const outPath = path.join(CERT_DIR, filename);
        const data = {
            ngoName: certDoc.ngoName,
            ngoLogo: certDoc.ngoLogo || process.env.NGO_LOGO_PATH,
            recipientName: certDoc.recipientName,
            donationId: certDoc.donationId,
            taskCompletionDate: certDoc.taskCompletionDate,
            uniqueId,
            adminSignature: process.env.ADMIN_SIGNATURE_PATH,
        };

        await generatePdf(data, outPath);

        certDoc.filePath = `/uploads/certificates/${filename}`;
        certDoc.status = 'issued';
        certDoc.adminId = req.user.id;
        certDoc.issuedAt = new Date();
        await certDoc.save();

        // Send email notification to volunteer
        if (donation.assignedTo && donation.assignedTo.email) {
            try {
                const certificateUrl = `${process.env.APP_URL || 'http://localhost:3000'}/certificates/mine`;
                const emailHtml = certificateIssuedEmailHtml(
                    donation.assignedTo.name,
                    certificateUrl,
                    'Volunteer Service',
                    certDoc.ngoName
                );

                await sendMail({
                    to: donation.assignedTo.email,
                    subject: '🏆 Certificate of Appreciation Issued!',
                    html: emailHtml
                });

                console.log(`Certificate email sent to volunteer ${donation.assignedTo.email}`);
            } catch (emailError) {
                console.error('Failed to send certificate email to volunteer:', emailError);
                // Don't fail the certificate generation if email fails
            }
        }

        res.json({ message: 'Certificate generated for volunteer and email sent', certificate: certDoc });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Failed to generate volunteer certificate from donation' });
    }
};

export default {
    listCertificates,
    myCertificates,
    previewCertificate,
    approveCertificate,
    rejectCertificate,
    reissueCertificate,
    downloadCertificate,
    verifyPublic,
    generateFromDonation,
    generateFromVolunteer,
};
