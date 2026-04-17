// Minimal controller: implement only login to fix user login error
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import streamifier from 'streamifier';
import cloudinary from '../../config/cloudinary.js';
import User from '../../models/User.js';
import PendingUser from '../../models/PendingUser.js';
import { sendMail, sendOTPEmail, resetPasswordEmailHtml } from '../../utils/email.js';

export async function registerUser(req, res) {
    try {
        const requireRegOtp = true; // Always require OTP to complete signup
        const { name, email, password, role, phone, location } = req.body || {};

        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Name, email and password are required' });
        }

        const trimmedName = name.trim();
        if (!/^(?=.*[A-Za-z])[A-Za-z\s]+$/.test(trimmedName)) {
            return res.status(400).json({ message: 'Name must contain only alphabets' });
        }

        const allowedRoles = ['Donor', 'Volunteer', 'Admin'];
        const normalizedRole = allowedRoles.includes(role) ? role : 'Donor';

        console.log('Registration role normalization:', {
            originalRole: role,
            normalizedRole: normalizedRole,
            allowedRoles: allowedRoles
        });

        let normalizedPhone;

        // Require phone and location only for non-admin users
        if (normalizedRole !== 'Admin') {
            if (typeof phone === 'undefined' || typeof location === 'undefined') {
                return res.status(400).json({ message: 'Phone and location are required' });
            }

            normalizedPhone = String(phone).trim();
            if (!/^\d{10}$/.test(normalizedPhone)) {
                return res.status(400).json({ message: 'Phone number must be exactly 10 digits' });
            }
        }

        const existing = await User.findOne({ email });
        if (existing) {
            return res.status(409).json({ message: 'Email already registered' });
        }

        const hash = await bcrypt.hash(password, 10);

        // If OTP is required, store in PendingUser and do NOT create actual user yet
        if (requireRegOtp) {
            // Upsert pending user record
            const pending = await PendingUser.findOneAndUpdate(
                { email },
                {
                    name: trimmedName,
                    email,
                    password: hash,
                    role: normalizedRole,
                    phone: normalizedRole !== 'Admin' ? normalizedPhone : undefined,
                    location: normalizedRole !== 'Admin' ? location : undefined,
                },
                { new: true, upsert: true, setDefaultsOnInsert: true }
            );

            // Generate and send OTP
            const otpCode = String(Math.floor(100000 + Math.random() * 900000));
            pending.otpCode = otpCode;
            pending.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
            await pending.save();

            console.log('🔔 REGISTRATION OTP GENERATED');
            console.log('📧 Email:', email);
            console.log('🔢 OTP Code:', otpCode);
            console.log('⏰ Expires At:', pending.otpExpires.toISOString());
            console.log('📋 Check your email including spam folder!');

            try {
                await sendOTPEmail(email, otpCode, 'registration');
                console.log('✅ Registration OTP email sent successfully to:', email);
            } catch (mailErr) {
                console.warn('❌ Registration OTP email failed:', mailErr?.message || mailErr);
                console.error('Full email error details:', mailErr);
                console.log('🔧 FALLBACK - Registration OTP for testing:', otpCode, 'Email:', email);
                // Don't fail the registration, just continue without email
            }
            return res.status(200).json({ message: 'Registration OTP sent. Please verify to complete signup.' });
        }

        // Otherwise, create actual user immediately
        const user = await User.create({
            name: trimmedName,
            email,
            password: hash,
            role: normalizedRole,
            phone: normalizedRole !== 'Admin' ? normalizedPhone : undefined,
            location: normalizedRole !== 'Admin' ? location : undefined,
            isVerified: true,
        });

        // If OTP is required, generate and send OTP; return message instead of token
        if (requireRegOtp) {
            const otpCode = String(Math.floor(100000 + Math.random() * 900000));
            user.otpCode = otpCode;
            user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
            await user.save();
            try {
                const html = `
                    <div style="font-family:Segoe UI,Tahoma,Arial,sans-serif;color:#111">
                      <h2 style="margin:0 0 8px">Your Registration OTP</h2>
                      <p style="margin:8px 0">Use the code below to verify your account. It expires in 10 minutes.</p>
                      <div style="font-size:32px;font-weight:700;letter-spacing:6px;background:#f3f4f6;padding:12px 16px;border-radius:8px;display:inline-block">${otpCode}</div>
                    </div>`;
                await sendMail({ to: user.email, subject: 'Verify your registration', html, text: `Your OTP is ${otpCode}` });
            } catch (mailErr) {
                console.warn('Registration OTP email failed:', mailErr?.message || mailErr);
            }
            return res.status(200).json({ message: 'Registration OTP sent. Please verify to activate your account.', id: user._id.toString(), role: normalizedRole, name: user.name });
        }

        const JWT_SECRET = process.env.JWT_SECRET || 'mySuperSecretKey';
        const id = user._id.toString();
        const token = jwt.sign({ id, role: normalizedRole, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

        return res.status(201).json({ token, role: normalizedRole, name: user.name, id });
    } catch (err) {
        console.error('Register error:', err);
        return res.status(500).json({ message: 'Server error during registration' });
    }
}

export async function loginUser(req, res) {
    try {
        const requireLoginOtp = true; // Always require OTP to complete login for non-admin
        const requireRegOtp = true; // Always require registration verification
        const { email, password } = req.body || {};
        if (!email || !password) {
            return res.status(400).json({ message: 'Email and password are required' });
        }

        // Check for hardcoded admin credentials
        if (email === 'admin@gmail.com' && password === '12345') {
            // Create or find admin user
            let adminUser = await User.findOne({ email: 'admin@gmail.com' });
            if (!adminUser) {
                const hash = await bcrypt.hash('12345', 10);
                adminUser = await User.create({
                    name: 'System Administrator',
                    email: 'admin@gmail.com',
                    password: hash,
                    role: 'Admin',
                    isVerified: true,
                });
            }

            const JWT_SECRET = process.env.JWT_SECRET || 'mySuperSecretKey';
            const id = adminUser._id.toString();
            const token = jwt.sign({
                id,
                role: 'admin',
                name: adminUser.name,
                email: adminUser.email
            }, JWT_SECRET, { expiresIn: '7d' });

            return res.json({ token, role: 'admin', name: adminUser.name, id });
        }

        // Normal user login logic
        const user = await User.findOne({ email });
        console.log('Login attempt for:', email);
        console.log('User found:', user ? {
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            isVerified: user.isVerified
        } : 'User not found');

        if (!user || !user.password) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // If registration OTP is required, block login until verified
        if (requireRegOtp && !user.isVerified) {
            return res.status(403).json({ message: 'Please verify your registration via OTP before logging in.' });
        }

        const ok = await bcrypt.compare(password, user.password);
        if (!ok) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // If OTP required, send OTP and return instruction instead of token
        if (requireLoginOtp) {
            const otpCode = String(Math.floor(100000 + Math.random() * 900000));
            user.otpCode = otpCode;
            user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
            await user.save();

            console.log('🔔 LOGIN OTP GENERATED');
            console.log('📧 Email:', user.email);
            console.log('🔢 OTP Code:', otpCode);
            console.log('⏰ Expires At:', user.otpExpires.toISOString());
            console.log('📋 Check your email including spam folder!');

            try {
                await sendOTPEmail(user.email, otpCode, 'login');
                console.log('✅ Login OTP email sent successfully to:', user.email);
            } catch (mailErr) {
                console.warn('❌ Login OTP email failed:', mailErr?.message || mailErr);
                console.error('Full email error details:', mailErr);
                console.log('🔧 FALLBACK - Login OTP for testing:', otpCode, 'Email:', user.email);
                // Don't fail login, just continue without email
            }
            return res.status(200).json({ message: 'OTP sent to your email. Please verify to complete login.' });
        }

        const JWT_SECRET = process.env.JWT_SECRET || 'mySuperSecretKey';
        const originalRole = user.role || '';
        const role = originalRole.toString().toLowerCase();
        const id = user._id.toString();
        const token = jwt.sign({ id, role, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });

        console.log('Role processing:', {
            originalRole,
            processedRole: role,
            name: user.name,
            email: user.email
        });

        console.log('Login successful:', {
            token: token.substring(0, 20) + '...',
            role,
            name: user.name,
            id,
            email: user.email
        });

        // Match frontend expectation: token, role, name, id at top-level
        return res.json({ token, role, name: user.name, id });
    } catch (err) {
        console.error('Login error:', err);
        return res.status(500).json({ message: 'Server error during login' });
    }
}

export async function getProfile(req, res) {
    try {
        const userId = req.user?._id; // Fixed: use _id instead of id
        if (!userId) return res.status(401).json({ message: 'Unauthorized' });

        console.log('Fetching profile for user:', userId);

        const user = await User.findById(userId).lean();
        if (!user) return res.status(404).json({ message: 'User not found' });

        console.log('Found user profile:', {
            name: user.name,
            email: user.email,
            role: user.role,
            hasProfilePhoto: !!user.profilePhoto
        });

        // Remove sensitive fields
        delete user.password;
        delete user.resetPasswordToken;
        delete user.resetPasswordExpires;
        delete user.otpCode;
        delete user.otpExpires;

        return res.json(user);
    } catch (err) {
        console.error('Get profile error:', err);
        return res.status(500).json({ message: 'Server error fetching profile' });
    }
}

export async function updateProfile(req, res) {
    try {
        const userId = req.user?._id; // Fixed: use _id instead of id
        if (!userId) return res.status(401).json({ message: 'Unauthorized' });

        console.log('Updating profile for user:', userId);

        const { name, phone, location } = req.body || {};
        const updates = {};
        if (typeof name === 'string') updates.name = name;
        if (typeof phone !== 'undefined') updates.phone = phone;
        if (typeof location === 'string') updates.location = location;

        console.log('Profile updates:', updates);

        const updated = await User.findByIdAndUpdate(userId, updates, { new: true }).lean();
        if (!updated) return res.status(404).json({ message: 'User not found' });

        console.log('Profile updated successfully:', {
            name: updated.name,
            phone: updated.phone,
            location: updated.location
        });

        delete updated.password;
        return res.json({ user: updated });
    } catch (err) {
        console.error('Update profile error:', err);
        return res.status(500).json({ message: 'Server error updating profile' });
    }
}

export async function changePassword(req, res) {
    try {
        const userId = req.user?._id; // Fixed: use _id instead of id
        if (!userId) return res.status(401).json({ message: 'Unauthorized' });

        const { currentPassword, newPassword } = req.body || {};
        if (!newPassword) return res.status(400).json({ message: 'New password is required' });

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: 'User not found' });

        if (user.password) {
            const ok = await bcrypt.compare(currentPassword || '', user.password);
            if (!ok) return res.status(400).json({ message: 'Current password is incorrect' });
        }

        const hash = await bcrypt.hash(newPassword, 10);
        user.password = hash;
        await user.save();
        return res.json({ message: 'Password changed successfully' });
    } catch (err) {
        console.error('Change password error:', err);
        return res.status(500).json({ message: 'Server error changing password' });
    }
}

