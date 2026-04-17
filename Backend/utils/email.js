import nodemailer from "nodemailer";

let transporter = null;

async function ensureTransporter() {
    if (transporter) return transporter;

    // Normalize environment values to avoid whitespace or empty-string issues.
    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpPort = Number(process.env.SMTP_PORT) || 587;
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS?.trim();
    const smtpService = process.env.SMTP_SERVICE?.trim();
    const useGmailService = smtpService === 'gmail' || /@gmail\.com$/i.test(smtpUser || '');

    if (!smtpUser || !smtpPass) {
        throw new Error("SMTP not configured. Set SMTP_USER and SMTP_PASS in your .env file.");
    }

    if (!smtpHost && !useGmailService) {
        throw new Error("SMTP not configured. Set SMTP_HOST (or SMTP_SERVICE=gmail) along with SMTP_USER and SMTP_PASS.");
    }

    console.log('📧 Setting up nodemailer transporter...');
    console.log('📧 SMTP Host:', smtpHost || '(gmail service)');
    console.log('📧 SMTP Port:', smtpPort);
    console.log('📧 SMTP User:', smtpUser);

    try {
        const transportOptions = useGmailService
            ? {
                service: 'gmail',
                auth: { user: smtpUser, pass: smtpPass },
            }
            : {
                host: smtpHost,
                port: smtpPort,
                secure: smtpPort === 465,
                auth: { user: smtpUser, pass: smtpPass },
                tls: { rejectUnauthorized: false },
            };

        transporter = nodemailer.createTransport(transportOptions);

        // Verify connection
        await transporter.verify();
        console.log('✅ Nodemailer transporter verified successfully');
    } catch (err) {
        console.error('❌ Nodemailer setup failed:', err.message);
        if (err.code) console.error('❌ SMTP error code:', err.code);
        if (err.command) console.error('❌ SMTP command:', err.command);
        if (err.response) console.error('❌ SMTP response:', err.response);
        throw new Error(`Nodemailer configuration failed: ${err.message}`);
    }

    return transporter;
}

export async function sendMail({ to, subject, html, text }) {
    const fromEmail = process.env.FROM_EMAIL?.trim();
    const appName = process.env.APP_NAME?.trim();
    const smtpUser = process.env.SMTP_USER?.trim();
    const displayName = appName || "NGO System";
    const from = fromEmail ? `${displayName} <${fromEmail}>` : `${displayName} <${smtpUser}>`;

    try {
        const tr = await ensureTransporter();
        const info = await tr.sendMail({ from, to, subject, html, text });

        console.log('✅ Email sent successfully to:', to);
        console.log('📧 Email subject:', subject);
        console.log('📧 Message ID:', info.messageId);

        return { info };
    } catch (error) {
        console.error('❌ Failed to send email to:', to);
        console.error('❌ Email subject:', subject);
        console.error('❌ Error details:', error.message);

        throw new Error(`Failed to send email to ${to}: ${error.message}`);
    }
}

// Simple OTP email template
export function sendOTPEmail(to, otpCode, type = 'verification') {
    const subject = type === 'login' ? 'Your Login OTP' : 'Your Registration OTP';

    const html = `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5; max-width: 600px; margin: 0 auto;">
            <div style="background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <h2 style="color: #333; margin-bottom: 20px; text-align: center;">
                    ${type === 'login' ? '🔐 Login OTP' : '📝 Registration OTP'}
                </h2>
                <p style="color: #666; line-height: 1.6; text-align: center; margin-bottom: 20px;">
                    Use the code below to ${type === 'login' ? 'sign in' : 'verify your account'}. 
                    It expires in 10 minutes.
                </p>
                <div style="background: #e3f2fd; border: 2px solid #2196f3; padding: 20px; border-radius: 8px; margin: 20px 0; text-align: center;">
                    <p style="margin: 0 0 10px; color: #1976d2; font-weight: bold; font-size: 14px;">
                        YOUR OTP CODE:
                    </p>
                    <div style="font-size: 32px; font-weight: bold; letter-spacing: 6px; color: #333; background: #f8f9fa; padding: 15px; border-radius: 8px;">
                        ${otpCode}
                    </div>
                </div>
                <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 4px; margin-top: 20px;">
                    <p style="margin: 0; color: #856404; font-size: 14px;">
                        <strong>📧 Important:</strong> If you don't see this email in your inbox, check your spam/junk folder.
                    </p>
                </div>
                <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #999; text-align: center;">
                    This is an automated message from NGO System. Please do not reply to this email.
                </div>
            </div>
        </div>
    `;

    const text = `Your OTP code is: ${otpCode}. It expires in 10 minutes. This is a ${type === 'login' ? 'login' : 'registration'} OTP from NGO System.`;

    return sendMail({ to, subject, html, text });
}

