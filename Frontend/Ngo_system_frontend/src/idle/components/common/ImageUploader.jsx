import { useState } from 'react';
import { uploadImage } from '../../../utils/apiBase';

export default function ImageUploader({ onUploaded, folder = 'ngos/uploads', buttonText = 'Upload Image' }) {
    const [preview, setPreview] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');

    const handleChange = async (e) => {
        setError('');
        const file = e.target.files?.[0];
        if (!file) return;
        setPreview(URL.createObjectURL(file));
        setUploading(true);
        try {
            const result = await uploadImage(file, { folder });
            onUploaded && onUploaded(result);
        } catch (err) {
            setError(err.message || 'Upload failed');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div style={{ display: 'grid', gap: 8 }}>
            <input type="file" accept="image/*" onChange={handleChange} disabled={uploading} />
            {preview && (
                <img src={preview} alt="Preview" style={{ maxWidth: '240px', borderRadius: 8 }} />
            )}
            {uploading && <span>Uploading...</span>}
            {error && <span style={{ color: 'red' }}>{error}</span>}
        </div>
    );
}
