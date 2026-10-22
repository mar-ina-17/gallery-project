"use client";

import { SubmitEvent, useState } from "react";

export default function Login() {
  const [isRegister, setIsRegister] = useState<boolean>(false);

  const handleRegisterSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    console.log(Object.fromEntries(formData.entries()));
  };
  const handleLoginSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    console.log(Object.fromEntries(formData.entries()));
  };
  return (
    <main className="flex min-h-screen items-center justify-center">
      {isRegister ? (
        <form onSubmit={handleRegisterSubmit}>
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
                <input
                  type="password"
                  required
                  placeholder="Password"
                  className="input"
                  name="password"
                />
                <label className="label">Confirm password</label>
                <input
                  type="password"
                  required
                  placeholder="Confirm password"
                  className="input"
                  name="password_confirmation"
                />
              </fieldset>
              <div className="mt-6">
                <button className="btn btn-primary btn-block" type="submit">
                  Register
                </button>
              </div>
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
                <input
                  type="password"
                  required
                  placeholder="Password"
                  className="input"
                  name="password"
                />
              </fieldset>
              <div className="mt-6">
                <button className="btn btn-primary btn-block" type="submit">
                  Login
                </button>
              </div>

              <span className="mt-1">
                <button
                  type="button"
                  className="btn-link btn-neutral hover:cursor-pointer"
                  onClick={() => setIsRegister(true)}
                >
                  Don't have an account? Register here.
                </button>
              </span>
            </div>
          </div>
        </form>
      )}
    </main>
  );
}