// Password reset email template
export function resetPasswordEmailHtml(recipientName, resetUrl, appName = 'NGO System') {
    return `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5; max-width: 600px; margin: 0 auto;">
            <div style="background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <h2 style="color: #333; margin: 0 0 12px; text-align: center;">Reset Your Password</h2>
                <p style="color: #666; line-height: 1.6; margin: 0 0 16px;">Hi ${recipientName},</p>
                <p style="color: #666; line-height: 1.6; margin: 0 0 20px;">
                    We received a request to reset your password for ${appName}. Click the button below to set a new password.
                </p>
                <div style="text-align: center; margin: 24px 0;">
                    <a href="${resetUrl}" style="display: inline-block; background: #1d4ed8; color: #fff; text-decoration: none; padding: 12px 22px; border-radius: 8px; font-weight: 600;">
                        Reset Password
                    </a>
                </div>
                <p style="color: #666; line-height: 1.6; margin: 0 0 8px; font-size: 14px;">This link expires in 1 hour.</p>
                <p style="color: #666; line-height: 1.6; margin: 0; font-size: 14px;">
                    If you did not request this, you can safely ignore this email.
                </p>
            </div>
        </div>
    `;
}

// Certificate issued email template
export function certificateIssuedEmailHtml(recipientName, certificateUrl, certificateType = 'Donation Contribution', ngoName = 'NGO System') {
    return `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5; max-width: 600px; margin: 0 auto;">
            <div style="background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #ffa500; margin: 0; font-size: 48px;">🏆</h1>
                    <h2 style="color: #333; margin: 10px 0 5px; font-size: 28px;">Certificate Issued!</h2>
                    <p style="color: #666; margin: 0; font-size: 16px;">Your Certificate of Appreciation</p>
                </div>
                
                <div style="background: #f0f8ff; border-left: 4px solid #ffa500; padding: 20px; margin: 20px 0; border-radius: 4px;">
                    <p style="color: #333; margin: 0 0 10px; font-weight: bold;">Dear ${recipientName},</p>
                    <p style="color: #666; line-height: 1.6; margin: 0;">
                        We are delighted to recognize your outstanding contribution to ${ngoName}. 
                        Your commitment to ${certificateType} has made a significant impact on our mission.
                    </p>
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${certificateUrl}" style="display: inline-block; background: linear-gradient(135deg, #ffa500, #ff8c00); color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; font-size: 16px; transition: all 0.3s;" onmouseover="this.style.background='linear-gradient(135deg, #ff8c00, #ff7f00)'" onmouseout="this.style.background='linear-gradient(135deg, #ffa500, #ff8c00)'">
                        View Your Certificate →
                    </a>
                </div>
                
                <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 4px; margin: 20px 0;">
                    <p style="margin: 0; color: #856404; font-size: 14px;">
                        <strong>💡 Tip:</strong> You can download your certificate from the 'My Certificates' section in your profile.
                    </p>
                </div>
                
                <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #999;">
                    <p style="margin: 0;">This is an automated message from ${ngoName}. Please do not reply to this email.</p>
                    <p style="margin: 5px 0 0;">Thank you for making a difference! 🤝</p>
                </div>
            </div>
        </div>
    `;
}

// Donation assigned email template
export function donationAssignedEmailHtml(volunteerName, ngoName = 'NGO System') {
    return `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5; max-width: 600px; margin: 0 auto;">
            <div style="background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #4caf50; margin: 0; font-size: 48px;">✅</h1>
                    <h2 style="color: #333; margin: 10px 0 5px; font-size: 28px;">Donation Assigned</h2>
                    <p style="color: #666; margin: 0; font-size: 16px;">Your volunteer task is ready</p>
                </div>
                
                <div style="background: #e8f5e9; border-left: 4px solid #4caf50; padding: 20px; margin: 20px 0; border-radius: 4px;">
                    <p style="color: #333; margin: 0 0 10px; font-weight: bold;">Dear ${volunteerName},</p>
                    <p style="color: #666; line-height: 1.6; margin: 0;">
                        Great news! A donation has been assigned to you. Please log in to your dashboard to view the details and start working on this important task.
                    </p>
                </div>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${process.env.APP_URL || 'http://localhost:3000'}/volunteer" style="display: inline-block; background: linear-gradient(135deg, #4caf50, #45a049); color: white; padding: 12px 30px; text-decoration: none; border-radius: 25px; font-weight: bold; font-size: 16px;">
                        View Assignment →
                    </a>
                </div>
                
                <div style="background: #e3f2fd; border: 1px solid #b3e5fc; padding: 15px; border-radius: 4px; margin: 20px 0;">
                    <p style="margin: 0; color: #01579b; font-size: 14px;">
                        <strong>📋 Note:</strong> Please complete the assigned task and upload proof by the deadline.
                    </p>
                </div>
                
                <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #999;">
                    <p style="margin: 0;">This is an automated message from ${ngoName}. Please do not reply to this email.</p>
                    <p style="margin: 5px 0 0;">Thank you for volunteering with us! 🙏</p>
                </div>
            </div>
        </div>
    `;
}