export async function uploadProfilePhoto(req, res) {
    try {
        const userId = req.user?._id; // Fixed: use _id instead of id
        if (!userId) return res.status(401).json({ message: 'Unauthorized' });

        if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

        console.log('Uploading profile photo for user:', userId);
        console.log('File details:', {
            originalname: req.file.originalname,
            mimetype: req.file.mimetype,
            size: req.file.size
        });

        // Upload to Cloudinary via stream
        const folder = req.query.folder || 'ngos/profile';
        const result = await new Promise((resolve, reject) => {
            const uploadStream = cloudinary.uploader.upload_stream(
                { folder, resource_type: 'image' },
                (error, result) => {
                    if (error) return reject(error);
                    resolve(result);
                }
            );
            streamifier.createReadStream(req.file.buffer).pipe(uploadStream);
        });

        console.log('Cloudinary upload successful:', {
            url: result.secure_url,
            publicId: result.public_id
        });

        // Clean up previous Cloudinary image if exists
        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ message: 'User not found' });
        if (user.profilePhotoPublicId) {
            try {
                await cloudinary.uploader.destroy(user.profilePhotoPublicId);
                console.log('Previous photo deleted from Cloudinary:', user.profilePhotoPublicId);
            } catch (e) {
                // log and continue if deletion fails
                console.warn('Cloudinary destroy previous avatar failed:', e?.message || e);
            }
        }

        user.profilePhoto = result.secure_url;
        user.profilePhotoPublicId = result.public_id;
        await user.save();

        console.log('Profile photo saved to user:', {
            userId: user._id,
            profilePhoto: user.profilePhoto
        });

        const lean = user.toObject();
        delete lean.password;
        return res.json({ message: 'Photo uploaded', user: lean });
    } catch (err) {
        console.error('Upload photo error:', err);
        return res.status(500).json({ message: 'Server error uploading photo', error: err.message });
    }
}

