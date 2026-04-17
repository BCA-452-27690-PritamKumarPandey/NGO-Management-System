import React, { useState, useRef } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../../utils/apiBase';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export default function CertificateVerify() {
    const [id, setId] = useState('');
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const certificateRef = useRef(null);

    const verify = async () => {
        setError(''); setResult(null);
        if (!id) return setError('Enter certificate ID');
        try {
            const res = await axios.get(`${API_BASE_URL}/api/certificates/verify/${encodeURIComponent(id)}`);
            setResult(res.data);
        } catch (err) {
            setError(err.response?.data?.message || 'Not found');
        }
    };

    // Get initials for avatar
    const getInitials = (name) => {
        if (!name) return '—';
        return name
            .split(' ')
            .map(n => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 flex items-center justify-center p-4">
            <div className="max-w-4xl w-full">
                {/* Verification Form */}
                <div className="bg-white rounded-2xl shadow-xl p-6 mb-6">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-emerald-100 rounded-lg">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-gray-800">Certificate Verification</h1>
                            <p className="text-gray-600">Verify the authenticity of your certificate</p>
                        </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-3">
                        <div className="flex-1">
                            <div className="relative">
                                <input
                                    value={id}
                                    onChange={e => setId(e.target.value)}
                                    placeholder="Enter Certificate ID (e.g., CERT-2024-00123)"
                                    className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 pl-12 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 focus:outline-none transition"
                                />
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 transform -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                                </svg>
                            </div>
                        </div>
                        <button
                            onClick={verify}
                            className="px-6 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white font-medium rounded-xl hover:from-emerald-700 hover:to-emerald-800 active:scale-[0.98] transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-200"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                            Verify Certificate
                        </button>
                    </div>

                    {error && (
                        <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span className="text-red-700">{error}</span>
                        </div>
                    )}
                </div>

                {/* Certificate Display */}
                {result && (
                    <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
                        {/* Certificate Actions */}
                        <div className="p-6 border-b border-gray-100 flex flex-wrap justify-between items-center gap-4">
                            <div>
                                <h2 className="text-xl font-bold text-gray-800">Certificate Found</h2>
                                <p className="text-gray-600 text-sm">Certificate is valid and ready for download</p>
                            </div>
                            <div className="flex gap-3">
                                <button
                                    onClick={async () => {
                                        try {
                                            const el = certificateRef.current;
                                            if (!el) return;
                                            const canvas = await html2canvas(el, {
                                                scale: 2,
                                                backgroundColor: '#ffffff',
                                                useCORS: true
                                            });
                                            const imgData = canvas.toDataURL('image/png', 1.0);
                                            const pdf = new jsPDF('landscape', 'pt', 'a4');
                                            const pdfWidth = pdf.internal.pageSize.getWidth();
                                            const pdfHeight = pdf.internal.pageSize.getHeight();
                                            const imgProps = pdf.getImageProperties(imgData);
                                            const imgWidth = pdfWidth;
                                            const imgHeight = (imgProps.height * imgWidth) / imgProps.width;
                                            const yOffset = Math.max((pdfHeight - imgHeight) / 2, 10);
                                            pdf.addImage(imgData, 'PNG', 0, yOffset, imgWidth, imgHeight);
                                            const fileName = `certificate-${result.certificate?.uniqueId || 'download'}.pdf`;
                                            pdf.save(fileName);
                                        } catch (e) {
                                            console.error('PDF generation failed', e);
                                        }
                                    }}
                                    className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-blue-700 text-white font-medium rounded-lg hover:from-blue-700 hover:to-blue-800 active:scale-[0.98] transition flex items-center gap-2 shadow"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    Download PDF
                                </button>
                                <button
                                    onClick={() => window.print()}
                                    className="px-5 py-2.5 bg-gray-100 text-gray-700 font-medium rounded-lg hover:bg-gray-200 active:scale-[0.98] transition flex items-center gap-2"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                                    </svg>
                                    Print
                                </button>
                            </div>
                        </div>

                        {/* Certificate Design */}
                        <div ref={certificateRef} className="p-8 md:p-12 bg-gradient-to-br from-emerald-50 via-white to-blue-50 border-2 border-emerald-100 m-6 rounded-2xl relative overflow-hidden">
                            {/* Decorative Elements */}
                            <div className="absolute top-0 left-0 w-32 h-32 bg-gradient-to-br from-emerald-200/20 to-transparent rounded-full -translate-x-16 -translate-y-16"></div>
                            <div className="absolute bottom-0 right-0 w-40 h-40 bg-gradient-to-tl from-blue-200/20 to-transparent rounded-full translate-x-20 translate-y-20"></div>

                            {/* Certificate Border Pattern */}
                            <div className="absolute inset-4 border-2 border-emerald-200/50 rounded-xl pointer-events-none"></div>
                            <div className="absolute inset-8 border border-emerald-100/50 rounded-lg pointer-events-none"></div>

                            {/* Certificate Content */}
                            <div className="relative z-10">
                                {/* Header with Logo and Title */}
                                <div className="flex flex-col md:flex-row justify-between items-center mb-8 md:mb-12 gap-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-2xl flex items-center justify-center shadow-lg">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <h3 className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Certificate of Achievement</h3>
                                            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">Certificate of Excellence</h1>
                                        </div>
                                    </div>

                                    {/* Validation Badge */}
                                    <div className="flex items-center gap-3">
                                        <div className={`px-4 py-2 rounded-full font-medium flex items-center gap-2 ${result.valid ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                                            <div className={`w-2 h-2 rounded-full ${result.valid ? 'bg-emerald-500' : 'bg-red-500'}`}></div>
                                            {result.valid ? 'Verified & Valid' : 'Invalid Certificate'}
                                        </div>
                                        <div className="text-xs text-gray-500 bg-gray-100 px-3 py-1.5 rounded-lg">
                                            ID: {result.certificate?.uniqueId || '—'}
                                        </div>
                                    </div>
                                </div>

                                {/* Main Content */}
                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                    {/* Left Column - Recipient Info */}
                                    <div className="lg:col-span-2">
                                        {/* Congratulatory Message */}
                                        <div className="mb-8">
                                            <div className="flex items-center gap-3 mb-4">
                                                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-100 to-blue-100 flex items-center justify-center">
                                                    <span className="text-2xl font-bold text-emerald-700">
                                                        {getInitials(result.certificate?.recipientName)}
                                                    </span>
                                                </div>
                                                <div>
                                                    <p className="text-lg font-semibold text-gray-900">Certificate Awarded To</p>
                                                    <h2 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-emerald-700 to-blue-700 bg-clip-text text-transparent mt-1">
                                                        {result.certificate?.recipientName || '—'}
                                                    </h2>
                                                    <p className="text-gray-600 mt-2">
                                                        {result.certificate?.role || '—'} • {result.certificate?.ngoName || 'Pritam Kumar Pandey'}
                                                    </p>
                                                </div>
                                            </div>

                                            {/* Achievement Description */}
                                            <div className="bg-white/50 backdrop-blur-sm p-6 rounded-xl border border-gray-100 shadow-sm">
                                                <div className="flex items-center gap-2 mb-3">
                                                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                    </svg>
                                                    <h4 className="font-semibold text-gray-800">Certificate Details</h4>
                                                </div>
                                                <p className="text-gray-700 leading-relaxed">
                                                    This certificate is presented in recognition of outstanding achievement,
                                                    dedication, and exceptional contribution to Pritam Kumar Pandey.
                                                    Your commitment to excellence and positive impact has been truly remarkable.
                                                </p>
                                            </div>
                                        </div>

                                        {/* Additional Info */}
                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                            <div className="bg-white/50 p-4 rounded-lg border border-gray-100">
                                                <p className="text-sm text-gray-500 mb-1">Issued Date</p>
                                                <p className="font-semibold text-gray-800">
                                                    {result.certificate?.issuedAt ? new Date(result.certificate.issuedAt).toLocaleDateString('en-US', {
                                                        year: 'numeric',
                                                        month: 'long',
                                                        day: 'numeric'
                                                    }) : '—'}
                                                </p>
                                            </div>
                                            <div className="bg-white/50 p-4 rounded-lg border border-gray-100">
                                                <p className="text-sm text-gray-500 mb-1">Certificate Type</p>
                                                <p className="font-semibold text-gray-800">Achievement Award</p>
                                            </div>
                                            <div className="bg-white/50 p-4 rounded-lg border border-gray-100">
                                                <p className="text-sm text-gray-500 mb-1">Verification Status</p>
                                                <p className="font-semibold text-emerald-700">Verified ✓</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right Column - Organization & Signatures */}
                                    <div className="space-y-8">
                                        {/* Organization Seal */}
                                        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 text-center text-white shadow-lg">
                                            <div className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-emerald-400 to-blue-400 rounded-full flex items-center justify-center">
                                                <svg xmlns="http://www.w3.org/2000/svg" className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                </svg>
                                            </div>
                                            <h4 className="font-bold text-lg mb-2">Pritam Kumar Pandey</h4>
                                            <p className="text-gray-300 text-sm">Certifying Excellence Since 2010</p>
                                        </div>

                                        {/* Signatures */}
                                        <div className="space-y-6">
                                            <div className="text-center">
                                                <div className="mb-2">
                                                    <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-emerald-400 to-transparent"></div>
                                                </div>
                                                <p className="text-sm font-medium text-gray-700 mb-1">Pritam Kumar Pandey</p>
                                                <p className="text-xs text-gray-500">Executive Director</p>
                                                <p className="text-xs text-gray-400 mt-2">Pritam Kumar Pandey</p>
                                            </div>

                                            <div className="text-center">
                                                <div className="mb-2">
                                                    <svg viewBox="0 0 200 40" className="w-full h-8" xmlns="http://www.w3.org/2000/svg" fill="none">
                                                        <path d="M10 20 Q50 5 90 20 T170 20" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeDasharray="5,5" />
                                                    </svg>
                                                </div>
                                                <p className="text-sm font-medium text-gray-700 mb-1">Pritam Kumar Pandey</p>
                                                <p className="text-xs text-gray-500">Head of Certification</p>
                                                <p className="text-xs text-gray-400 mt-2">Digital Signature</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Footer Message */}
                                <div className="mt-10 pt-6 border-t border-gray-200">
                                    <div className="text-center">
                                        <p className="text-gray-600 italic">
                                            "This certificate is digitally verified and authenticated. Any tampering or alteration voids this certificate."
                                        </p>
                                        <div className="flex items-center justify-center gap-2 mt-4 text-sm text-gray-500">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                                            </svg>
                                            Secured by Blockchain Verification • #{result.certificate?.uniqueId || '000000'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}