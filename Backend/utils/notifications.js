import Notification from '../models/Notification.js';
import User from '../models/User.js';

// Create a notification. If recipientId provided, creates single record.
// Backward compatibility: userId is accepted as an alias of recipientId.
// If recipientId omitted but targetRole provided, create with targetRole and frontend will fetch by role.
export const createNotification = async ({ recipientId, userId, targetRole, title, message, type, data, channel }) => {
    try {
        const resolvedRecipientId = recipientId || userId;
        const normalizedChannel = channel === 'in_app' ? 'inapp' : (channel || 'inapp');
        const doc = await Notification.create({ recipientId: resolvedRecipientId, targetRole, title, message, type, data, channel: normalizedChannel });

        // If channel is email, send email notification
        if (normalizedChannel === 'email' && resolvedRecipientId) {
            try {
                const user = await User.findById(resolvedRecipientId).select('email name');
                if (user && user.email) {
                    const appName = process.env.APP_NAME || 'NGO System';
                    await sendMail({
                        to: user.email,
                        subject: `${appName}: ${title}`,
                        html: generateNotificationEmail(user.name, title, message, data),
                        text: `${title}\n\n${message}`
                    });
                    console.log(`Email notification sent to ${user.email}`);
                }
            } catch (emailError) {
                console.error('Failed to send email notification:', emailError);
                // Don't fail the whole notification creation if email fails
            }
        } else if (normalizedChannel === 'inapp') {
            // For in-app notifications, just create the database record
            console.log(`In-app notification created for user ${resolvedRecipientId || targetRole || 'broadcast'}`);
        }

        return doc;
    } catch (err) {
        console.error('createNotification failed', err);
        return null;
    }
};

// Generate HTML email template for notifications
function generateNotificationEmail(name, title, message, data) {
    const { APP_NAME } = process.env;
    const appName = APP_NAME || "NGO System";
    const brandColor = "#0b5cff";

    return `
        <div style="background:#f7f9fc; padding:24px; font-family: 'Segoe UI', Tahoma, Arial, sans-serif; color:#1f2937;">
            <table role="presentation" width="100%" style="max-width:600px; margin:0 auto; background:#ffffff; border-radius:12px; box-shadow:0 6px 24px rgba(0,0,0,0.08);">
                <tr>
                    <td style="padding:24px 24px 0; text-align:center;">
                        <div style="font-size:22px; font-weight:700; color:${brandColor};">${appName}</div>
                        <div style="font-size:16px; color:#6b7280; margin-top:6px;">Notification</div>
                    </td>
                </tr>
                <tr>
                    <td style="padding:24px;">
                        <p style="margin:0 0 12px">Hello ${name || 'there'},</p>
                        <h2 style="color:#374151; margin:16px 0 8px; font-size:18px;">${title}</h2>
                        <p style="margin:0 0 16px; line-height:1.5;">${message}</p>
                        ${data?.donationId ? `
                        <div style="background:#f3f4f6; padding:12px; border-radius:6px; margin:16px 0;">
                            <p style="margin:0; font-size:14px; color:#6b7280;">
                                <strong>Donation ID:</strong> ${data.donationId}
                            </p>
                        </div>
                        ` : ''}
                        <hr style="border:none; border-top:1px solid #e5e7eb; margin:24px 0"/>
                        <p style="font-size:12px; color:#6b7280;">This is an automated notification from ${appName}.</p>
                    </td>
                </tr>
                <tr>
                    <td style="padding:16px 24px 24px; text-align:center;">
                        <div style="font-size:12px; color:#9ca3af;">© ${new Date().getFullYear()} ${appName}. All rights reserved.</div>
                    </td>
                </tr>
            </table>
        </div>
    `;
}
