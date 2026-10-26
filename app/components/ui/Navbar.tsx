"use client";

import { ImageIcon, Images, LogOut, Menu, Settings } from "lucide-react";
import Link from "next/link";

export default function Navbar() {
  const handleLogout = () => {
    // Add your logout logic here
    console.log("Logout");
  };

  return (
    <div className="navbar bg-base-100/70 backdrop-blur-xl border border-base-300/50 rounded-xl px-4 md:px-8 shadow-lg sticky top-5 z-50 w-[90%] mx-auto">
      {/* LEFT - Navigation menu */}
      <div className="navbar-start">
        <div className="dropdown">
          <button
            type="button"
            tabIndex={0}
            aria-label="Open navigation menu"
            className="btn btn-ghost btn-circle"
          >
            <Menu size={22} />
          </button>

          <ul
            tabIndex={0}
            className="menu menu-md dropdown-content bg-base-100 rounded-box z-50 mt-3 w-52 p-2 shadow-lg border border-base-300"
          >
            <li>
              <Link href="/albums">
                <Images size={18} />
                My Albums
              </Link>
            </li>

            <li>
              <Link href="/photos">
                <ImageIcon size={18} />
                My Photos
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* CENTER - App name */}
      <div className="navbar-center">
        <Link
          href="/albums"
          className="text-xl md:text-2xl font-bold tracking-tight hover:opacity-80 transition-opacity"
        >
          My<span className="text-primary">Gallery</span>
        </Link>
      </div>

      {/* RIGHT - User avatar dropdown */}
      <div className="navbar-end">
        <div className="dropdown dropdown-end">
          <button
            type="button"
            tabIndex={0}
            aria-label="Open user menu"
            className="btn btn-ghost btn-circle avatar"
          >
            <div className="w-10 rounded-full">
              <img
                alt="User avatar"
                src="https://img.daisyui.com/images/profile/demo/yellingcat@192.webp"
              />
            </div>
          </button>

          <ul
            tabIndex={0}
            className="menu menu-md dropdown-content bg-base-100 rounded-box z-50 mt-3 w-52 p-2 shadow-lg border border-base-300"
          >
            <li className="menu-title">
              <span>My Account</span>
            </li>

            <li>
              <Link href="/settings">
                <Settings size={18} />
                Settings
              </Link>
            </li>

            <li>
              <button
                type="button"
                onClick={handleLogout}
                className="text-error"
              >
                <LogOut size={18} />
                Logout
              </button>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
