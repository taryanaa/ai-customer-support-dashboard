import { useState, useEffect } from "react";
import { FileUp, FileText, Trash2, Search, CheckCircle2, Clock, AlertTriangle } from "lucide-react";
import { collection, query, orderBy, onSnapshot, deleteDoc, doc, Timestamp } from "firebase/firestore";
import { db } from "../lib/firebase";
import { useAuth } from "../hooks/useAuth";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Document } from "../types";

export default function KnowledgeBase() {
  const { user } = useAuth();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const q = query(collection(db, "documents"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (snap) => {
      setDocuments(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Document)));
    });
    return () => unsubscribe();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !title || !user) return;

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("title", title);
    formData.append("uploadedBy", user.uid);

    try {
      const res = await fetch("/api/knowledge/upload", {
        method: "POST",
        body: formData,
      });
      if (res.ok) {
        setTitle("");
        setFile(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this document and all its chunks?")) {
      await deleteDoc(doc(db, "documents", id));
      // In a real app, also delete chunks from documentChunks collection via backend
    }
  };

  const filteredDocs = documents.filter(d => d.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6">
      {/* Upload Section */}
      <Card className="border-slate-200 shadow-sm rounded-xl bg-white overflow-hidden">
        <CardHeader className="px-6 py-4 border-b border-slate-50">
          <CardTitle className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <FileUp className="w-4 h-4 text-blue-600" />
            SYNC KNOWLEDGE SOURCE
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <form onSubmit={handleUpload} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Document Title</label>
              <Input 
                value={title} 
                onChange={(e) => setTitle(e.target.value)} 
                placeholder="e.g., API_Documentation_v1.pdf"
                className="rounded-lg border-slate-200 bg-slate-50/50 text-xs h-9"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">File Selection</label>
              <Input 
                type="file" 
                accept=".pdf" 
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="rounded-lg border-slate-200 bg-slate-50/50 text-[10px] h-9 file:bg-blue-600 file:text-white file:border-none file:px-3 file:h-full file:mr-3 file:text-[10px] file:font-bold file:uppercase file:cursor-pointer"
              />
            </div>
            <Button 
              type="submit" 
              disabled={uploading || !file || !title} 
              className="bg-blue-600 hover:bg-blue-700 h-9 font-bold text-[11px] uppercase tracking-wide shadow-sm"
            >
              {uploading ? "Analyzing..." : "Index Source"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Documents List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-tight">Active Knowledge Units</h3>
          <div className="relative w-72">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <Input 
              value={search} 
              onChange={(e) => setSearch(e.target.value)} 
              placeholder="Filter by title..." 
              className="pl-9 rounded-lg border-slate-200 text-xs h-8 bg-white"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDocs.map((doc) => (
            <Card key={doc.id} className="border-slate-200 hover:border-blue-200 transition-all bg-white shadow-sm rounded-xl overflow-hidden group">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 border border-slate-100 group-hover:bg-blue-50 group-hover:text-blue-500 transition-colors">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-bold text-slate-800 truncate leading-tight">{doc.title}</h4>
                  <p className="text-[10px] text-slate-400 mt-0.5 font-medium truncate uppercase">
                    {doc.fileName} • {new Date(doc.createdAt.seconds * 1000).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {doc.status === "PROCESSED" ? (
                    <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.4)]" title="Processed" />
                  ) : doc.status === "PROCESSING" ? (
                    <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" title="Processing" />
                  ) : (
                    <div className="w-2 h-2 rounded-full bg-red-500" title="Error" />
                  )}
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => handleDelete(doc.id)}
                    className="w-8 h-8 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-md"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