export async function verifyEmail(req, res) {
    return res.status(501).json({ message: 'verifyEmail not implemented' });
}

export async function forgotPassword(req, res) {
    try {
        const { email } = req.body || {};
        const normalizedEmail = String(email || '').trim().toLowerCase();
        if (!normalizedEmail) {
            return res.status(400).json({ message: 'Email is required' });
        }

        const user = await User.findOne({ email: normalizedEmail });

        // Always respond with success message to avoid user enumeration
        const genericMsg = 'If an account exists for this email, a reset link has been sent.';

        if (!user || !user.email) {
            return res.json({ message: genericMsg });
        }

        // Generate secure token
        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
        user.resetPasswordToken = tokenHash;
        user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
        await user.save();

        const frontendBaseUrl = (process.env.FRONTEND_URL || process.env.APP_URL || 'http://localhost:5173').trim().replace(/\/$/, '');
        const resetUrl = `${frontendBaseUrl}/reset-password?token=${rawToken}&id=${user._id.toString()}`;

        // Send email, but don't fail the request if SMTP isn't configured
        let emailSent = false;
        try {
            const html = resetPasswordEmailHtml(user.name || 'there', resetUrl);
            await sendMail({
                to: user.email,
                subject: 'Reset your password',
                html,
                text: `Reset your password using this link: ${resetUrl}`,
            });
            emailSent = true;
        } catch (mailErr) {
            console.warn('Email send failed or SMTP not configured:', mailErr?.message || mailErr);
        }

        if (!emailSent && process.env.NODE_ENV !== 'production') {
            return res.json({ message: genericMsg, devResetUrl: resetUrl });
        }

        return res.json({ message: genericMsg });
    } catch (err) {
        console.error('Forgot password error:', err);
        return res.status(500).json({ message: 'Server error initiating password reset' });
    }
}

