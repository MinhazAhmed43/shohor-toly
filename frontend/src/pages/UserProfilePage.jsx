import ImageUpload from '../components/common/ImageUpload';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Mail,
  Phone,
  Shield,
  CheckCircle2,
  AlertTriangle,
  Store,
  LogOut,
  KeyRound
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/apiClient';
import { BUSINESS_CATEGORIES } from '../services/businessService';

export default function UserProfilePage() {
  const { user, setUser, logout, logoutAll } = useAuth();
  const navigate = useNavigate();

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    profileImage: user?.profileImage || ''
  });
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  // Password change state
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [pwdMsg, setPwdMsg] = useState({ type: '', text: '' });
  const [changingPwd, setChangingPwd] = useState(false);

  // Email verification resend
  const [verifyMsg, setVerifyMsg] = useState({ type: '', text: '', devUrl: '' });
  const [sendingVerify, setSendingVerify] = useState(false);

  // Merchant Application state
  const [applications, setApplications] = useState([]);
  const [merchantForm, setMerchantForm] = useState({
    businessName: '',
    businessCategory: BUSINESS_CATEGORIES[0]?.name || 'Food & Dining',
    businessAddress: '',
    contactNumber: user?.phone || '',
    supportingInformation: ''
  });
  const [merchantMsg, setMerchantMsg] = useState({ type: '', text: '' });
  const [submittingMerchant, setSubmittingMerchant] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({
        name: user.name || '',
        phone: user.phone || '',
        profileImage: user.profileImage || ''
      });
    }
  }, [user]);

  useEffect(() => {
    async function loadApplications() {
      try {
        const res = await apiClient.get('/merchant-applications/me');
        setApplications(res.data || []);
      } catch {
        // Ignore if none
      }
    }
    loadApplications();
  }, []);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    try {
      setSavingProfile(true);
      const res = await apiClient.put('/users/me', profileForm);
      if (res?.data?.user) {
        setUser(res.data.user);
      }
      setProfileMsg({ type: 'success', text: res.message || 'Profile updated.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.message });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdMsg({ type: '', text: '' });
    try {
      setChangingPwd(true);
      const res = await apiClient.patch('/users/me/password', pwdForm);
      setPwdMsg({ type: 'success', text: res.message });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setPwdMsg({ type: 'error', text: err.message });
    } finally {
      setChangingPwd(false);
    }
  };

  const handleResendVerification = async () => {
    setVerifyMsg({ type: '', text: '', devUrl: '' });
    try {
      setSendingVerify(true);
      const res = await apiClient.post('/auth/resend-verification');
      setVerifyMsg({
        type: 'success',
        text: res.message,
        devUrl: res.data?.devVerificationUrl || ''
      });
    } catch (err) {
      setVerifyMsg({ type: 'error', text: err.message, devUrl: '' });
    } finally {
      setSendingVerify(false);
    }
  };

  const handleMerchantSubmit = async (e) => {
    e.preventDefault();
    setMerchantMsg({ type: '', text: '' });
    try {
      setSubmittingMerchant(true);
      const res = await apiClient.post('/merchant-applications', merchantForm);
      setMerchantMsg({ type: 'success', text: res.message });
      if (res.data) {
        setApplications((prev) => [res.data, ...prev]);
      }
    } catch (err) {
      setMerchantMsg({ type: 'error', text: err.message });
    } finally {
      setSubmittingMerchant(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleLogoutAll = async () => {
    await logoutAll();
    navigate('/login');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Account Summary Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-blue-700 text-white font-bold text-xl flex items-center justify-center overflow-hidden">
            {user?.profileImage ? (
              <img src={user.profileImage} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              (user?.name || 'U').charAt(0).toUpperCase()
            )}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-slate-900">{user?.name}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-blue-50 text-blue-700 border border-blue-200">
                {user?.role}
              </span>
              {user?.emailVerified ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700">
                  <AlertTriangle className="w-3.5 h-3.5" /> Unverified Email
                </span>
              )}
            </div>
            <p className="text-sm text-slate-500 mt-0.5">{user?.email}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleLogout}
            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold inline-flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" /> Logout
          </button>
          <button
            onClick={handleLogoutAll}
            className="px-4 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-sm font-semibold"
          >
            Logout All Devices
          </button>
        </div>
      </div>

      {/* Email Verification Notice */}
      {!user?.emailVerified && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-amber-900">Verify your email address</h3>
            <p className="text-xs text-amber-800 mt-0.5">
              Verify your email to secure your account and unlock full community & merchant features.
            </p>
            {verifyMsg.text && (
              <p className="text-xs font-medium text-blue-800 mt-2">{verifyMsg.text}</p>
            )}
            {verifyMsg.devUrl && (
              <a
                href={verifyMsg.devUrl}
                className="inline-block text-xs text-blue-700 underline mt-1 break-all"
              >
                {verifyMsg.devUrl}
              </a>
            )}
          </div>
          <button
            onClick={handleResendVerification}
            disabled={sendingVerify}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold shrink-0"
          >
            {sendingVerify ? 'Generating...' : 'Send Verification Link'}
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Details Form */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
            <User className="w-4 h-4 text-blue-700" /> Personal Information
          </h2>

          {profileMsg.text && (
            <div
              className={`mb-4 p-3 rounded-xl text-xs font-medium ${
                profileMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}
            >
              {profileMsg.text}
            </div>
          )}

          <form onSubmit={handleProfileSave} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address <span className="text-slate-400 font-normal">(Read-only)</span>
              </label>
              <div className="flex items-center gap-2 px-3.5 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-500">
                <Mail className="w-4 h-4" />
                <span>{user?.email}</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                  placeholder="+880 1XXX-XXXXXX"
                  className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Profile Image URL</label>
              <input
                type="url"
                value={profileForm.profileImage}
                onChange={(e) => setProfileForm({ ...profileForm, profileImage: e.target.value })}
                placeholder="https://example.com/avatar.jpg"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
              />
              <ImageUpload onUploaded={(url) => setProfileForm((f) => ({ ...f, profileImage: url }))} />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold transition"
            >
              {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        {/* Security & Password Change */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
            <KeyRound className="w-4 h-4 text-orange-500" /> Change Password
          </h2>

          {pwdMsg.text && (
            <div
              className={`mb-4 p-3 rounded-xl text-xs font-medium ${
                pwdMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}
            >
              {pwdMsg.text}
            </div>
          )}

          <form onSubmit={handlePasswordChange} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Current Password</label>
              <input
                type="password"
                value={pwdForm.currentPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
              <input
                type="password"
                value={pwdForm.newPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                placeholder="Min 8 chars, uppercase, lowercase, number"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm New Password</label>
              <input
                type="password"
                value={pwdForm.confirmPassword}
                onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                required
              />
            </div>

            <button
              type="submit"
              disabled={changingPwd}
              className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold transition"
            >
              {changingPwd ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>

      {/* Merchant Onboarding Application Section (for standard 'user' accounts) */}
      {user?.role === 'user' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-1">
            <Store className="w-5 h-5 text-blue-700" />
            <h2 className="text-base font-bold text-slate-900">Become a Shohor Toly Merchant</h2>
          </div>
          <p className="text-xs text-slate-600 mb-5">
            Own a shop, restaurant, clinic, or local service in Narayanganj? Submit an application for Super Admin verification.
          </p>

          {merchantMsg.text && (
            <div
              className={`mb-4 p-3 rounded-xl text-xs font-medium ${
                merchantMsg.type === 'success'
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-red-50 text-red-700 border border-red-200'
              }`}
            >
              {merchantMsg.text}
            </div>
          )}

          <form onSubmit={handleMerchantSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name *</label>
              <input
                type="text"
                value={merchantForm.businessName}
                onChange={(e) => setMerchantForm({ ...merchantForm, businessName: e.target.value })}
                placeholder="e.g. Narayanganj AC Servicing"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Business Category *</label>
              <select
                value={merchantForm.businessCategory}
                onChange={(e) => setMerchantForm({ ...merchantForm, businessCategory: e.target.value })}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white"
              >
                {BUSINESS_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Business Address *</label>
              <input
                type="text"
                value={merchantForm.businessAddress}
                onChange={(e) => setMerchantForm({ ...merchantForm, businessAddress: e.target.value })}
                placeholder="Street, Area, Narayanganj"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Business Contact Number *</label>
              <input
                type="tel"
                value={merchantForm.contactNumber}
                onChange={(e) => setMerchantForm({ ...merchantForm, contactNumber: e.target.value })}
                placeholder="+880 1XXX-XXXXXX"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Supporting Information (Trade license, Facebook page, or shop details)
              </label>
              <textarea
                rows={3}
                value={merchantForm.supportingInformation}
                onChange={(e) =>
                  setMerchantForm({ ...merchantForm, supportingInformation: e.target.value })
                }
                placeholder="Tell us briefly about your business..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={submittingMerchant}
                className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Shield className="w-4 h-4" />
                {submittingMerchant ? 'Submitting...' : 'Submit Merchant Application'}
              </button>
            </div>
          </form>

          {applications.length > 0 && (
            <div className="mt-6 pt-5 border-t border-slate-200">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Your Application History
              </h3>
              <div className="space-y-2.5">
                {applications.map((app) => (
                  <div
                    key={app._id}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{app.businessName}</p>
                      <p className="text-xs text-slate-500">
                        {app.businessCategory} • {app.businessAddress}
                      </p>
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-bold uppercase w-fit ${
                        app.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : app.status === 'rejected'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}