// Donation created confirmation email template
export function donationCreatedEmailHtml(donorName, donationType, quantity, ngoName = 'NGO System') {
    const displayType = donationType === 'others' ? 'Other items' : donationType.charAt(0).toUpperCase() + donationType.slice(1);
    return `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5; max-width: 600px; margin: 0 auto;">
            <div style="background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #2196f3; margin: 0; font-size: 40px;">Thanks for Donating!</h1>
                    <p style="color: #666; margin: 10px 0; font-size: 16px;">Your donation has been received</p>
                </div>
                
                <div style="background: #e3f2fd; border-left: 4px solid #2196f3; padding: 20px; margin: 20px 0; border-radius: 4px;">
                    <p style="color: #333; margin: 0 0 15px; font-weight: bold;">Dear ${donorName},</p>
                    <p style="color: #666; line-height: 1.6; margin: 0;">
                        Thank you for your wonderful donation! Your contribution of <strong>${quantity} ${displayType}</strong> will make a real difference. We will review your donation and get in touch soon.
                    </p>
                </div>
                
                <div style="background: #f0f8ff; border: 1px solid #b3e5fc; padding: 15px; border-radius: 4px; margin: 20px 0;">
                    <h4 style="color: #1976d2; margin: 0 0 10px; font-size: 14px;">Donation Details:</h4>
                    <p style="color: #666; margin: 5px 0; font-size: 14px;"><strong>Type:</strong> ${displayType}</p>
                    <p style="color: #666; margin: 5px 0; font-size: 14px;"><strong>Quantity:</strong> ${quantity}</p>
                    <p style="color: #666; margin: 5px 0; font-size: 14px;"><strong>Status:</strong> Pending Review</p>
                </div>
                
                <div style="background: #e8f5e9; border: 1px solid #c8e6c9; padding: 15px; border-radius: 4px; margin: 20px 0;">
                    <p style="margin: 0; color: #2e7d32; font-size: 14px;"><strong>What happens next?</strong></p>
                    <ul style="margin: 10px 0 0 0; padding-left: 20px; color: #2e7d32; font-size: 14px;">
                        <li>Our team will review your donation</li>
                        <li>We will coordinate a pickup or delivery</li>
                        <li>You will receive a receipt and certificate</li>
                    </ul>
                </div>
                
                <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #999;">
                    <p style="margin: 0;">This is an automated message. Please do not reply.</p>
                    <p style="margin: 5px 0 0;">Your donation makes a difference!</p>
                </div>
            </div>
        </div>
    `;
}

// New donation alert email for admins
export function newDonationAlertEmailHtml(donorName, donorEmail, donationType, quantity, description, ngoName = 'NGO System') {
    const displayType = donationType === 'others' ? 'Other items' : donationType.charAt(0).toUpperCase() + donationType.slice(1);
    return `
        <div style="font-family: Arial, sans-serif; padding: 20px; background-color: #f5f5f5; max-width: 600px; margin: 0 auto;">
            <div style="background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #ff9800; margin: 0; font-size: 40px;">New Donation Received</h1>
                    <p style="color: #666; margin: 10px 0; font-size: 16px;">Action required: Review and process</p>
                </div>
                
                <div style="background: #fff3e0; border-left: 4px solid #ff9800; padding: 20px; margin: 20px 0; border-radius: 4px;">
                    <p style="color: #333; margin: 0 0 15px; font-weight: bold;">New Donation Alert</p>
                    <p style="color: #666; line-height: 1.6; margin: 0;">A new donation has been created and is waiting for your review.</p>
                </div>
                
                <div style="background: #f5f5f5; border: 1px solid #ddd; padding: 15px; border-radius: 4px; margin: 20px 0;">
                    <h4 style="color: #333; margin: 0 0 15px; font-size: 16px;">Donation Details:</h4>
                    <p style="color: #666; margin: 8px 0; font-size: 14px;"><strong>Donor:</strong> ${donorName}</p>
                    <p style="color: #666; margin: 8px 0; font-size: 14px;"><strong>Email:</strong> ${donorEmail}</p>
                    <p style="color: #666; margin: 8px 0; font-size: 14px;"><strong>Type:</strong> ${displayType}</p>
                    <p style="color: #666; margin: 8px 0; font-size: 14px;"><strong>Quantity:</strong> ${quantity}</p>
                    ${description ? `<p style="color: #666; margin: 8px 0; font-size: 14px;"><strong>Description:</strong> ${description}</p>` : ''}
                </div>
                
                <div style="background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; border-radius: 4px; margin: 20px 0;">
                    <p style="margin: 0; color: #856404; font-size: 14px;"><strong>Next Steps:</strong></p>
                    <ul style="margin: 10px 0 0 0; padding-left: 20px; color: #856404; font-size: 14px;">
                        <li>Log in to dashboard</li>
                        <li>Review donation details</li>
                        <li>Arrange pickup or delivery</li>
                        <li>Assign to a volunteer</li>
                    </ul>
                </div>
                
                <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #eee; font-size: 12px; color: #999;">
                    <p style="margin: 0;">This is an automated alert. Please do not reply.</p>
                </div>
            </div>
        </div>
    `;
}

export default {
    sendMail,
    sendOTPEmail,
    resetPasswordEmailHtml,
    certificateIssuedEmailHtml,
    donationAssignedEmailHtml,
    donationCreatedEmailHtml,
    newDonationAlertEmailHtml
};