export async function resetPassword(req, res) {
    try {
        const { token, id, newPassword } = req.body || {};
        if (!token || !id || !newPassword) {
            return res.status(400).json({ message: 'Token, user id and new password are required' });
        }

        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
        const user = await User.findOne({
            _id: id,
            resetPasswordToken: tokenHash,
            resetPasswordExpires: { $gt: new Date() },
        });

        if (!user) {
            return res.status(400).json({ message: 'Reset link is invalid or has expired' });
        }

        const hash = await bcrypt.hash(newPassword, 10);
        user.password = hash;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
        await user.save();

        return res.json({ message: 'Password has been reset successfully' });
    } catch (err) {
        console.error('Reset password error:', err);
        return res.status(500).json({ message: 'Server error resetting password' });
    }
}

export async function getGoogleAuth(req, res) {
    return res.status(501).json({ message: 'getGoogleAuth not implemented' });
}

export async function googleCallback(req, res) {
    return res.status(501).json({ message: 'googleCallback not implemented' });
}

export async function linkGoogle(req, res) {
    return res.status(501).json({ message: 'linkGoogle not implemented' });
}

export async function unlinkGoogle(req, res) {
    return res.status(501).json({ message: 'unlinkGoogle not implemented' });
}

// =========================
// Email OTP for login
// =========================

export async function requestLoginOtp(req, res) {
    try {
        const { email } = req.body || {};
        if (!email) return res.status(400).json({ message: 'Email is required' });

        const user = await User.findOne({ email });
        // Respond success regardless to avoid enumeration
        const msg = 'If the email exists, an OTP has been sent.';
        if (!user) return res.json({ message: msg });

        // If registration OTP is required, block OTP send until verified
        if (process.env.REQUIRE_REGISTER_OTP === '1' && !user.isVerified) {
            return res.status(403).json({ message: 'Account not verified. Please complete registration OTP first.' });
        }

        // Generate 6-digit OTP
        const otpCode = String(Math.floor(100000 + Math.random() * 900000));
        user.otpCode = otpCode;
        user.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
        await user.save();

        console.log('🔔 REQUEST LOGIN OTP GENERATED');
        console.log('📧 Email:', user.email);
        console.log('🔢 OTP Code:', otpCode);
        console.log('⏰ Expires At:', user.otpExpires.toISOString());
        console.log('📋 Check your email including spam folder!');

        try {
            await sendOTPEmail(user.email, otpCode, 'login');
            console.log('✅ Request Login OTP email sent successfully to:', user.email);
        } catch (mailErr) {
            console.warn('❌ Request Login OTP email failed:', mailErr?.message || mailErr);
            console.error('Full email error details:', mailErr);
            console.log('🔧 FALLBACK - Request Login OTP for testing:', otpCode, 'Email:', user.email);
            // Don't fail the request, just continue without email
        }

        return res.json({ message: msg });
    } catch (err) {
        console.error('requestLoginOtp error:', err);
        return res.status(500).json({ message: 'Server error generating OTP' });
    }
}

