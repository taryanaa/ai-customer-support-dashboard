export type UserRole = "ADMIN" | "SUPPORT" | "CUSTOMER";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  lastLogin?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Conversation {
  id: string;
  userId: string;
  title: string;
  createdAt: any;
  updatedAt: any;
}

export interface Message {
  id: string;
  conversationId: string;
  senderType: "USER" | "AI";
  content: string;
  createdAt: any;
}

export interface Document {
  id: string;
  title: string;
  fileName: string;
  fileUrl?: string;
  uploadedBy: string;
  status: "PENDING" | "PROCESSING" | "PROCESSED" | "FAILED";
  createdAt: any;
  updatedAt: any;
}

export interface Ticket {
  id: string;
  userId: string;
  subject: string;
  message: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  priority: "LOW" | "MEDIUM" | "HIGH";
  createdAt: any;
  updatedAt: any;
}

export interface TicketReply {
  id: string;
  ticketId: string;
  senderId: string;
  message: string;
  createdAt: any;
}
