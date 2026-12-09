"use client";

import { useState } from "react";
import { Eye, EyeOff, KeyRound, Loader2, LogOut, ShieldCheck } from "lucide-react";
import { getVendorPortalCategoryMeta } from "@/lib/vendorPortalMeta";
import { ED_BTN_GOLD_OUTLINE, ED_BTN_PRIMARY, ED_CARD, ED_INPUT, ED_LABEL } from "../editorialTheme";
import type { PhotographerProfileData } from "../types";

interface Props {
  profile: PhotographerProfileData | null;
  onRefresh: () => Promise<void>;
  onLogout: () => void;
  showToast: (msg: string, type?: "success" | "error") => void;
}

export function PhotographerSettingsSection({ profile, onRefresh, onLogout, showToast }: Props) {
  const [ownerName, setOwnerName] = useState(profile?.ownerName || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [whatsapp, setWhatsapp] = useState(profile?.whatsapp || "");
  const [email, setEmail] = useState(profile?.email || "");
  const [savingInfo, setSavingInfo] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const [savingVisibility, setSavingVisibility] = useState(false);
  const isPublished = profile?.publicationStatus === "published";
  const portalMeta = getVendorPortalCategoryMeta(
    profile?.categorySlug,
    profile?.categoryName
  );

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingInfo(true);
    try {
      const res = await fetch("/api/vendor/photographer/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ownerName, phone, whatsapp, email }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed to update account info");
      await onRefresh();
      showToast("Account contact information updated", "success");
    } catch (err: any) {
      showToast(err?.message || "Update failed", "error");
    } finally {
      setSavingInfo(false);
    }
  };

  const handleToggleVisibility = async (next: "published" | "draft") => {
    setSavingVisibility(true);
    try {
      const res = await fetch("/api/vendor/photographer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ publicationStatus: next }),
      });
      if (!res.ok) throw new Error("Failed to update visibility");
      await onRefresh();
      showToast(
        next === "published"
          ? `Storefront is now live in the Cloche ${portalMeta.categoryLabel} directory`
          : "Storefront switched to Draft (hidden from public view)",
        "success"
      );
    } catch (err: any) {
      showToast(err?.message || "Visibility update failed", "error");
    } finally {
      setSavingVisibility(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showToast("New password and confirmation do not match", "error");
      return;
    }
    if (newPassword.length < 8) {
      showToast("New password must be at least 8 characters", "error");
      return;
    }
    setSavingPw(true);
    try {
      const res = await fetch("/api/vendor/photographer/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          action: "change_password",
          currentPassword,
          newPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed to change password");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      showToast("Password updated cleanly. Use your new password on next login.", "success");
    } catch (err: any) {
      showToast(err?.message || "Password change failed", "error");
    } finally {
      setSavingPw(false);
    }
  };

  const inputCls = ED_INPUT;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#FFFFFF]">Business Settings</h2>
        <p className="text-xs font-normal text-[#FFFFFF]/75 mt-0.5">
          Manage your studio account credentials, storefront visibility, and session security
        </p>
      </div>

      {/* Storefront Visibility */}
      <div className={`${ED_CARD} p-3.5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4`}>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {isPublished ? (
              <Eye className="w-4 h-4 text-[#0F4C45]" />
            ) : (
              <EyeOff className="w-4 h-4 text-[#C49A45]" />
            )}
            <h3 className="font-serif text-lg font-medium text-[#0F4C45]">
              Public Listing Visibility
            </h3>
          </div>
          <p className="text-xs font-normal text-[#0F4C45]/65">
            {isPublished
              ? `Your business is currently published and visible in the Cloche ${portalMeta.categoryLabel} directory.`
              : "Your business is in Draft mode and hidden from public search & profile links."}
          </p>
        </div>

        <button
          type="button"
          disabled={savingVisibility}
          onClick={() => handleToggleVisibility(isPublished ? "draft" : "published")}
          className={
            isPublished
              ? `${ED_BTN_GOLD_OUTLINE} self-start sm:self-auto shrink-0`
              : `${ED_BTN_PRIMARY} self-start sm:self-auto shrink-0`
          }
        >
          {isPublished ? "Unpublish to Draft" : "Publish Profile Live"}
        </button>
      </div>

      {/* Account Info */}
      <form
        onSubmit={handleSaveAccount}
        className={`${ED_CARD} p-3.5 sm:p-6 space-y-3 sm:space-y-4`}
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#C49A45]" />
          <h3 className="font-serif text-lg font-medium text-[#0F4C45]">
            Account &amp; Primary Contact
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={ED_LABEL}>Owner Name</label>
            <input
              type="text"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={ED_LABEL}>Contact Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={ED_LABEL}>Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={ED_LABEL}>WhatsApp Number</label>
            <input
              type="text"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingInfo}
            className={ED_BTN_PRIMARY}
          >
            {savingInfo && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Save Contact Details
          </button>
        </div>
      </form>

      {/* Password Change */}
      <form
        onSubmit={handlePasswordChange}
        className={`${ED_CARD} p-3.5 sm:p-6 space-y-3 sm:space-y-4`}
      >
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[#C49A45]" />
          <h3 className="font-serif text-lg font-medium text-[#0F4C45]">Change Password</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={ED_LABEL}>
              Current Password
            </label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={ED_LABEL}>New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={ED_LABEL}>
              Confirm New Password
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingPw}
            className={ED_BTN_PRIMARY}
          >
            {savingPw && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Update Password
          </button>
        </div>
      </form>

      {/* Logout */}
      <div className={`${ED_CARD} border-[#C49A45]/30 p-3.5 sm:p-6 flex items-center justify-between gap-3 sm:gap-4`}>
        <div>
          <h3 className="font-serif text-base font-medium text-[#0F4C45]">Sign Out of Studio Session</h3>
          <p className="text-xs font-normal text-[#0F4C45]/65 mt-0.5">
            Clears your authenticated vendor cookies cleanly on this device.
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className={ED_BTN_GOLD_OUTLINE}
        >
          <LogOut className="w-3.5 h-3.5 text-[#C49A45]" />
          Log Out
        </button>
      </div>
    </div>
  );
}