export async function loginWithOtp(req, res) {
    try {
        const { email, otp } = req.body || {};
        if (!email || !otp) return res.status(400).json({ message: 'Email and OTP are required' });

        const user = await User.findOne({ email });
        if (!user || !user.otpCode || !user.otpExpires) {
            return res.status(400).json({ message: 'Invalid or expired OTP' });
        }

        // If registration OTP is required, block OTP login until verified
        if (process.env.REQUIRE_REGISTER_OTP === '1' && !user.isVerified) {
            return res.status(403).json({ message: 'Account not verified. Please complete registration OTP first.' });
        }

        if (user.otpCode !== String(otp) || user.otpExpires <= new Date()) {
            return res.status(400).json({ message: 'Invalid or expired OTP' });
        }

        // Clear OTP
        user.otpCode = undefined;
        user.otpExpires = undefined;
        await user.save();

        const JWT_SECRET = process.env.JWT_SECRET || 'mySuperSecretKey';
        const role = (user.role || '').toString().toLowerCase();
        const id = user._id.toString();
        const token = jwt.sign({ id, role, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
        return res.json({ token, role, name: user.name, id });
    } catch (err) {
        console.error('loginWithOtp error:', err);
        return res.status(500).json({ message: 'Server error during OTP login' });
    }
}

export async function verifyRegisterOtp(req, res) {
    try {
        const { email, otp } = req.body || {};
        if (!email || !otp) return res.status(400).json({ message: 'Email and OTP are required' });

        const trimmedEmail = String(email).trim();
        const trimmedOtp = String(otp).trim();

        // Prefer the PendingUser flow when a pending record exists (no env flag dependency)
        const pending = await PendingUser.findOne({ email: trimmedEmail });
        if (pending) {
            if (!pending.otpCode || !pending.otpExpires) {
                return res.status(400).json({ message: 'Invalid or expired OTP' });
            }
            if (pending.otpCode !== trimmedOtp || pending.otpExpires <= new Date()) {
                return res.status(400).json({ message: 'Invalid or expired OTP' });
            }

            // Promote pending signup to real user
            console.log('Creating user from pending:', {
                name: pending.name,
                email: pending.email,
                role: pending.role,
                phone: pending.phone,
                location: pending.location
            });

            const created = await User.create({
                name: pending.name,
                email: pending.email,
                password: pending.password,
                role: pending.role,
                phone: pending.phone,
                location: pending.location,
                isVerified: true,
            });

            console.log('User created successfully:', {
                _id: created._id,
                name: created.name,
                email: created.email,
                role: created.role
            });

            await PendingUser.deleteOne({ _id: pending._id });

            const JWT_SECRET = process.env.JWT_SECRET || 'mySuperSecretKey';
            const role = (created.role || '').toString().toLowerCase();
            const id = created._id.toString();
            const token = jwt.sign({ id, role, name: created.name, email: created.email }, JWT_SECRET, { expiresIn: '7d' });
            return res.json({ token, role, name: created.name, id });
        }

        // Fallback: verify OTP on existing user (legacy path)
        const user = await User.findOne({ email: trimmedEmail });
        if (!user || !user.otpCode || !user.otpExpires) {
            return res.status(400).json({ message: 'Invalid or expired OTP' });
        }
        if (user.otpCode !== trimmedOtp || user.otpExpires <= new Date()) {
            return res.status(400).json({ message: 'Invalid or expired OTP' });
        }
        user.otpCode = undefined;
        user.otpExpires = undefined;
        user.isVerified = true;
        await user.save();

        const JWT_SECRET = process.env.JWT_SECRET || 'mySuperSecretKey';
        const role = (user.role || '').toString().toLowerCase();
        const id = user._id.toString();
        const token = jwt.sign({ id, role, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
        return res.json({ token, role, name: user.name, id });
    } catch (err) {
        console.error('verifyRegisterOtp error:', err);
        return res.status(500).json({ message: 'Server error verifying registration OTP' });
    }
}

export async function getAllUsersForAdmin(req, res) {
    try {
        const role = (req.user?.role || '').toString().toLowerCase();
        if (role !== 'admin') {
            return res.status(403).json({ message: 'Only admin can view users' });
        }

        const users = await User.find({})
            .select('-password -resetPasswordToken -resetPasswordExpires -otpCode -otpExpires')
            .sort({ createdAt: -1 })
            .lean();

        return res.json(users);
    } catch (err) {
        console.error('getAllUsersForAdmin error:', err);
        return res.status(500).json({ message: 'Server error fetching users' });
    }
}
