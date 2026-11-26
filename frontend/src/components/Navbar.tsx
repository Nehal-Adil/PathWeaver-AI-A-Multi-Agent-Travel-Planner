import { UserMenu } from "./UserMenu";
import { Link } from "react-router-dom";

function Navbar() {
  return (
    <header className="sticky top-0 z-50 bg-background/70 backdrop-blur-xl border-b border-border">
      <div className="px-5 md:px-20 py-5 md:py-6 flex items-center justify-between gap-6">
        <Link to="/" className="text-2xl md:text-3xl font-bold tracking-tight">
          Path<span className="text-sunset">Weaver</span>
        </Link>
        <nav className="hidden md:flex items-center gap-8">
          <a
            href="#features"
            className="nav-text hover:opacity-70 transition-opacity"
          >
            FEATURES
          </a>
          <a
            href="#pricing"
            className="nav-text hover:opacity-70 transition-opacity"
          >
            PRICING
          </a>
          <a
            href="#faq"
            className="nav-text hover:opacity-70 transition-opacity"
          >
            FAQ
          </a>
        </nav>
        <UserMenu />
      </div>
    </header>
  );
}

export default Navbar;
