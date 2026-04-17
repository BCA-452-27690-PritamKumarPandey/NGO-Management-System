import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary using environment variables
// Required: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Validate Cloudinary configuration
export const validateCloudinaryConfig = () => {
    const requiredVars = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
    const missing = requiredVars.filter(varName => !process.env[varName]);
    
    if (missing.length > 0) {
        console.error('Missing Cloudinary environment variables:', missing);
        return false;
    }
    
    console.log('Cloudinary configured with cloud_name:', process.env.CLOUDINARY_CLOUD_NAME);
    return true;
};

// Validate on import
validateCloudinaryConfig();

export default cloudinary;
