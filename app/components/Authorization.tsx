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
    <main className="flex min-h-screen items-center justify-center">
      {isRegister ? (
        <form onSubmit={handleRegisterSubmit} onChange={handleRegisterFormData}>
          <div className="card w-96 bg-base-100 shadow-sm">
            <div className="card-body">
              <fieldset className="fieldset bg-base-200 border-base-300 rounded-box w-xs border p-4">
                <legend className="fieldset-legend">Register</legend>
                <label className="label">Username</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Username"
                  name="username"
                />

                <label className="label">Password</label>
                <PasswordInput name="password" placeholder="Password" />

                <label className="label">Confirm password</label>
                <PasswordInput
                  name="password_confirmation"
                  placeholder="Confirm password"
                />

                <p className="text-red-500">
                  {noMatchPasswords ? "Passwords don't match" : ""}
                </p>

                <div className="grid grid-cols-2 gap-2 content-center">
                  <div className="content-center">
                    <label className="label">Profile picture</label>
                    <input
                      type="file"
                      name="avatar"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="file-input file-input-ghost"
                    />
                  </div>

                  <div className="avatar justify-self-end">
                    <div className="w-24 rounded-xl">
                      <img
                        alt="Profile preview"
                        src={
                          avatarPreview ??
                          "https://img.daisyui.com/images/profile/demo/yellingcat@192.webp"
                        }
                      />
                    </div>
                  </div>
                </div>
              </fieldset>
              {error && <p role="alert" className="text-red-500">{error}</p>}
              <div className="mt-6">
                <button className="btn btn-primary btn-block" type="submit" disabled={isLoading}>
                  {isLoading ? "Registering..." : "Register"}
                </button>
              </div>
              <span className="mt-1">
                <button
                  type="button"
                  className="btn-link btn-neutral hover:cursor-pointer hover:text-teal-400"
                  onClick={() => setIsRegister(false)}
                >
                  Already have an account? Login here.
                </button>
              </span>
            </div>
          </div>
        </form>
      ) : (
        <form onSubmit={handleLoginSubmit}>
          <div className="card w-96 bg-base-100 shadow-sm">
            <div className="card-body">
              <fieldset className="fieldset bg-base-200 border-base-300 rounded-box w-xs border p-4">
                <legend className="fieldset-legend">Login</legend>
                <label className="label">Username</label>
                <input
                  type="text"
                  className="input"
                  placeholder="Username"
                  name="username"
                />

                <label className="label">Password</label>
                <PasswordInput name="password" placeholder="Password" />
              </fieldset>
              {error && (
                <p role="alert" className="text-red-500">
                  {error}
                </p>
              )}
              <div className="mt-6">
                <button
                  className="btn btn-primary btn-block"
                  type="submit"
                  disabled={isLoading}
                >
                  {isLoading ? "Logging in..." : "Login"}
                </button>
              </div>

              <span className="mt-1">
                <button
                  type="button"
                  className="btn-link btn-neutral hover:cursor-pointer hover:text-teal-400"
                  onClick={() => setIsRegister(true)}
                >
                  Don&apos;t have an account? Register here.
                </button>
              </span>
            </div>
          </div>
        </form>
      )}
    </main>
  );
}
