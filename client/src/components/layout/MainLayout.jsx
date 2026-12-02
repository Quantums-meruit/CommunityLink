import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import PageMetadata from "../common/PageMetadata";

const THEME_STORAGE_KEY = "communitylink-theme";

export default function MainLayout() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [signOutError, setSignOutError] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [isMobile, setIsMobile] = useState(
    () => window.matchMedia("(max-width: 650px)").matches,
  );
  const [sidebarOpen, setSidebarOpen] = useState(
    () => !window.matchMedia("(max-width: 650px)").matches,
  );
  const [theme, setTheme] = useState(() => {
    const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === "light" || savedTheme === "dark") {
      return savedTheme;
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });
  const sidebarRef = useRef(null);
  const menuToggleRef = useRef(null);
  const wasSidebarOpen = useRef(sidebarOpen);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    const mobileQuery = window.matchMedia("(max-width: 650px)");
    const syncSidebar = () => {
      setIsMobile(mobileQuery.matches);
      setSidebarOpen(!mobileQuery.matches);
    };

    mobileQuery.addEventListener("change", syncSidebar);
    return () => mobileQuery.removeEventListener("change", syncSidebar);
  }, []);

  useEffect(() => {
    if (isMobile && sidebarOpen) {
      sidebarRef.current
        ?.querySelector(
          'a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])',
        )
        ?.focus();
    } else if (isMobile && wasSidebarOpen.current && !sidebarOpen) {
      menuToggleRef.current?.focus();
    }

    wasSidebarOpen.current = sidebarOpen;
  }, [isMobile, sidebarOpen]);

  useEffect(() => {
    if (window.matchMedia("(max-width: 650px)").matches) {
      setSidebarOpen(false);
    }
  }, [location.pathname]);

  useEffect(() => {
    function closeSidebarOnEscape(event) {
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
    }

    window.addEventListener("keydown", closeSidebarOnEscape);
    return () => window.removeEventListener("keydown", closeSidebarOnEscape);
  }, []);

  async function signOut() {
    setSigningOut(true);
    setSignOutError("");

    try {
      await logout();
      navigate("/");
    } catch (error) {
      setSignOutError(error.message);
    } finally {
      setSigningOut(false);
    }
  }

  const exploreLinks = [
    [user ? "Home feed" : "Home", user ? "/dashboard" : "/"],
    ["Discover communities", "/communities"],
    ["Events", "/events"],
    ["Businesses", "/businesses"],
    ["Opportunities", "/opportunities"],
  ];

  function containSidebarFocus(event) {
    if (!isMobile || !sidebarOpen || event.key !== "Tab") {
      return;
    }

    const focusableItems = sidebarRef.current?.querySelectorAll(
      'a[href], button:not(:disabled), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusableItems?.length) {
      event.preventDefault();
      sidebarRef.current?.focus();
      return;
    }

    const firstItem = focusableItems[0];
    const lastItem = focusableItems[focusableItems.length - 1];

    if (event.shiftKey && document.activeElement === firstItem) {
      event.preventDefault();
      lastItem.focus();
    } else if (!event.shiftKey && document.activeElement === lastItem) {
      event.preventDefault();
      firstItem.focus();
    }
  }

  return (
    <div
      className={`app-shell${sidebarOpen ? " sidebar-open" : " sidebar-collapsed"}`}
    >
      <PageMetadata />
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      {sidebarOpen && (
        <button
          className="app-sidebar-backdrop"
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        ref={sidebarRef}
        className="app-sidebar"
        id="app-sidebar"
        role={isMobile ? "dialog" : undefined}
        aria-label={isMobile ? "Site navigation" : undefined}
        aria-modal={isMobile && sidebarOpen ? true : undefined}
        tabIndex={isMobile && sidebarOpen ? -1 : undefined}
        onKeyDown={containSidebarFocus}
      >
        <Link className="app-sidebar-brand" to="/">
          <span className="app-sidebar-brand-mark" aria-hidden="true">
            C
          </span>
          <span>
            Community<strong>Link</strong>
          </span>
        </Link>

        <div className="app-sidebar-group">
          <p className="app-sidebar-label">Explore</p>
          <nav className="app-sidebar-nav" aria-label="Explore">
            {exploreLinks.map(([label, path], index) => (
              <NavLink
                key={path}
                to={path}
                end={path === "/" || path === "/dashboard"}
                className={({ isActive }) =>
                  isActive ? "app-sidebar-link active" : "app-sidebar-link"
                }
              >
                <span className="app-sidebar-icon" aria-hidden="true">
                  {index === 0 ? "#" : "+"}
                </span>
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="app-sidebar-group app-sidebar-communities">
          <p className="app-sidebar-label">Your communities</p>
          <p className="app-sidebar-note">
            Your joined communities will appear here.
          </p>
          <Link className="app-sidebar-text-link" to="/communities">
            Discover communities
          </Link>
        </div>

        {loading ? (
          <div className="app-sidebar-auth app-sidebar-auth-loading" aria-live="polite">
            Checking your account…
          </div>
        ) : user ? (
          <>
            <nav className="app-sidebar-account" aria-label="Your account">
              <NavLink to="/profile" className="app-sidebar-account-link">
                Profile
              </NavLink>
              <NavLink to="/applications" className="app-sidebar-account-link">
                Applications
              </NavLink>
              <NavLink to="/notifications" className="app-sidebar-account-link">
                Notifications
              </NavLink>
              {user.globalRole === "admin" && (
                <NavLink to="/admin" className="app-sidebar-account-link">
                  Admin
                </NavLink>
              )}
            </nav>
            <div className="app-sidebar-user">
              <Link className="app-sidebar-profile" to="/profile">
                <span className="app-sidebar-avatar" aria-hidden="true">
                  {user.avatar ? (
                    <img src={user.avatar} alt="" />
                  ) : (
                    user.name
                      ?.trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")
                      .toUpperCase()
                  )}
                </span>
                <span className="app-sidebar-profile-copy">
                  <strong>{user.name}</strong>
                  <span>{user.bio || "Your member profile"}</span>
                </span>
              </Link>
              <button
                className="app-sidebar-signout"
                type="button"
                onClick={signOut}
                disabled={signingOut}
              >
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
              {signOutError && (
                <p className="app-sidebar-auth-error" role="alert">
                  {signOutError}
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="app-sidebar-auth">
            <Link className="app-sidebar-signin" to="/login">
              Sign in
            </Link>
            <Link className="button button-primary app-sidebar-register" to="/register">
              Create account
            </Link>
          </div>
        )}

        {!user && !loading && (
          <p className="app-sidebar-tagline">
            Find your people. Share what matters.
          </p>
        )}
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <button
            ref={menuToggleRef}
            className="app-menu-toggle"
            type="button"
            aria-label={sidebarOpen ? "Close navigation" : "Open navigation"}
            aria-controls="app-sidebar"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((open) => !open)}
          >
            <span className="app-menu-toggle-icon" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </button>
          <Link className="app-topbar-brand" to="/">
            Community<strong>Link</strong>
          </Link>
          <button
            className="theme-toggle"
            type="button"
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            aria-pressed={theme === "dark"}
            title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            onClick={() =>
              setTheme((currentTheme) =>
                currentTheme === "dark" ? "light" : "dark",
              )
            }
          >
            <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
            <span>{theme === "dark" ? "Light theme" : "Dark theme"}</span>
          </button>
        </header>
        <main
          className="main-content"
          id="main-content"
          inert={isMobile && sidebarOpen}
          aria-hidden={isMobile && sidebarOpen ? true : undefined}
        >
          <Outlet />
        </main>
        <footer
          className="footer"
          inert={isMobile && sidebarOpen}
          aria-hidden={isMobile && sidebarOpen ? true : undefined}
        >
          <span>CommunityLink</span>
          <Link to="/community-guidelines">Community guidelines</Link>
          <span>Made for communities, by communities.</span>
        </footer>
      </div>
    </div>
  );
}
