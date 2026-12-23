// Data types for the application
export interface Project {
  id: string;
  title: string;
  category: string;
  client: string;
  referenceNumber: string;
  location: string;
  image: string | string[];
  description?: string;
  completionDate?: Date;
  projectValue?: string;
  keyFeatures?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Service {
  id: string;
  title: string;
  description: string;
  image: string;
  features: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Staff {
  id: string;
  name: string;
  role: string;
  photo: string;
  bio?: string;
  department?: string;
  email?: string;
  phone?: string;
  linkedin?: string;
  experience?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Vacancy {
  id: string;
  title: string;
  location: string;
  type: string;
  department: string;
  description: string;
  requirements: string[];
  responsibilities?: string[];
  isActive: boolean;
  postedDate: Date;
  applicationDeadline?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Update {
  id: string;
  title: string;
  content: string;
  category: string;
  image?: string | string[];
  publishedDate?: Date;
  isPublished: boolean;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const UPDATE_CATEGORIES = [
  'Company News',
  'Project Updates',
  'Announcements',
  'Community',
  'Industry News',
] as const;

export type UpdateCategory = typeof UPDATE_CATEGORIES[number];

export interface User {
  id: string;
  email: string;
  displayName?: string;
  role: 'admin' | 'editor';
  createdAt: Date;
  lastLogin?: Date;
}

// Form data types
export interface ProjectFormData {
  title: string;
  category: string;
  client: string;
  referenceNumber: string;
  location: string;
  image: string | string[];
  description?: string;
  completionDate?: Date;
  projectValue?: string;
  keyFeatures?: string[];
}

export interface ServiceFormData {
  title: string;
  description: string;
  image: string;
  features: string[];
}

export interface StaffFormData {
  name: string;
  role: string;
  photo: string;
  bio?: string;
  department?: string;
  email?: string;
  phone?: string;
  linkedin?: string;
  experience?: string;
}

export interface VacancyFormData {
  title: string;
  location: string;
  type: string;
  department: string;
  description: string;
  requirements: string[];
  responsibilities?: string[];
  isActive: boolean;
  applicationDeadline?: Date;
}

export interface UpdateFormData {
  title: string;
  content: string;
  category: UpdateCategory;
  image?: string | string[];
  publishedDate?: Date;
  isPublished: boolean;
  isFeatured: boolean;
}