import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import multer from "multer";
import pdf from "pdf-parse";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, getDocs, query, where, Timestamp, getDoc, doc, updateDoc, deleteDoc, orderBy, limit } from "firebase/firestore";
import * as dotenv from "dotenv";
import fs from "fs";

dotenv.config();

const firebaseConfig = JSON.parse(fs.readFileSync("./firebase-applet-config.json", "utf-8"));
const appFirebase = initializeApp(firebaseConfig);
const db = getFirestore(appFirebase);

const genAI = new GoogleGenAI(process.env.GEMINI_API_KEY!);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
const embeddingModel = genAI.getGenerativeModel({ model: "text-embedding-004" });

const upload = multer({ storage: multer.memoryStorage() });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  
  // Knowledge Base Upload
  app.post("/api/knowledge/upload", upload.single("file"), async (req, res) => {
    try {
      const { title, uploadedBy } = req.body;
      const file = req.file;

      if (!file) return res.status(400).json({ error: "No file uploaded" });

      // 1. Extract text
      const data = await pdf(file.buffer);
      const text = data.text;

      // 2. Save Document metadata
      const docRef = await addDoc(collection(db, "documents"), {
        title,
        fileName: file.originalname,
        uploadedBy,
        status: "PROCESSING",
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      });

      // 3. Chunk text (simple approach: every 1000 characters)
      const chunks = [];
      const chunkSize = 1000;
      for (let i = 0; i < text.length; i += chunkSize) {
        chunks.push(text.substring(i, i + chunkSize));
      }

      // 4. Generate embeddings and save chunks
      for (let i = 0; i < chunks.length; i++) {
        const chunkText = chunks[i];
        const result = await embeddingModel.embedContent(chunkText);
        const embedding = result.embedding.values;

        await addDoc(collection(db, "documentChunks"), {
          documentId: docRef.id,
          content: chunkText,
          embedding: embedding,
          pageNumber: Math.floor(i / 5) + 1, // Dummy page calculation
          createdAt: Timestamp.now(),
        });
      }

      await updateDoc(doc(db, "documents", docRef.id), {
        status: "PROCESSED",
        updatedAt: Timestamp.now(),
      });

      res.json({ id: docRef.id, message: "Document processed successfully" });
    } catch (error: any) {
      console.error("Upload error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // AI Chat
  app.post("/api/chat", async (req, res) => {
    try {
      const { message, conversationId, userId } = req.body;

      // 1. Generate embedding for query
      const queryEmbeddingResult = await embeddingModel.embedContent(message);
      const queryEmbedding = queryEmbeddingResult.embedding.values;

      // 2. Search relevant chunks
      // In a real app, use pgvector or dedicated vector search.
      // Here we fetch all chunks and compute similarity (MVP approach).
      const chunksSnap = await getDocs(collection(db, "documentChunks"));
      const chunks = chunksSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));

      const scoredChunks = chunks.map(chunk => {
        const similarity = cosineSimilarity(queryEmbedding, chunk.embedding);
        return { ...chunk, similarity };
      });

      const topChunks = scoredChunks
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 3)
        .filter(c => c.similarity > 0.5); // Threshold

      const context = topChunks.map(c => c.content).join("\n\n");

      // 3. Generate response with Gemini
      const prompt = `
        Kamu adalah AI Customer Support Assistant profesional untuk sebuah perusahaan SaaS. 
        Jawab pertanyaan user hanya berdasarkan context knowledge base yang tersedia di bawah ini. 
        Jika context tidak cukup atau informasi tidak ditemukan, katakan dengan sopan bahwa informasi belum tersedia dan sarankan membuat support ticket.
        Gunakan gaya bahasa yang profesional, ramah, singkat, dan solutif.
        Bahasa: Indonesia.

        Context:
        ${context || "Tidak ada informasi relevan di knowledge base."}

        User Question:
        ${message}

        Answer:
      `;

      const result = await model.generateContent(prompt);
      const aiResponse = result.response.text();

      // 4. Save messages to history
      let actualConvId = conversationId;
      if (!actualConvId) {
        const convRef = await addDoc(collection(db, "conversations"), {
          userId,
          title: message.substring(0, 50),
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
        });
        actualConvId = convRef.id;
      }

      await addDoc(collection(db, `conversations/${actualConvId}/messages`), {
        conversationId: actualConvId,
        senderType: "USER",
        content: message,
        createdAt: Timestamp.now(),
      });

      await addDoc(collection(db, `conversations/${actualConvId}/messages`), {
        conversationId: actualConvId,
        senderType: "AI",
        content: aiResponse,
        createdAt: Timestamp.now(),
      });

      res.json({ response: aiResponse, conversationId: actualConvId });
    } catch (error: any) {
      console.error("Chat error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Analytics Endpoints (Simple aggregation)
  app.get("/api/analytics/overview", async (req, res) => {
    try {
      const usersSnap = await getDocs(collection(db, "users"));
      const ticketsSnap = await getDocs(collection(db, "tickets"));
      const docsSnap = await getDocs(collection(db, "documents"));
      
      const tickets = ticketsSnap.docs.map(d => d.data());
      
      res.json({
        totalUsers: usersSnap.size,
        totalTickets: ticketsSnap.size,
        openTickets: tickets.filter(t => t.status === "OPEN").length,
        resolvedTickets: tickets.filter(t => t.status === "RESOLVED").length,
        totalKnowledgeBase: docsSnap.size,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Helper function for cosine similarity
  function cosineSimilarity(vecA: number[], vecB: number[]) {
    const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
    const magA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
    const magB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
    return dotProduct / (magA * magB);
  }

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
