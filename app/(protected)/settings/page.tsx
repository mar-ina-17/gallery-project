"use client";

import type { ActiveUser } from "@/app/types";
import { Camera, Save, Settings, Shield, Trash2, UserRound, X } from "lucide-react";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import ConfirmDialog from "@/app/components/ui/ConfirmDialog";
import { readApiError } from "@/app/lib/api-error";

const fallbackAvatar = "https://img.daisyui.com/images/profile/demo/yellingcat@192.webp";

export default function SettingsPage() {
  const [user, setUser] = useState<ActiveUser | null>(null);
  const [username, setUsername] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [activeDialog, setActiveDialog] = useState<"password" | "delete" | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const notify = (kind: "success" | "error", text: string) => setToast({ kind, text });

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    fetch("/api/users/me", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load your profile");
        return response.json();
      })
      .then(({ user }: { user: ActiveUser }) => {
        setUser(user);
        setUsername(user.username);
      })
      .catch((cause) => setToast({ kind: "error", text: cause.message }));
  }, []);

  useEffect(() => {
    if (avatarPreview) return () => URL.revokeObjectURL(avatarPreview);
  }, [avatarPreview]);

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || busy) return;
    setBusy(true);
    try {
      const data = new FormData();
      data.set("username", username);
      if (avatarFile) data.set("avatar", avatarFile);
      const response = await fetch("/api/users/me", { method: "PATCH", body: data });
      if (!response.ok) throw new Error(await readApiError(response, "Could not save profile"));
      const result = await response.json();
      setUser(result.user); setUsername(result.user.username);
      setAvatarFile(null); setAvatarPreview(null);
      notify("success", "Profile updated");
      window.dispatchEvent(new CustomEvent("profile-updated", { detail: result.user }));
    } catch (cause) {
      notify("error", cause instanceof Error ? cause.message : "Could not save profile");
    } finally { setBusy(false); }
  };

  const handlePassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setToast(null);
    setPasswordError(null);
    setActiveDialog("password");
  };

  const confirmPassword = async () => {
    if (busy) return;
    setBusy(true);
    setPasswordError(null);
    try {
      const response = await fetch("/api/users/me/password", {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!response.ok) throw new Error(await readApiError(response, "Could not update password"));
      setActiveDialog(null);
      window.location.replace("/");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not update password";
      setPasswordError(message);
      notify("error", message);
    } finally { setBusy(false); }
  };

  const handleDelete = () => {
    if (busy) return;
    setToast(null);
    setDeletePassword("");
    setDeleteConfirmation("");
    setDeleteError(null);
    setActiveDialog("delete");
  };

  const confirmDelete = async () => {
    if (busy || !deletePassword || deleteConfirmation !== "DELETE") return;
    setBusy(true);
    setDeleteError(null);
    try {
      const response = await fetch("/api/users/me", {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: deletePassword, confirm: "DELETE" }),
      });
      if (!response.ok) throw new Error(await readApiError(response, "Could not delete account"));
      setActiveDialog(null);
      window.location.replace("/");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not delete account";
      setDeleteError(message);
      notify("error", message);
    } finally { setBusy(false); }
  };

  const closeDialog = () => {
    if (busy) return;
    setActiveDialog(null);
    setDeletePassword("");
    setDeleteConfirmation("");
  };

  const toastView = toast && (
    <div className="fixed right-4 top-4 z-[200] w-[min(24rem,calc(100vw-2rem))]">
      <div role={toast.kind === "error" ? "alert" : "status"} className={`alert border shadow-xl ${toast.kind === "error" ? "alert-error" : "alert-success"}`}>
        <span>{toast.text}</span>
        <button type="button" className="btn btn-ghost btn-xs btn-circle" aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={15} /></button>
      </div>
    </div>
  );

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-10">
      <div className="mb-8">
        <h1 className="flex items-center gap-3 text-3xl font-bold"><Settings className="text-primary" size={30} />Settings</h1>
        <p className="mt-2 text-base-content/60">Manage your account and gallery preferences.</p>
      </div>
      {!activeDialog && toastView}
      <form onSubmit={handleSave} className="space-y-6">
        <section className="card border border-base-300 bg-base-100 shadow-sm"><div className="card-body gap-6">
          <h2 className="card-title"><UserRound size={21} className="text-primary" />Profile</h2>
          <div className="flex flex-wrap items-center gap-5">
            <div className="avatar"><div className="w-24 rounded-2xl ring-2 ring-primary/20">
              <img src={avatarPreview || user?.avatar || fallbackAvatar} alt="Profile avatar" className="object-cover" />
            </div></div>
            <div className="space-y-2">
              <label htmlFor="avatar-upload" className="btn btn-outline btn-sm gap-2"><Camera size={17} />Change picture</label>
              <input id="avatar-upload" type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleAvatarChange} />
              <p className="text-xs text-base-content/50">Choose a JPG, PNG or WebP image (up to 5 MB).</p>
            </div>
            <fieldset className="fieldset ml-auto"><legend className="fieldset-legend">Username</legend>
              <input className="input w-[230px]" value={username} onChange={(event) => setUsername(event.target.value)} minLength={3} maxLength={30} required />
            </fieldset>
          </div>
        </div></section>
        <div className="flex justify-end"><button type="submit" disabled={busy || !user} className="btn btn-primary gap-2">
          {busy ? <span className="loading loading-spinner loading-sm" /> : <Save size={18} />}Save profile
        </button></div>
      </form>
      <form onSubmit={handlePassword} className="card mt-8 border border-base-300 bg-base-100 shadow-sm"><div className="card-body">
        <h2 className="card-title"><Shield size={21} className="text-primary" />Security</h2>
        <p className="text-sm text-base-content/60">Changing your password signs you out of every session.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <fieldset className="fieldset"><legend className="fieldset-legend">Current password</legend>
            <input type="password" className="input w-full" autoComplete="current-password" value={currentPassword} onChange={(event) => { setCurrentPassword(event.target.value); setPasswordError(null); }} required />
          </fieldset>
          <fieldset className="fieldset"><legend className="fieldset-legend">New password</legend>
            <input type="password" className="input w-full" autoComplete="new-password" value={newPassword} onChange={(event) => { setNewPassword(event.target.value); setPasswordError(null); }} minLength={8} required />
          </fieldset>
        </div>
        {passwordError && activeDialog !== "password" && <p role="alert" className="text-sm text-error">{passwordError}</p>}
        <div className="card-actions justify-end"><button type="submit" className="btn btn-primary" disabled={busy || !user}>Change password</button></div>
      </div></form>
      <section className="card mt-10 border border-error/40 bg-base-100"><div className="card-body">
        <h2 className="card-title text-error"><Trash2 size={21} />Danger zone</h2>
        <p className="text-sm text-base-content/60">Permanently delete your account and gallery data. This cannot be undone.</p>
        {deleteError && activeDialog !== "delete" && <p role="alert" className="text-sm text-error">{deleteError}</p>}
        <div className="card-actions justify-end"><button type="button" className="btn btn-error btn-outline" onClick={handleDelete} disabled={busy || !user}>Delete account</button></div>
      </div></section>
      <ConfirmDialog
        open={activeDialog === "password"}
        title="Change your password?"
        description="Your new password will take effect immediately. You will be signed out on every device and need to log in again."
        confirmLabel="Change password"
        icon={<Shield size={24} />}
        busy={busy}
        error={passwordError}
        toast={activeDialog === "password" ? toastView : null}
        onConfirm={confirmPassword}
        onClose={closeDialog}
      />
      <ConfirmDialog
        open={activeDialog === "delete"}
        title="Delete your account?"
        description="Your account, owned albums, and photos will be permanently removed. This cannot be undone."
        confirmLabel="Delete account"
        icon={<Trash2 size={24} />}
        tone="error"
        busy={busy}
        disabled={!deletePassword || deleteConfirmation !== "DELETE"}
        error={deleteError}
        toast={activeDialog === "delete" ? toastView : null}
        onConfirm={confirmDelete}
        onClose={closeDialog}
      >
        <div className="space-y-4">
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Current password</legend>
            <input type="password" className="input w-full" autoComplete="current-password" value={deletePassword} onChange={(event) => { setDeletePassword(event.target.value); setDeleteError(null); }} autoFocus />
          </fieldset>
          <fieldset className="fieldset">
            <legend className="fieldset-legend">Type DELETE to confirm</legend>
            <input type="text" className="input w-full" autoComplete="off" value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} placeholder="DELETE" />
          </fieldset>
        </div>
      </ConfirmDialog>
    </main>
  );
}
