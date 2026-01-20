// User related types
export interface User {
  id: string;
  phone: string;
  nickname: string;
  age?: number;
  learningGoal?: string;
  joinTime: string;
  points: number;
  vipLevel: number;
  isActive: boolean;
  lastLogin?: string;
}

// VIP related types
export interface VipUnlock {
  id: string;
  userId: string;
  gradeId: string;
  courseType: 'sync' | 'self';
  unlockedAt: string;
}

export interface ActivationCode {
  id: string;
  code: string;
  gradeIds: string[];
  courseType: string;
  isUsed: boolean;
  usedBy?: string;
  usedAt?: string;
  createdAt: string;
  expiresAt: string;
}

// File upload types
export interface FileUpload {
  id: string;
  title: string;
  originalName: string;
  fileName: string;
  category: string;
  grade: string;
  size: number;
  mimeType: string;
  downloadCount: number;
  uploadedAt: string;
  uploadedBy?: string;
}

// Payment types
export interface PaymentRecord {
  id: string;
  userId: string;
  orderId: string;
  amount: number;
  description: string;
  paymentMethod: 'wechat' | 'alipay';
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  createdAt: string;
  paidAt?: string;
}

// Content management types
export interface Faq {
  id: string;
  question: string;
  answer: string;
  category: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceInfo {
  id: string;
  type: 'customer_service' | 'business_cooperation' | 'technical_support';
  title: string;
  contact: string;
  qrCode?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Learning record types
export interface WorkRecord {
  id: string;
  userId: string;
  title: string;
  content: string;
  fileUrls: string[];
  grade: string;
  subject: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudyRecord {
  id: string;
  userId: string;
  studyTime: number; // in minutes
  completedLessons: string[];
  progress: number; // percentage
  studyDate: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  action: string;
  details: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

// API response types
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: any[];
}

export interface PaginationData {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface PaginatedResponse<T> extends ApiResponse<T> {
  data: {
    items: T[];
    pagination: PaginationData;
  };
}

// Form types
export interface LoginForm {
  phone: string;
  code: string;
}

export interface RegisterForm {
  phone: string;
  code: string;
  nickname: string;
  age?: number;
  learningGoal?: string;
}

export interface UserProfileUpdate {
  nickname?: string;
  age?: number;
  learningGoal?: string;
}

// SMS types
export interface SmsCodeRequest {
  phone: string;
  type: 'login' | 'register';
}

export interface SmsCodeResponse {
  phone: string;
  expiresIn: number; // seconds
}