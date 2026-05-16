import { useState, useEffect } from "react";
import { 
  Ticket, 
  Plus, 
  MessageSquare, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  Filter,
  Send,
  MoreVertical
} from "lucide-react";
import { collection, query, where, orderBy, onSnapshot, addDoc, doc, updateDoc, Timestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../hooks/useAuth";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Textarea } from "../components/ui/textarea";
import { cn } from "../lib/utils";
import { Ticket as TicketType, TicketReply } from "../types";

export default function Tickets() {
  const { user, isSupport, profile } = useAuth();
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [activeTicket, setActiveTicket] = useState<TicketType | null>(null);
  const [replies, setReplies] = useState<TicketReply[]>([]);
  const [newReply, setNewReply] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [newTicket, setNewTicket] = useState({ subject: "", message: "", priority: "MEDIUM" });

  useEffect(() => {
    if (!user) return;
    let q;
    if (isSupport) {
      q = query(collection(db, "tickets"), orderBy("createdAt", "desc"));
    } else {
      q = query(collection(db, "tickets"), where("userId", "==", user.uid), orderBy("createdAt", "desc"));
    }
    const unsubscribe = onSnapshot(q, (snap) => {
      setTickets(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as TicketType)));
    });
    return () => unsubscribe();
  }, [user, isSupport]);

  useEffect(() => {
    if (!activeTicket) return;
    const q = query(collection(db, `tickets/${activeTicket.id}/replies`), orderBy("createdAt", "asc"));
    const unsubscribe = onSnapshot(q, (snap) => {
      setReplies(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as TicketReply)));
    });
    return () => unsubscribe();
  }, [activeTicket]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await addDoc(collection(db, "tickets"), {
        userId: user.uid,
        userName: profile?.name,
        subject: newTicket.subject,
        message: newTicket.message,
        status: "OPEN",
        priority: newTicket.priority,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });
      setIsCreating(false);
      setNewTicket({ subject: "", message: "", priority: "MEDIUM" });
    } catch (err) {
      console.error(err);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !user || !newReply.trim()) return;
    try {
      await addDoc(collection(db, `tickets/${activeTicket.id}/replies`), {
        ticketId: activeTicket.id,
        senderId: user.uid,
        senderName: profile?.name,
        message: newReply,
        createdAt: Timestamp.now(),
      });
      await updateDoc(doc(db, "tickets", activeTicket.id), {
        updatedAt: Timestamp.now(),
      });
      setNewReply("");
    } catch (err) {
      console.error(err);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    await updateDoc(doc(db, "tickets", id), {
      status,
      updatedAt: Timestamp.now(),
    });
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const styles: any = {
      OPEN: "bg-blue-50 text-blue-600 border-blue-100",
      IN_PROGRESS: "bg-amber-50 text-amber-600 border-amber-100",
      RESOLVED: "bg-emerald-50 text-emerald-600 border-emerald-100",
      CLOSED: "bg-gray-50 text-gray-600 border-gray-100",
    };
    return (
      <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border", styles[status])}>
        {status.replace("_", " ")}
      </span>
    );
  };

  return (
    <div className="flex h-[calc(100vh-12rem)] gap-8">
      {/* Ticket List */}
      <div className="w-96 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">Active Tickets</h3>
          {!isSupport && (
            <Button size="sm" onClick={() => setIsCreating(true)} className="bg-blue-600 hover:bg-blue-700 h-8 font-bold text-[10px] uppercase tracking-wide px-3 shadow-sm">
              <Plus className="w-3.5 h-3.5 mr-1" /> New Request
            </Button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto space-y-2">
          {tickets.map((ticket) => (
            <button
              key={ticket.id}
              onClick={() => setActiveTicket(ticket)}
              className={cn(
                "w-full text-left p-3.5 rounded-xl border transition-all hover:bg-white hover:shadow-sm",
                activeTicket?.id === ticket.id ? "bg-white shadow-sm border-blue-200" : "bg-transparent border-slate-200"
              )}
            >
              <div className="flex items-center justify-between mb-1.5">
                <StatusBadge status={ticket.status} />
                <span className={cn(
                  "text-[9px] font-bold uppercase tracking-wider",
                  ticket.priority === "HIGH" ? "text-red-500" :
                  ticket.priority === "MEDIUM" ? "text-amber-500" :
                  "text-slate-400"
                )}>
                  {ticket.priority}
                </span>
              </div>
              <h4 className="text-xs font-bold text-slate-800 truncate mb-1">{ticket.subject}</h4>
              <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed font-medium">{ticket.message}</p>
              <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[9px] text-slate-400 font-bold uppercase tracking-wide">
                <span>{new Date(ticket.createdAt.seconds * 1000).toLocaleDateString()}</span>
                {isSupport && <span className="text-blue-600">ID: {ticket.id.substring(0, 8)}</span>}
              </div>
            </button>
          ))}
          {tickets.length === 0 && (
            <div className="text-center py-12 border border-dashed border-slate-200 rounded-2xl bg-white/50">
              <Ticket className="w-8 h-8 text-slate-300 mx-auto mb-2 opacity-50" />
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">No records found</p>
            </div>
          )}
        </div>
      </div>

      {/* Ticket Detail & Chat */}
      <div className="flex-1">
        {isCreating ? (
          <Card className="border-slate-200 shadow-sm rounded-xl overflow-hidden bg-white">
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-100 px-6 py-4">
              <CardTitle className="text-xs font-bold text-slate-800 uppercase tracking-widest">New Support Request</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setIsCreating(false)} className="h-7 text-[10px] font-bold uppercase text-slate-400 hover:text-slate-600">Cancel</Button>
            </CardHeader>
            <CardContent className="p-6">
              <form onSubmit={handleCreateTicket} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Subject</label>
                  <Input 
                    value={newTicket.subject}
                    onChange={e => setNewTicket({...newTicket, subject: e.target.value})}
                    placeholder="Issue summary"
                    className="h-9 rounded-lg border-slate-200 bg-slate-50/50 text-xs"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Priority Level</label>
                  <select 
                    value={newTicket.priority} 
                    onChange={e => setNewTicket({...newTicket, priority: e.target.value})}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/50 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 h-9 font-medium"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Description</label>
                  <Textarea 
                    value={newTicket.message}
                    onChange={e => setNewTicket({...newTicket, message: e.target.value})}
                    placeholder="Provide full details..."
                    className="min-h-[120px] rounded-lg border-slate-200 bg-slate-50/50 text-xs leading-relaxed"
                    required
                  />
                </div>
                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 h-10 font-bold uppercase text-[11px] tracking-wide shadow-sm">Submit Request</Button>
              </form>
            </CardContent>
          </Card>
        ) : activeTicket ? (
          <Card className="h-full flex flex-col border-slate-200 shadow-sm rounded-xl overflow-hidden bg-white">
            <CardHeader className="border-b border-slate-100 px-6 py-4 flex flex-row items-center justify-between bg-slate-50/30">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="text-sm font-bold text-slate-800">{activeTicket.subject}</h3>
                  <StatusBadge status={activeTicket.status} />
                </div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider italic">Ref ID: {activeTicket.id}</p>
              </div>
              {isSupport && (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => updateStatus(activeTicket.id, "IN_PROGRESS")} className="h-7 text-[9px] font-bold uppercase border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-blue-600">Mark In Progress</Button>
                  <Button variant="outline" size="sm" className="h-7 text-[9px] font-bold uppercase text-emerald-600 border-emerald-200 hover:bg-emerald-50" onClick={() => updateStatus(activeTicket.id, "RESOLVED")}>Resolve Ticket</Button>
                </div>
              )}
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Original Message */}
              <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-100 shadow-sm">
                <p className="text-xs text-slate-700 leading-relaxed font-medium">{activeTicket.message}</p>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                   <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded bg-slate-800 text-white flex items-center justify-center text-[8px] font-bold">
                        {activeTicket.userName.charAt(0)}
                      </div>
                      <span className="text-[9px] font-bold text-slate-600 uppercase">{activeTicket.userName}</span>
                   </div>
                   <span className="text-[9px] text-slate-400 font-bold uppercase">{new Date(activeTicket.createdAt.seconds * 1000).toLocaleString()}</span>
                </div>
              </div>

              {/* Replies */}
              {replies.map((reply) => (
                <div 
                  key={reply.id} 
                  className={cn(
                    "flex flex-col gap-1 max-w-[85%]",
                    reply.senderId === user?.uid ? "ml-auto items-end" : "items-start"
                  )}
                >
                  <div className={cn(
                    "p-3.5 rounded-xl text-xs shadow-sm font-medium leading-relaxed",
                    reply.senderId === user?.uid 
                      ? "bg-blue-600 text-white rounded-tr-none" 
                      : "bg-white text-slate-800 rounded-tl-none border border-slate-200"
                  )}>
                    {reply.message}
                  </div>
                  <span className="text-[9px] font-bold text-slate-400 px-1 uppercase tracking-tighter">
                    {reply.senderId === user?.uid ? "YOU" : reply.senderName} • {new Date(reply.createdAt.seconds * 1000).toLocaleString()}
                  </span>
                </div>
              ))}
            </CardContent>
            <form onSubmit={handleReply} className="p-4 border-t border-slate-100 flex gap-3 bg-slate-50/30">
              <input
                type="text"
                value={newReply}
                onChange={e => setNewReply(e.target.value)}
                disabled={activeTicket.status === "CLOSED" || activeTicket.status === "RESOLVED"}
                placeholder={activeTicket.status === "CLOSED" || activeTicket.status === "RESOLVED" ? "Ticket is now resolved." : "Type your response..."}
                className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-sm focus:ring-1 focus:ring-blue-500 focus:outline-none disabled:bg-slate-100 disabled:text-slate-400 shadow-sm"
              />
              <Button 
                type="submit" 
                disabled={!newReply.trim() || activeTicket.status === "CLOSED" || activeTicket.status === "RESOLVED"}
                className="bg-blue-600 hover:bg-blue-700 h-10 px-6 font-bold shadow-sm"
              >
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </Card>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center border border-dashed border-slate-200 rounded-2xl bg-slate-50 group">
            <Ticket className="w-12 h-12 text-slate-200 mb-4 transition-transform group-hover:scale-110 duration-500" />
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Select an active request</h3>
            <p className="text-[10px] text-slate-400 max-w-xs mt-1 uppercase font-medium">Monitoring sync status and conversation logs</p>
          </div>
        )}
      </div>
    </div>
  );
}
