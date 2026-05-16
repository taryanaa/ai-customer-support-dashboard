import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import DashboardLayout from "./components/DashboardLayout";
import { Login, Register } from "./pages/Auth";
import Overview from "./pages/Overview";
import AIChat from "./pages/AIChat";
import KnowledgeBase from "./pages/KnowledgeBase";
import Tickets from "./pages/Tickets";
import UserManagement from "./pages/UserManagement";

function ProtectedRoute({ children, role }: { children: React.ReactNode, role?: string[] }) {
  const { user, loading, profile } = useAuth();

  if (loading) return <div className="h-screen flex items-center justify-center">Loading session...</div>;
  if (!user) return <Navigate to="/login" />;
  
  if (role && profile && !role.includes(profile.role)) {
    return <Navigate to="/dashboard" />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          <Route path="/" element={<Navigate to="/dashboard" />} />

          {/* Protected Routes with Layout */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <DashboardLayout><Overview /></DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/chat" element={
            <ProtectedRoute>
              <DashboardLayout><AIChat /></DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/dashboard/chat-history" element={
            <ProtectedRoute role={["ADMIN", "SUPPORT"]}>
              <DashboardLayout><AIChat /></DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/dashboard/knowledge-base" element={
            <ProtectedRoute role={["ADMIN"]}>
              <DashboardLayout><KnowledgeBase /></DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/dashboard/tickets" element={
            <ProtectedRoute>
              <DashboardLayout><Tickets /></DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/dashboard/analytics" element={
            <ProtectedRoute role={["ADMIN", "SUPPORT"]}>
              <DashboardLayout><Overview /></DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/dashboard/users" element={
            <ProtectedRoute role={["ADMIN"]}>
              <DashboardLayout><UserManagement /></DashboardLayout>
            </ProtectedRoute>
          } />

          <Route path="/dashboard/settings" element={
            <ProtectedRoute>
              <DashboardLayout>
                <div className="bg-white p-8 rounded-2xl border border-[#E2E8F0] shadow-sm">
                  <h3 className="text-xl font-bold mb-4">Settings</h3>
                  <p className="text-[#64748B]">Profile settings and account preferences will be here.</p>
                </div>
              </DashboardLayout>
            </ProtectedRoute>
          } />

        </Routes>
      </AuthProvider>
    </Router>
  );
}
