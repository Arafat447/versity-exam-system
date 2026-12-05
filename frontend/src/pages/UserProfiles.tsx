import React, { useState } from 'react';
import PageBreadcrumb from '@/components/common/PageBreadCrumb';
import PageMeta from '@/components/common/PageMeta';
import Button from '@/components/ui/button/Button';
import Input from '@/components/form/input/InputField';
import Label from '@/components/form/Label';
import { useAuth } from '@/context/AuthContext';
import { authService } from '@/services/auth.service';

export default function UserProfiles() {
  const { user, role, refreshUser } = useAuth();

  // Edit Profile Form State
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  // Change Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');

  // Handle Profile Update
  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccess('');
    setProfileError('');
    setUpdatingProfile(true);

    try {
      await authService.updateProfile({ name, email });
      await refreshUser();
      setProfileSuccess('Profile details updated successfully!');
    } catch (err: any) {
      setProfileError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setUpdatingProfile(false);
    }
  };

  // Handle Password Change
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSuccess('');
    setPasswordError('');

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation password do not match.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }

    setUpdatingPassword(true);
    try {
      const res = await authService.changePassword({
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setPasswordSuccess(res.message || 'Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.errors?.current_password?.[0] ||
        err.response?.data?.errors?.password?.[0] ||
        err.response?.data?.message ||
        'Failed to change password.';
      setPasswordError(errorMsg);
    } finally {
      setUpdatingPassword(false);
    }
  };

  return (
    <>
      <PageMeta
        title="User Profile & Account Security | University Exam System"
        description="Manage your university account profile, academic credentials, and password security."
      />
      <PageBreadcrumb pageTitle="Account Profile" />

      <div className="space-y-6">
        {/* User Identity Header Card */}
        <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 lg:p-8 border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {/* Avatar Circle */}
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-brand-600 to-brand-400 text-white flex items-center justify-center text-3xl font-extrabold shadow-lg shadow-brand-500/20">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'SU'}
            </div>

            {/* Basic Info */}
            <div className="space-y-1 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-bold text-gray-800 dark:text-white/90">
                  {user?.name}
                </h2>
                <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400 border border-brand-200/60 dark:border-brand-500/20">
                  {role}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-success-500 animate-pulse" />
                  Active Account
                </span>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {user?.email}
              </p>
            </div>
          </div>
        </div>

        {/* Academic & Role-Specific Credentials */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {role === 'student' && user?.student && (
            <>
              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">
                  Student ID / Roll
                </span>
                <p className="text-lg font-bold text-gray-800 dark:text-white">
                  {user.student.student_id}
                </p>
                <span className="text-xs text-gray-400 mt-1 block">
                  Batch: {user.student.batch || '2024'}
                </span>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">
                  Academic Department
                </span>
                <p className="text-lg font-bold text-gray-800 dark:text-white">
                  {user.student.department?.name || 'Department of Computer Science'}
                </p>
                <span className="text-xs text-brand-500 font-semibold mt-1 block">
                  Code: {user.student.department?.code || 'CSE'}
                </span>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">
                  Current Semester
                </span>
                <p className="text-lg font-bold text-gray-800 dark:text-white">
                  {user.student.semester || 'Fall 2026'}
                </p>
                <span className="text-xs text-success-500 font-medium mt-1 block">
                  Status: Regular Student
                </span>
              </div>
            </>
          )}

          {role === 'teacher' && user?.teacher && (
            <>
              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">
                  Faculty Employee ID
                </span>
                <p className="text-lg font-bold text-gray-800 dark:text-white">
                  {user.teacher.employee_id}
                </p>
                <span className="text-xs text-gray-400 mt-1 block">Faculty Member</span>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">
                  Academic Designation
                </span>
                <p className="text-lg font-bold text-gray-800 dark:text-white">
                  {user.teacher.designation || 'Assistant Professor'}
                </p>
                <span className="text-xs text-brand-500 font-semibold mt-1 block">Full-time Faculty</span>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">
                  Department
                </span>
                <p className="text-lg font-bold text-gray-800 dark:text-white">
                  {user.teacher.department?.name || 'Department of Computer Science'}
                </p>
                <span className="text-xs text-gray-400 mt-1 block">
                  Code: {user.teacher.department?.code || 'CSE'}
                </span>
              </div>
            </>
          )}

          {role === 'admin' && (
            <>
              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">
                  Authorization Level
                </span>
                <p className="text-lg font-bold text-purple-600 dark:text-purple-400">
                  Super Administrator
                </p>
                <span className="text-xs text-gray-400 mt-1 block">Full System Access</span>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">
                  Management Scope
                </span>
                <p className="text-lg font-bold text-gray-800 dark:text-white">
                  University-Wide
                </p>
                <span className="text-xs text-gray-400 mt-1 block">Departments, Faculty & Students</span>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl border border-gray-200/80 dark:border-gray-700/80 shadow-xs">
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block mb-1">
                  Security Protocol
                </span>
                <p className="text-lg font-bold text-success-600 dark:text-success-400">
                  Sanctum Token Auth
                </p>
                <span className="text-xs text-gray-400 mt-1 block">Protected REST API</span>
              </div>
            </>
          )}
        </div>

        {/* Profile Details Edit & Change Password Forms */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Edit Profile Form */}
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 sm:p-8 border border-gray-200/80 dark:border-gray-700/80 shadow-xs space-y-6">
            <div>
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">
                Personal Information
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Update your account display name and primary contact email
              </p>
            </div>

            {profileSuccess && (
              <div className="p-4 rounded-xl bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400 text-sm font-medium border border-success-200/60 dark:border-success-500/20">
                ✓ {profileSuccess}
              </div>
            )}

            {profileError && (
              <div className="p-4 rounded-xl bg-error-50 text-error-700 dark:bg-error-500/10 dark:text-error-400 text-sm font-medium border border-error-200/60 dark:border-error-500/20">
                ⚠️ {profileError}
              </div>
            )}

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="account_role">Assigned Role</Label>
                <Input
                  id="account_role"
                  type="text"
                  value={role?.toUpperCase() || ''}
                  disabled
                  className="bg-gray-100 dark:bg-gray-700 cursor-not-allowed text-gray-500"
                />
                <span className="text-[11px] text-gray-400 mt-1 block">
                  Role permissions are centrally controlled by University Administration.
                </span>
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  size="md"
                  disabled={updatingProfile}
                  className="bg-brand-500 hover:bg-brand-600 text-white font-semibold"
                >
                  {updatingProfile ? 'Saving Changes...' : 'Save Profile Changes'}
                </Button>
              </div>
            </form>
          </div>

          {/* Change Password Form */}
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 sm:p-8 border border-gray-200/80 dark:border-gray-700/80 shadow-xs space-y-6">
            <div>
              <h3 className="text-lg font-bold text-gray-800 dark:text-white">
                Change Password & Security
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Ensure your account is using a strong and unique password
              </p>
            </div>

            {passwordSuccess && (
              <div className="p-4 rounded-xl bg-success-50 text-success-700 dark:bg-success-500/10 dark:text-success-400 text-sm font-medium border border-success-200/60 dark:border-success-500/20">
                ✓ {passwordSuccess}
              </div>
            )}

            {passwordError && (
              <div className="p-4 rounded-xl bg-error-50 text-error-700 dark:bg-error-500/10 dark:text-error-400 text-sm font-medium border border-error-200/60 dark:border-error-500/20">
                ⚠️ {passwordError}
              </div>
            )}

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <Label htmlFor="current_password">Current Password</Label>
                <Input
                  id="current_password"
                  type="password"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="new_password">New Password</Label>
                <Input
                  id="new_password"
                  type="password"
                  placeholder="Enter new password (min. 6 characters)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label htmlFor="confirm_password">Confirm New Password</Label>
                <Input
                  id="confirm_password"
                  type="password"
                  placeholder="Re-type new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  size="md"
                  disabled={updatingPassword}
                  className="bg-brand-500 hover:bg-brand-600 text-white font-semibold"
                >
                  {updatingPassword ? 'Updating Password...' : 'Update Password'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
