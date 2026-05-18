export type PetType = "dog" | "cat" | "bird" | "rabbit" | "other";
export type PetSize = "small" | "medium" | "large";
export type PetStatus = "available" | "pending" | "adopted";
export type AdoptionStatus = "pending" | "under_review" | "approved" | "rejected";

export interface Pet {
  id: string;
  name: string;
  species: string;
  breed: string;
  age?: number;
  gender?: string;
  size?: string;
  color?: string;
  description?: string;
  personality?: string[];
  health_status?: string;
  vaccination_status?: string;
  spayed_neutered?: boolean;
  good_with_kids?: boolean;
  good_with_pets?: boolean;
  energy_level?: string;
  image_url: string;
  status: 'available' | 'pending_adoption' | 'adopted';
  arrival_date?: string;
  owner_id?: string;
  adopted_at?: string;
}

export interface MedicalRecord {
  id: string;
  date: string;
  type: "vaccination" | "checkup" | "treatment" | "surgery";
  description: string;
  vet: string;
  nextDue?: string;
}

export interface AdoptionApplication {
  id: string;
  petId: string;
  petName: string;
  petImage: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  motivation: string;
  livingSpace: string;
  hasExperience: boolean;
  status: AdoptionStatus;
  submittedDate: string;
  lastUpdated: string;
}

export interface VetAppointment {
  id: string;
  petId: string;
  petName: string;
  vetName: string;
  date: string;
  time: string;
  reason: string;
  status: "scheduled" | "completed" | "cancelled";
  notes?: string;
}

export interface PetFeedback {
  id: string;
  petId: string;
  userId: string;
  userName: string;
  userEmail: string;
  rating: number; // 1-5
  comment: string;
  adoptionDate: string;
  submittedDate: string;
  isVerifiedAdopter: boolean;
}

export interface Appointment {
  id: string;
  user_id: string;
  pet_id: string;
  appointment_date: string;
  reason: string;
  status: string;
  notes: string;
  created_at: string;
  approved_by?: string; // Added optional approved_by field
}
