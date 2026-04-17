import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";
import { API_BASE_URL } from '../../utils/apiBase';
import { motion } from "framer-motion";
import { AiOutlineCheckCircle, AiOutlineClockCircle, AiOutlineGift } from 'react-icons/ai';

export default function DonationDetails() {
  const { id } = useParams();
  const [donation, setDonation] = useState(null);
  const [error, setError] = useState("");
  const storedUserRaw = localStorage.getItem("user");
  const storedUser = storedUserRaw ? JSON.parse(storedUserRaw) : null;
  const isDonor = storedUser?.role?.toLowerCase() === 'donor';

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState("");
  const [beforeFile, setBeforeFile] = useState(null);
  const [afterFile, setAfterFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (!storedUser) {
      setError("You must be logged in to view donation details.");
      return;
    }
    const { token } = JSON.parse(storedUser);

    axios
      .get(`${API_BASE_URL}/api/donations/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setDonation(res.data))
      .catch((err) => setError(err?.response?.data?.message || "Error fetching donation details"));
  }, [id]);

  if (error) return <div className="text-red-500 p-4">{error}</div>;
  if (!donation) return <div className="p-4">Loading...</div>;

  const isVolunteer = storedUser?.role?.toLowerCase() === 'volunteer';
  const isAdmin = storedUser?.role?.toLowerCase() === 'admin';
  const currentUserId = storedUser?.id || storedUser?._id || null;
  const assignedVolunteerUserId = donation.assignedTo?.userId?._id || donation.assignedTo?._id || null;



  const getStatusBadge = (status) => {
    switch (status) {
      case 'created':
        return <span className="text-white bg-gray-500 px-3 py-1 rounded-full">Created</span>;
      case 'approved':
        return <span className="text-white bg-emerald-600 px-3 py-1 rounded-full">Approved</span>;
      case 'assigned':
        return <span className="text-white bg-blue-500 px-3 py-1 rounded-full flex items-center gap-1"><AiOutlineClockCircle /> Assigned</span>;
      case 'inProgress':
        return <span className="text-white bg-indigo-500 px-3 py-1 rounded-full">In Progress</span>;
      case 'completed':
        return <span className="text-white bg-green-500 px-3 py-1 rounded-full flex items-center gap-1"><AiOutlineCheckCircle /> Completed</span>;
      case 'verified':
        return <span className="text-white bg-green-800 px-3 py-1 rounded-full">Verified</span>;
      case 'pending':
        return <span className="text-white bg-yellow-500 px-3 py-1 rounded-full flex items-center gap-1"><AiOutlineGift /> Pending</span>;
      default:
        return <span className="text-gray-600">{status}</span>;
    }
  };

  return (
    <motion.div
      className="max-w-lg mx-auto bg-gradient-to-r from-purple-50 to-pink-50 shadow-2xl rounded-2xl p-6 mt-6 border border-purple-200"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <h2 className="text-2xl font-extrabold mb-4 text-purple-700 flex items-center gap-2">
        <AiOutlineGift size={24} /> Donation Details
      </h2>

      <div className="mb-2 text-gray-800 flex justify-between items-center"><b>Type:</b> {donation.type === 'others' ? (donation.customType || 'Other') : donation.type} {getStatusBadge(donation.status)}</div>
      <div className="mb-2 text-gray-800"><b>Quantity:</b> {donation.quantity}</div>
      <div className="mb-2 text-gray-800"><b>Donor:</b> {donation.donorId?.name} ({donation.donorId?.email})</div>
      {donation.assignedTo && <div className="mb-2 text-gray-800"><b>Assigned Volunteer:</b> {donation.assignedTo?.userId?.name || donation.assignedTo?.name} ({donation.assignedTo?.userId?.email || donation.assignedTo?.email})</div>}

      {/* Volunteer controls: upload before/after photos and change status */}
      {isVolunteer && assignedVolunteerUserId && String(assignedVolunteerUserId) === String(currentUserId) && (
        <div className="mt-4 bg-white p-4 rounded-xl border border-slate-200">
          <h4 className="text-lg font-semibold mb-2">Volunteer Actions</h4>

          <div className="mb-3">
            <label className="text-sm font-medium block mb-1">Before Photo (optional)</label>
            <input type="file" accept="image/*" onChange={(e) => setBeforeFile(e.target.files[0] || null)} />
            <div className="mt-2">
              <button
                onClick={async () => {
                  if (!storedUser) return setActionMessage('You must be logged in');
                  setUploading(true); setActionMessage('');
                  try {
                    const form = new FormData();
                    if (beforeFile) form.append('photo', beforeFile);
                    const res = await axios.post(`${API_BASE_URL}/api/donations/${donation._id}/inProgress`, form, { headers: { Authorization: `Bearer ${storedUser.token}`, 'Content-Type': 'multipart/form-data' } });
                    setDonation(res.data.donation || res.data);
                    setActionMessage('Marked in progress');
                    setBeforeFile(null);
                  } catch (err) {
                    setActionMessage(err?.response?.data?.message || 'Failed to mark in progress');
                  } finally { setUploading(false); }
                }}
                className="bg-indigo-600 text-white px-4 py-2 rounded-md mr-2"
                disabled={uploading}
              >
                {uploading ? 'Uploading...' : 'Mark In Progress'}
              </button>
            </div>
          </div>

          <div className="mb-3">
            <label className="text-sm font-medium block mb-1">After Photo (optional) — complete task</label>
            <input type="file" accept="image/*" onChange={(e) => setAfterFile(e.target.files[0] || null)} />
            <div className="mt-2">
              <button
                onClick={async () => {
                  if (!storedUser) return setActionMessage('You must be logged in');
                  setUploading(true); setActionMessage('');
                  try {
                    const form = new FormData();
                    if (afterFile) form.append('photo', afterFile);
                    const res = await axios.post(`${API_BASE_URL}/api/donations/${donation._id}/complete`, form, { headers: { Authorization: `Bearer ${storedUser.token}`, 'Content-Type': 'multipart/form-data' } });
                    setDonation(res.data.donation || res.data);
                    setActionMessage('Marked completed — awaiting admin approval');
                    setAfterFile(null);
                  } catch (err) {
                    setActionMessage(err?.response?.data?.message || 'Failed to mark completed');
                  } finally { setUploading(false); }
                }}
                className="bg-green-600 text-white px-4 py-2 rounded-md mr-2"
                disabled={uploading}
              >
                {uploading ? 'Uploading...' : 'Mark Completed'}
              </button>
            </div>
          </div>

          <div className="text-sm text-slate-600">{actionMessage}</div>
        </div>
      )}
      {donation.usedFor && <div className="mb-2 text-gray-800"><b>Used For:</b> {donation.usedFor}</div>}
      <div className="mb-2 text-gray-800"><b>Created At:</b> {new Date(donation.createdAt).toLocaleString()}</div>
      {donation.verified && (
        <div className="mb-2 text-gray-800 flex items-center gap-2">
          <AiOutlineCheckCircle className="text-green-600" /> <b>Verified by:</b> {donation.verifiedBy?.name || 'Admin'} on {donation.verifiedAt ? new Date(donation.verifiedAt).toLocaleString() : ''}
        </div>
      )}

      {/* Before photos */}
      {donation.beforePhotos && donation.beforePhotos.length > 0 && (
        <div className="mt-4">
          <h4 className="text-sm font-semibold text-slate-700 mb-2">Before Photos</h4>
          <div className="grid grid-cols-2 gap-3">
            {donation.beforePhotos.map((p, i) => (
              <img key={i} src={p} alt={`before-${i}`} className="w-full h-40 object-cover rounded-lg border" />
            ))}
          </div>
        </div>
      )}
      {donation.completionProof && (
        <div className="mt-4">
          <h4 className="text-sm font-semibold text-slate-700 mb-2">Completion Proof</h4>
          <div className="bg-white rounded-xl p-3 border border-slate-200">
            <img src={donation.completionProof} alt="completion proof" className="w-full max-h-80 object-contain rounded-lg" />
            {/* also show after photos if any */}
            {donation.afterPhotos && donation.afterPhotos.length > 0 && (
              <div className="mt-3">
                <h5 className="text-sm font-medium">After Photos</h5>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  {donation.afterPhotos.map((p, i) => (
                    <img key={i} src={p} alt={`after-${i}`} className="w-full h-40 object-cover rounded-lg border" />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Admin controls: verify completion */}
      {isAdmin && donation.status === 'completed' && !donation.verified && (
        <div className="mt-4">
          <button
            onClick={async () => {
              if (!storedUser) return setActionMessage('You must be logged in');
              setUploading(true); setActionMessage('');
              try {
                const res = await axios.post(`${API_BASE_URL}/api/donations/${donation._id}/verify`, {}, { headers: { Authorization: `Bearer ${storedUser.token}` } });
                setDonation(res.data.donation || res.data);
                setActionMessage('Donation verified');
              } catch (err) {
                setActionMessage(err?.response?.data?.message || 'Failed to verify');
              } finally { setUploading(false); }
            }}
            className="bg-amber-600 text-white px-4 py-2 rounded-md"
            disabled={uploading}
          >
            Verify Completion
          </button>
          <div className="text-sm text-slate-600 mt-2">{actionMessage}</div>
        </div>
      )}

      {/* Status history */}
      {donation.statusHistory && donation.statusHistory.length > 0 && (
        <div className="mt-6 bg-white p-4 rounded-xl border border-slate-200">
          <h4 className="text-lg font-semibold mb-3">Donation Status Timeline</h4>
          <ul className="space-y-3">
            {donation.statusHistory.map((s, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-slate-400 mt-2" />
                <div>
                  <div className="text-sm font-medium">{s.status} {s.actor?.name ? `by ${s.actor.name}` : s.actorRole ? `by ${s.actorRole}` : ''}</div>
                  <div className="text-xs text-slate-500">{s.timestamp ? new Date(s.timestamp).toLocaleString() : ''} {s.note ? `— ${s.note}` : ''}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Feedback form for donor to rate assigned volunteer (after completion) */}
      {isDonor && donation.assignedTo && (donation.status === 'completed' || donation.status === 'approvedByAdmin') && (
        <div className="mt-6 bg-white p-4 rounded-xl border border-slate-200">
          <h4 className="text-lg font-semibold mb-2">Rate the Volunteer</h4>
          <p className="text-sm text-slate-600 mb-3">Help others by rating and leaving feedback for the volunteer who handled your donation.</p>

          <div className="flex items-center gap-3 mb-3">
            <label className="text-sm font-medium">Rating:</label>
            <select value={rating} onChange={(e) => setRating(Number(e.target.value))} className="p-2 border rounded">
              {[5, 4, 3, 2, 1].map(r => <option key={r} value={r}>{r} ⭐</option>)}
            </select>
          </div>

          <div className="mb-3">
            <label className="text-sm font-medium block mb-1">Comment (optional)</label>
            <textarea value={comment} onChange={(e) => setComment(e.target.value)} className="w-full p-3 border rounded h-24" />
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={async () => {
                if (!storedUser) return setFeedbackMessage('You must be logged in');
                setSubmittingFeedback(true);
                try {
                  await axios.post(`${API_BASE_URL}/api/volunteers/${donation.assignedTo._id}/feedback`, { rating, comment, donationId: donation._id }, { headers: { Authorization: `Bearer ${storedUser.token}` } });
                  setFeedbackMessage('Thanks for your feedback!');
                } catch (err) {
                  setFeedbackMessage(err?.response?.data?.message || 'Failed to submit feedback');
                } finally { setSubmittingFeedback(false); }
              }}
              className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white px-4 py-2 rounded-md"
              disabled={submittingFeedback}
            >
              {submittingFeedback ? 'Submitting...' : 'Submit Feedback'}
            </button>
            <span className="text-sm text-slate-600">{feedbackMessage}</span>
          </div>
        </div>
      )}
    </motion.div>
  );
}
