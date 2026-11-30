import { Suspense } from "react";
import { NavLink, Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { PageLoading } from "@/components/layout/PageLoading";
import "@/styles/admin-shell.css";

const ownerLinks = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/calendar", label: "Calendar" },
  { to: "/admin/bookings/new", label: "New booking" },
  { to: "/admin/services", label: "Services" },
  { to: "/admin/staff", label: "Staff" },
  { to: "/admin/clients", label: "Clients" },
  { to: "/admin/gallery", label: "Gallery" },
  { to: "/admin/content", label: "Content" },
  { to: "/admin/settings", label: "Settings" },
  { to: "/admin/export", label: "Export" },
  { to: "/admin/activity", label: "Activity" },
];

const staffLinks = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/calendar", label: "Calendar" },
  { to: "/admin/bookings/new", label: "New booking" },
];

export function AdminLayout() {
  const { session, profile, loading, signOut } = useAuth();

  if (loading) return <PageLoading />;
  if (!session) return <Navigate to="/admin/login" replace />;
  if (!profile) {
    return (
      <div className="admin-login-page grid min-h-screen place-items-center px-4 py-10">
        <div className="admin-login-card w-full max-w-lg rounded-3xl p-8">
          <p className="text-xs uppercase tracking-[0.3em] text-gold-deep">Staff portal</p>
          <h1 className="mt-3 font-serif text-3xl">Profile setup needed</h1>
          <p className="mt-3 text-sm text-[#6B3044]">
            This login is not linked to a staff profile yet. Ask the owner to add you.
          </p>
        </div>
      </div>
    );
  }

  const links = profile.role === "owner" ? ownerLinks : staffLinks;

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <NavLink to="/" className="admin-brand-home">Mïelle L’amour</NavLink>
          <p className="admin-role">{profile.role}</p>
        </div>
        <nav className="admin-nav" aria-label="Admin navigation">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              className={({ isActive }) => `admin-nav-link${isActive ? " is-active" : ""}`}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <button type="button" className="admin-logout btn-ghost" onClick={() => signOut()}>
          Log out
        </button>
      </aside>
      <div className="admin-content">
        <Suspense fallback={<PageLoading />}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
}
