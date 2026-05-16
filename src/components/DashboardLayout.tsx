import { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { 
  BarChart3, 
  MessageSquare, 
  BookOpen, 
  Ticket, 
  Users, 
  Settings, 
  LayoutDashboard, 
  LogOut,
  ChevronRight,
  Headphones
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import { auth } from "../lib/firebase";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";

interface LayoutProps {
  children: ReactNode;
}

export default function DashboardLayout({ children }: LayoutProps) {
  const { profile, isAdmin, isSupport } = useAuth();
  const location = useLocation();

  const handleLogout = () => auth.signOut();

  const navigation = [
    { name: "Overview", href: "/dashboard", icon: LayoutDashboard, show: isSupport },
    { name: "AI Chat", href: "/chat", icon: MessageSquare, show: true },
    { name: "Chat History", href: "/dashboard/chat-history", icon: MessageSquare, show: isSupport },
    { name: "Knowledge Base", href: "/dashboard/knowledge-base", icon: BookOpen, show: isAdmin },
    { name: "Tickets", href: "/dashboard/tickets", icon: Ticket, show: true },
    { name: "Analytics", href: "/dashboard/analytics", icon: BarChart3, show: isSupport },
    { name: "Users", href: "/dashboard/users", icon: Users, show: isAdmin },
    { name: "Settings", href: "/dashboard/settings", icon: Settings, show: true },
  ];

  return (
    <div className="flex h-screen bg-[#F8FAFC]">
      {/* Sidebar */}
      <aside className="w-60 flex-shrink-0 bg-[#0F172A] text-slate-300 flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <Headphones className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-white text-lg tracking-tight">SupportAI</span>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {navigation.filter(item => item.show).map((item) => (
            <Link
              key={item.name}
              to={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all group",
                location.pathname === item.href
                  ? "bg-blue-600/10 text-blue-400"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              )}
            >
              <item.icon className={cn(
                "w-4 h-4 transition-colors",
                location.pathname === item.href ? "text-blue-400" : "text-slate-500 group-hover:text-slate-300"
              )} />
              {item.name}
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-4">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-white font-bold text-xs">
              {profile?.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{profile?.name}</p>
              <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">{profile?.role}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start gap-3 text-slate-400 hover:text-red-400 hover:bg-red-950/20"
          >
            <LogOut className="w-4 h-4" />
            <span className="text-sm">Sign Out</span>
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 h-full overflow-y-auto flex flex-col">
        <header className="h-16 border-b border-slate-200 bg-white flex items-center justify-between px-8 sticky top-0 z-10">
          <h1 className="text-lg font-bold text-slate-800 uppercase tracking-tight">
            {navigation.find((item) => item.href === location.pathname)?.name || "Dashboard"}
          </h1>
          
          <div className="flex items-center gap-4">
            <div className="relative hidden md:block">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center">
                <svg className="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
              </span>
              <input 
                type="text" 
                className="block w-64 pl-10 pr-3 py-1.5 border border-slate-200 rounded-md bg-slate-50 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500" 
                placeholder="Search..." 
              />
            </div>
          </div>
        </header>

        <div className="p-8 max-w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
