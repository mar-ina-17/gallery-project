"use client";

import { useRouter } from "next/navigation";
import {
  ChangeEvent,
  SubmitEvent,
  SyntheticEvent,
  useEffect,
  useState,
} from "react";
import PasswordInput from "./ui/PasswordInput";
import { ArrowRight, Camera, Images, ShieldCheck, Sparkles } from "lucide-react";

export default function Authorization() {
  const [isRegister, setIsRegister] = useState<boolean>(false);
  const [noMatchPasswords, setNoMatchPasswords] = useState<boolean>(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetch("/api/session", { cache: "no-store" })
      .then((response) => {
        if (response.ok) router.replace("/albums");
        else setIsCheckingSession(false);
      })
      .catch(() => setIsCheckingSession(false));
  }, [router]);

  const handleRegisterSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;

    if (!form.reportValidity()) return;

    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/register", { method: "POST", body: new FormData(form) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Registration failed");
      setIsRegister(false);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Registration failed");
    } finally { setIsLoading(false); }
  };

  const handleLoginSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const form = event.currentTarget;

    if (!form.reportValidity() || isLoading) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        body: new FormData(form),
      });

      const result = await response.json();

      // Handle unsuccessful login
      if (!response.ok) {
        setError(result.error ?? "Invalid username or password");
        return;
      }

      // Handle successful login
      setIsCheckingSession(true);
      router.replace("/albums");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const imageUrl = URL.createObjectURL(file);
    setAvatarPreview(imageUrl);
  };

  const handleRegisterFormData = (event: SyntheticEvent<HTMLFormElement>) => {
    const form = event.currentTarget;

    const passwordInput = form.elements.namedItem(
      "password",
    ) as HTMLInputElement;

    const confirmInput = form.elements.namedItem(
      "password_confirmation",
    ) as HTMLInputElement;

    const passwordsMatch = passwordInput.value === confirmInput.value;

    confirmInput.setCustomValidity(
      passwordsMatch ? "" : "Passwords do not match",
    );

    setNoMatchPasswords(!passwordsMatch && confirmInput.value.length > 0);
  };

  if (isCheckingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary" />
      </main>
    );
  }
  return (
    <main className="relative flex min-h-screen items-center overflow-hidden bg-base-200/50 px-4 py-4 sm:px-8 sm:py-6">
      <div className="pointer-events-none absolute -left-24 -top-24 size-80 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 right-0 size-96 rounded-full bg-primary/5 blur-3xl" />

      <div className="relative mx-auto grid w-full max-w-6xl overflow-hidden rounded-[2rem] border border-white/40 bg-base-100/80 shadow-2xl backdrop-blur-xl lg:h-[calc(100vh-3rem)] lg:max-h-[700px] lg:grid-cols-[1.08fr_0.92fr]">
        <section className="relative hidden overflow-hidden bg-gradient-to-br from-primary to-primary/75 p-8 text-primary-content sm:p-12 lg:block lg:p-12">
          <div className="absolute -right-20 -top-20 size-64 rounded-full border-[36px] border-white/10" />
          <div className="absolute -bottom-20 -left-16 size-72 rounded-full bg-white/10 blur-sm" />
          <div className="relative flex h-full flex-col justify-between gap-10">
            <div>
              <div className="mb-7 inline-flex items-center gap-3 rounded-2xl bg-white/15 px-4 py-3 shadow-lg backdrop-blur-md">
                <span className="flex size-10 items-center justify-center rounded-xl bg-white text-primary"><Images size={23} /></span>
                <span className="text-2xl font-black tracking-tight">MyGallery</span>
              </div>
              <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.24em] text-white/75"><Sparkles size={15} />Your memories, together</p>
              <h1 className="max-w-xl text-4xl font-black leading-[1.08] tracking-tight text-white sm:text-5xl">
                A colorful home for every moment.
              </h1>
              <p className="mt-6 max-w-lg text-base leading-7 text-white/80 sm:text-lg">
                Organize albums, share memories with collaborators, and keep your favorite photos close.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
                <Camera className="mb-3" size={22} />
                <p className="font-bold">Beautifully organized</p>
                <p className="mt-1 text-sm text-white/70">Albums and photos in one clear view.</p>
              </div>
              <div className="rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-md">
                <ShieldCheck className="mb-3" size={22} />
                <p className="font-bold">Shared on your terms</p>
                <p className="mt-1 text-sm text-white/70">Private, public, or collaborative.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="flex items-center overflow-y-auto p-6 sm:p-8 lg:p-10">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-6 lg:hidden">
              <p className="text-3xl font-black tracking-tight">My<span className="text-primary">Gallery</span></p>
            </div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-primary">{isRegister ? "Join the gallery" : "Welcome back"}</p>
            <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">{isRegister ? "Create your account" : "Sign in to MyGallery"}</h2>
            <p className="mt-3 text-sm leading-6 text-base-content/60">{isRegister ? "Create a profile and start building your photo collection." : "Continue organizing and sharing your favorite moments."}</p>

            <div className="mt-5 grid grid-cols-2 rounded-xl bg-base-200 p-1">
              <button type="button" onClick={() => { setIsRegister(false); setError(null); }}
                className={`rounded-lg px-4 py-2.5 text-sm font-bold transition ${!isRegister ? "bg-base-100 text-primary shadow" : "text-base-content/55 hover:text-base-content"}`}>Login</button>
              <button type="button" onClick={() => { setIsRegister(true); setError(null); }}
                className={`rounded-lg px-4 py-2.5 text-sm font-bold transition ${isRegister ? "bg-base-100 text-primary shadow" : "text-base-content/55 hover:text-base-content"}`}>Register</button>
            </div>

            {isRegister ? (
              <form onSubmit={handleRegisterSubmit} onChange={handleRegisterFormData} className="mt-5 space-y-3">
                <label className="fieldset"><span className="fieldset-legend">Username</span>
                  <input type="text" className="input w-full bg-base-100" placeholder="Choose a username" name="username" required />
                </label>
                <label className="fieldset"><span className="fieldset-legend">Password</span><PasswordInput name="password" placeholder="Create a password" /></label>
                <label className="fieldset"><span className="fieldset-legend">Confirm password</span><PasswordInput name="password_confirmation" placeholder="Repeat your password" /></label>
                {noMatchPasswords && <p className="text-sm font-medium text-error">Passwords don&apos;t match</p>}
                <div className="flex items-center gap-4 rounded-2xl border border-base-300 bg-base-200/60 p-3">
                  <div className="avatar"><div className="size-16 rounded-xl ring-2 ring-primary/25">
                    <img alt="Profile preview" src={avatarPreview ?? "https://img.daisyui.com/images/profile/demo/yellingcat@192.webp"} className="object-cover" />
                  </div></div>
                  <label className="min-w-0 flex-1 cursor-pointer"><span className="mb-1 block text-sm font-bold">Profile picture</span>
                    <span className="block text-xs text-base-content/55">JPG, PNG or WebP</span>
                    <input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" onChange={handleImageChange} className="file-input file-input-sm mt-2 w-full" />
                  </label>
                </div>
                {error && <p role="alert" className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm font-medium text-error">{error}</p>}
                <button className="btn btn-primary btn-block mt-2 gap-2" type="submit" disabled={isLoading}>
                  {isLoading && <span className="loading loading-spinner loading-sm" />}{isLoading ? "Creating account..." : "Create account"}{!isLoading && <ArrowRight size={18} />}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4">
                <label className="fieldset"><span className="fieldset-legend">Username</span>
                  <input type="text" className="input w-full bg-base-100" placeholder="Enter your username" name="username" required autoFocus />
                </label>
                <label className="fieldset"><span className="fieldset-legend">Password</span><PasswordInput name="password" placeholder="Enter your password" /></label>
                {error && <p role="alert" className="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm font-medium text-error">{error}</p>}
                <button className="btn btn-primary btn-block gap-2" type="submit" disabled={isLoading}>
                  {isLoading && <span className="loading loading-spinner loading-sm" />}{isLoading ? "Signing in..." : "Sign in"}{!isLoading && <ArrowRight size={18} />}
                </button>
              </form>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
