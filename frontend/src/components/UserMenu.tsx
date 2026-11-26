import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, LogOut, MessageCircle, Map } from "lucide-react";
import AiButton from "@/components/design-system/ai-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { useAuth } from "@/context/AuthContext";
import { resolveInitials } from "./design-system/display-name";

export function UserMenu() {
  const { user, isLoading, logout } = useAuth();
  const navigate = useNavigate();

  if (isLoading)
    return <div className="h-9 w-9 rounded-full bg-muted animate-pulse" />;

  if (!user) {
    return (
      <Link to="/auth">
        <AiButton size="sm" className="bg-sunset hover:opacity-90">
          Sign In
          <ArrowRight />
        </AiButton>
      </Link>
    );
  }

  const name = user?.full_name || user.email?.split("@")[0] || "Traveler";
  const avatar = user?.avatar_url || (user?.avatar_url as string | undefined);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className="rounded-full p-0.5 bg-sunset shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Avatar className="h-9 w-9 border-2 border-background">
          {avatar && <AvatarImage src={avatar} alt={name} />}
          <AvatarFallback className="bg-card text-foreground text-xs font-bold">
            {resolveInitials(name)}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-56 rounded-2xl bg-popover border border-border"
      >
        <DropdownMenuLabel className="font-normal">
          <div className="text-sm font-bold truncate">{name}</div>
          <div className="text-xs text-muted-foreground truncate">
            {user.email}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate("/chat")}>
          <MessageCircle className="h-4 w-4" /> Start planning
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate("/chat")}>
          <Map className="h-4 w-4" /> My trips
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={async () => {
            await logout();
            navigate("/");
          }}
        >
          <LogOut className="h-4 w-4" /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
