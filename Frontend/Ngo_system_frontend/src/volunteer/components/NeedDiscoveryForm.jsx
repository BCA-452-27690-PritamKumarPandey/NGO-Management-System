import React, { useState } from 'react';
import { API_BASE_URL, uploadImage } from '../../utils/apiBase';

export default function NeedDiscoveryForm({ onClose, onSubmitted }) {
    const [form, setForm] = useState({
        volunteerId: '',
        volunteerName: '',
        contactNumber: '',
        area: '',
        city: '',
        state: '',
        pincode: '',
        needTypes: '',
        description: '',
        peopleAffected: '',
        urgency: 'Medium',
        estimatedCost: ''
    });
    const [loading, setLoading] = useState(false);
    const [photoUrls, setPhotoUrls] = useState([]);
    const [uploadingPhotos, setUploadingPhotos] = useState(false);
    const [error, setError] = useState('');

    const user = JSON.parse(localStorage.getItem('user')) || null;
    // Prefill volunteer id/name when possible
    React.useEffect(() => {
        if (user && user.user) {
            setForm(prev => ({ ...prev, volunteerId: user.user._id || user.user.id || prev.volunteerId, volunteerName: user.user.name || prev.volunteerName }));
        }
    }, []);

    const handleChange = (k, v) => setForm(prev => ({ ...prev, [k]: v }));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const payload = {
                volunteerId: form.volunteerId || 'anonymous',
                volunteerName: form.volunteerName || 'Anonymous',
                contactNumber: form.contactNumber,
                area: form.area,
                city: form.city,
                state: form.state,
                pincode: form.pincode,
                needTypes: form.needTypes.split(',').map(s => s.trim()).filter(Boolean),
                description: form.description,
                peopleAffected: Number(form.peopleAffected) || 0,
                urgency: form.urgency,
                estimatedCost: Number(form.estimatedCost) || 0,
                photos: photoUrls,
                isDeclared: true
            };

            const token = user?.token;
            const res = await fetch(`${API_BASE_URL}/api/volunteer-needs/submit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
                body: JSON.stringify(payload)
            });
            const j = await res.json();
            if (j && j.success) {
                onSubmitted && onSubmitted(j.data);
                onClose && onClose();
            } else {
                setError((j && j.message) || 'Submit failed');
            }
        } catch (err) {
            setError(err.message || 'Submit failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-2xl bg-white rounded-lg shadow-lg p-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold">Need Discovery Form</h3>
                    <button className="text-gray-500" onClick={onClose}>Close</button>
                </div>

                {error && <div className="mb-3 text-sm text-red-600">{error}</div>}

                <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        <input placeholder="Your ID (optional)" value={form.volunteerId} onChange={e => handleChange('volunteerId', e.target.value)} className="border p-2 rounded" />
                        <input placeholder="Your Name" value={form.volunteerName} onChange={e => handleChange('volunteerName', e.target.value)} className="border p-2 rounded" />
                        <input placeholder="Contact Number" value={form.contactNumber} onChange={e => handleChange('contactNumber', e.target.value)} className="border p-2 rounded" />
                        <input placeholder="Area" value={form.area} onChange={e => handleChange('area', e.target.value)} className="border p-2 rounded" />
                        <input placeholder="City" value={form.city} onChange={e => handleChange('city', e.target.value)} className="border p-2 rounded" />
                        <input placeholder="State" value={form.state} onChange={e => handleChange('state', e.target.value)} className="border p-2 rounded" />
                        <input placeholder="Pincode" value={form.pincode} onChange={e => handleChange('pincode', e.target.value)} className="border p-2 rounded" />
                        <input placeholder="People Affected" type="number" value={form.peopleAffected} onChange={e => handleChange('peopleAffected', e.target.value)} className="border p-2 rounded" />
                    </div>

                    <div>
                        <input placeholder="Need types (comma separated)" value={form.needTypes} onChange={e => handleChange('needTypes', e.target.value)} className="w-full border p-2 rounded" />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <select value={form.urgency} onChange={e => handleChange('urgency', e.target.value)} className="border p-2 rounded">
                            <option>Low</option>
                            <option>Medium</option>
                            <option>High</option>
                            <option>Emergency</option>
                        </select>
                        <input placeholder="Estimated cost" type="number" value={form.estimatedCost} onChange={e => handleChange('estimatedCost', e.target.value)} className="border p-2 rounded" />
                    </div>

                    <div>
                        <textarea placeholder="Description" value={form.description} onChange={e => handleChange('description', e.target.value)} className="w-full border p-2 rounded h-28" />
                    </div>

                    {/* Photos uploader */}
                    <div className="space-y-2">
                        <label className="block text-sm text-gray-700">Photos (optional)</label>
                        <input type="file" accept="image/*" multiple onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            if (!files.length) return;
                            setUploadingPhotos(true);
                            try {
                                const uploaded = [];
                                for (const f of files) {
                                    const res = await uploadImage(f, { folder: 'ngos/needs' });
                                    uploaded.push(res.url);
                                }
                                setPhotoUrls(prev => [...prev, ...uploaded]);
                            } catch (err) {
                                setError(err.message || 'Photo upload failed');
                            } finally {
                                setUploadingPhotos(false);
                                e.target.value = '';
                            }
                        }} />
                        {uploadingPhotos && <div className="text-sm text-gray-500">Uploading photos...</div>}
                        {photoUrls.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                                {photoUrls.map((u, i) => (
                                    <div key={i} className="relative">
                                        <img src={u} alt="uploaded" className="w-20 h-20 object-cover rounded" />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-2">
                        <button type="button" className="px-4 py-2 bg-gray-100 rounded" onClick={onClose}>Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-emerald-600 text-white rounded" disabled={loading || uploadingPhotos}>{loading ? 'Submitting...' : 'Submit Need'}</button>
                    </div>
                </form>
            </div>
        </div>
    );
}
