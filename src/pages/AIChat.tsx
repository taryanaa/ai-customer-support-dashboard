import { useState, useEffect, useRef } from "react";
import { Send, Plus, MessageCircle, User, Bot, AlertCircle } from "lucide-react";
import { collection, query, where, orderBy, onSnapshot, addDoc, Timestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../hooks/useAuth";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { cn } from "../lib/utils";
import { Conversation, Message } from "../types";

export default function AIChat() {
  const { user, profile } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, "conversations"), where("userId", "==", user.uid), orderBy("updatedAt", "desc"));
    const unsubscribe = onSnapshot(q, (snap) => {
      setConversations(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Conversation)));
    });
    return () => unsubscribe();
  }, [user]);

  useEffect(() => {
    if (!activeConvId) {
      setMessages([]);
      return;
    }
    const q = query(collection(db, `conversations/${activeConvId}/messages`), orderBy("createdAt", "asc"));
    const unsubscribe = onSnapshot(q, (snap) => {
      setMessages(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Message)));
    });
    return () => unsubscribe();
  }, [activeConvId]);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !user) return;

    const currentInput = input;
    setInput("");
    setIsTyping(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: currentInput,
          conversationId: activeConvId,
          userId: user.uid,
        }),
      });
      const data = await res.json();
      if (!activeConvId) {
        setActiveConvId(data.conversationId);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsTyping(false);
    }
  };

  const startNewChat = () => {
    setActiveConvId(null);
    setMessages([]);
  };

  return (
    <div className="flex h-[calc(100vh-12rem)] gap-6">
      {/* Sidebar List */}
      <div className="w-80 flex flex-col gap-4">
        <Button onClick={startNewChat} className="w-full gap-2 bg-blue-600 hover:bg-blue-700 h-10 font-bold uppercase text-[11px] tracking-wide shadow-sm">
          <Plus className="w-4 h-4" /> New Inquiry
        </Button>
        <div className="flex-1 overflow-y-auto space-y-1">
          <div className="px-3 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Recent Activity</div>
          {conversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => setActiveConvId(conv.id)}
              className={cn(
                "w-full text-left p-3 rounded-lg border transition-all group",
                activeConvId === conv.id 
                  ? "border-blue-200 bg-white shadow-sm text-blue-700" 
                  : "border-transparent text-slate-600 hover:bg-slate-100"
              )}
            >
              <div className="flex items-center gap-3">
                <MessageCircle className={cn("w-4 h-4 flex-shrink-0", activeConvId === conv.id ? "text-blue-500" : "text-slate-400 group-hover:text-slate-500")} />
                <span className="truncate text-xs font-bold">{conv.title}</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <Card className="flex-1 flex flex-col border-slate-200 shadow-sm bg-white rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800">Knowledge Assistant</h4>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Live Support Active</span>
              </div>
            </div>
          </div>
        </div>

        <CardContent className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 && !isTyping && (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                <MessageSquare className="w-8 h-8 opacity-50" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800">How can I assist you today?</h3>
                <p className="text-xs text-slate-500 max-w-sm mt-1">Select a past conversation or start a new inquiry using the knowledge base.</p>
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={cn(
                "flex gap-4 max-w-[85%]",
                msg.senderType === "USER" ? "ml-auto flex-row-reverse" : ""
              )}
            >
              <div className={cn(
                "w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 mt-1",
                msg.senderType === "USER" ? "bg-slate-900 text-white" : "bg-blue-100 text-blue-600"
              )}>
                {msg.senderType === "USER" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className="space-y-1">
                <div className={cn(
                  "p-3.5 rounded-xl text-xs leading-relaxed font-medium shadow-sm",
                  msg.senderType === "USER" 
                    ? "bg-blue-600 text-white rounded-tr-none" 
                    : "bg-slate-50 text-slate-800 rounded-tl-none border border-slate-200"
                )}>
                  {msg.content}
                </div>
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex gap-4">
              <div className="w-7 h-7 rounded-md bg-blue-100 flex items-center justify-center mt-1">
                <Bot className="w-4 h-4 text-blue-600" />
              </div>
              <div className="p-3.5 bg-slate-50 rounded-xl rounded-tl-none border border-slate-200">
                <div className="flex gap-1">
                  <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" />
                  <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:0.2s]" />
                  <div className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce [animation-delay:0.4s]" />
                </div>
              </div>
            </div>
          )}
          <div ref={scrollRef} />
        </CardContent>

        <form onSubmit={handleSend} className="p-5 border-t border-slate-100 flex gap-3 bg-slate-50/30">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your inquiry..."
            className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 text-sm bg-white focus:ring-1 focus:ring-blue-500 focus:outline-none placeholder:text-slate-400"
          />
          <Button type="submit" disabled={!input.trim() || isTyping} className="bg-blue-600 hover:bg-blue-700 h-10 px-6 font-bold shadow-sm">
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </Card>
    </div>
  );
}
