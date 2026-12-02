import { Link, NavLink } from "react-router-dom";

export default function Navbar() {
  const links = [
    ["Home", "/"],
    ["Communities", "/communities"],
    ["Events", "/events"],
    ["Businesses", "/businesses"],
    ["Opportunities", "/opportunities"],
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#14211a] text-white shadow-md">
      <div className="mx-auto max-w-6xl px-5 py-3 flex flex-wrap gap-4 items-center">
        <Link to="/" className="flex items-center gap-3">
          <span className="bg-[#f2c14e] text-[#14211a] rounded-full w-9 h-9 flex items-center justify-center font-black text-lg">C</span>
          <span className="font-bold text-lg tracking-wide">CommunityLink</span>
        </Link>

        <nav className="ml-auto flex flex-wrap gap-5 text-sm font-medium">
          {links.map(([label, path]) => (
            <NavLink
              key={label}
              to={path}
              className={({ isActive }) => isActive ? "underline decoration-2 underline-offset-4" : "hover:underline"}
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="flex gap-2">
          <Link className="px-3 py-1 border border-white rounded-full" to="/login">Log in</Link>
          <Link className="px-3 py-1 bg-[#f2c14e] text-black rounded-full font-semibold" to="/signup">Join</Link>
        </div>
      </div>
    </header>
  );
}