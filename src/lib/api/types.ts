/* ---------- Tipos da API do Ateliê (GET /api/openapi.json) ---------- */

export type Role = "owner" | "admin" | "employee" | "professional";

export interface User {
  id: string;
  businessId: string;
  name: string;
  role: Role;
  email?: string;
}

export interface Business {
  id: string;
  name: string;
}

/** Resposta de login, cadastro e GET /api/auth/me (este último sem token). */
export interface Session {
  token: string;
  user: User;
  business: Business;
}

export interface LoginInput {
  email: string;
  password: string;
}
export type LoginResponse = Session;

export interface RegisterInput {
  businessName: string;
  name: string;
  email: string;
  password: string;
}
export type RegisterResponse = Session;

export interface Client {
  id: string;
  name: string;
  phone: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
export interface ClientInput {
  name: string;
  phone?: string;
  notes?: string;
}

export interface MigrationPreview {
  counts: Record<string, number>;
  invalid: number;
  duplicates: number;
  orphans: number;
}
export interface MigrationPreviewResponse {
  preview: MigrationPreview;
  noDataDeletion: boolean;
}
export interface MigrationImportResponse {
  preview: MigrationPreview;
  imported: Record<string, number>;
  localDataPreserved: boolean;
}
export type V3Snapshot = Record<string, unknown>;

/* ---------- Serviços, agenda, financeiro e equipe ---------- */

export interface Service {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  priceCents: number;
  color: ServiceColor;
  active: boolean;
}
export type ServiceInput = Omit<Service, "id">;
export type ServiceColor = "plum" | "rose" | "amber" | "emerald" | "sky" | "violet";

export type AppointmentStatus = "scheduled" | "confirmed" | "completed" | "cancelled" | "no_show";
export interface Appointment {
  id: string;
  clientId: string;
  serviceId: string;
  professionalId: string;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  priceCents: number;
  notes: string;
}
export type AppointmentInput = Omit<Appointment, "id" | "endsAt"> & { endsAt?: string };

export type TransactionType = "income" | "expense";
export type PaymentMethod = "pix" | "cash" | "credit" | "debit" | "transfer" | "other";
export interface Transaction {
  id: string;
  type: TransactionType;
  description: string;
  category: string;
  amountCents: number;
  date: string;
  paymentMethod: PaymentMethod;
  paid: boolean;
  appointmentId?: string | null;
}
export type TransactionInput = Omit<Transaction, "id">;

export interface FinanceSummary {
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
  pendingCents: number;
  monthly: { month: string; incomeCents: number; expenseCents: number }[];
  byCategory: { category: string; type: TransactionType; amountCents: number }[];
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
}
export type TeamMemberInput = Omit<TeamMember, "id"> & { password?: string };
