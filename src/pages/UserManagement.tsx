import { useState, useEffect } from "react";
import { Users, Shield, UserX, UserCheck, Trash2, Search, Mail, Calendar } from "lucide-react";
import { collection, query, orderBy, onSnapshot, doc, updateDoc, deleteDoc, Timestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { cn } from "../lib/utils";
import { UserProfile, UserRole } from "../types";

export default function UserManagement() {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const q = query(collection(db, "users"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snap) => {
      setUsers(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserProfile)));
    });
    return () => unsubscribe();
  }, []);

  const updateRole = async (userId: string, role: UserRole) => {
    await updateDoc(doc(db, "users", userId), { role, updatedAt: Timestamp.now() });
  };

  const toggleStatus = async (userId: string, currentStatus: boolean) => {
    await updateDoc(doc(db, "users", userId), { isActive: !currentStatus, updatedAt: Timestamp.now() });
  };

  const deleteUser = async (userId: string) => {
    if (confirm("Are you sure you want to delete this user?")) {
      await deleteDoc(doc(db, "users", userId));
    }
  };

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  const RoleBadge = ({ role }: { role: UserRole }) => {
    const styles: any = {
      ADMIN: "bg-purple-50 text-purple-600 border-purple-100",
      SUPPORT: "bg-blue-50 text-blue-600 border-blue-100",
      CUSTOMER: "bg-gray-50 text-gray-600 border-gray-100",
    };
    return (
      <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border", styles[role])}>
        {role}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h3 className="text-xl font-bold text-[#0F172A]">User Management</h3>
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
          <Input 
            value={search} 
            onChange={(e) => setSearch(e.target.value)} 
            placeholder="Search by name or email..." 
            className="pl-10 rounded-xl"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {filteredUsers.map((user) => (
          <Card key={user.id} className="border-[#E2E8F0] shadow-sm hover:border-blue-200 transition-all">
            <CardContent className="p-6 flex flex-col md:flex-row md:items-center gap-6">
              <div className="flex items-center gap-4 flex-1">
                <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-lg">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-bold text-[#0F172A]">{user.name}</h4>
                    <RoleBadge role={user.role} />
                    {!user.isActive && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border bg-red-50 text-red-600 border-red-100">INACTIVE</span>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-[#64748B]">
                    <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {user.email}</span>
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> 
                      Joined {new Date((user.createdAt as any).seconds * 1000).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center bg-[#F1F5F9] p-1 rounded-lg border border-[#E2E8F0]">
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => updateRole(user.id, "CUSTOMER")}
                    className={cn("text-[10px] font-bold h-7 px-2 rounded-md", user.role === "CUSTOMER" ? "bg-white shadow-sm" : "hover:bg-white/50")}
                  >
                    USER
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => updateRole(user.id, "SUPPORT")}
                    className={cn("text-[10px] font-bold h-7 px-2 rounded-md", user.role === "SUPPORT" ? "bg-white shadow-sm" : "hover:bg-white/50")}
                  >
                    SUPPORT
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => updateRole(user.id, "ADMIN")}
                    className={cn("text-[10px] font-bold h-7 px-2 rounded-md", user.role === "ADMIN" ? "bg-white shadow-sm" : "hover:bg-white/50")}
                  >
                    ADMIN
                  </Button>
                </div>
                <div className="w-px h-8 bg-[#E2E8F0] mx-2 hidden md:block" />
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => toggleStatus(user.id, user.isActive)}
                  className={cn("rounded-lg", user.isActive ? "text-amber-500 hover:bg-amber-50" : "text-emerald-500 hover:bg-emerald-50")}
                  title={user.isActive ? "Deactivate" : "Activate"}
                >
                  {user.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => deleteUser(user.id)}
                  className="text-red-500 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {filteredUsers.length === 0 && (
          <div className="py-20 text-center border-2 border-dashed border-[#E2E8F0] rounded-2xl bg-white shadow-sm">
            <Users className="w-16 h-16 text-[#CBD5E1] mx-auto mb-4" />
            <h3 className="text-lg font-bold text-[#475569]">No users found</h3>
            <p className="text-sm text-[#64748B]">Try adjusting your search criteria.</p>
          </div>
        )}
      </div>
    </div>
  );
}
