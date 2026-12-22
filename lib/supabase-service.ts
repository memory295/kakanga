import { supabase } from './supabase';
import {
  Project,
  Service,
  Staff,
  Vacancy,
  ProjectFormData,
  ServiceFormData,
  StaffFormData,
  VacancyFormData,
  Update,
  UpdateFormData,
} from './types';

const CACHE_TTL_MS = 30_000;
const queryCache = new Map<string, { expiresAt: number; value: unknown }>();
const inFlightQueries = new Map<string, Promise<unknown>>();

async function cachedQuery<T>(key: string, loader: () => Promise<T>): Promise<T> {
  const hit = queryCache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.value as T;

  const inFlight = inFlightQueries.get(key);
  if (inFlight) return inFlight as Promise<T>;

  const promise = loader()
    .then((value) => {
      queryCache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, value });
      return value;
    })
    .finally(() => inFlightQueries.delete(key));

  inFlightQueries.set(key, promise);
  return promise;
}

function invalidateCache(prefix: string) {
  queryCache.forEach((_value, key) => {
    if (key.startsWith(prefix)) queryCache.delete(key);
  });
}

// Helper function to convert database row to frontend format
const convertDatabaseFields = (data: any) => {
  const converted = { ...data };
  
  // Normalize image field: parse JSON string arrays stored in text column
  if (typeof data.image === 'string') {
    const trimmed = data.image.trim();
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) converted.image = parsed;
      } catch {}
    }
  }

  // Convert snake_case to camelCase for common fields
  if (data.reference_number) converted.referenceNumber = data.reference_number;
  if (data.completion_date) converted.completionDate = new Date(data.completion_date);
  if (data.project_value) converted.projectValue = data.project_value;
  if (data.key_features) converted.keyFeatures = data.key_features;
  if (data.posted_date) converted.postedDate = new Date(data.posted_date);
  if (data.application_deadline) converted.applicationDeadline = new Date(data.application_deadline);
  if (data.is_active !== undefined) converted.isActive = data.is_active;
  if (data.published_date) converted.publishedDate = new Date(data.published_date);
  if (data.is_published !== undefined) converted.isPublished = data.is_published;
  if (data.is_featured !== undefined) converted.isFeatured = data.is_featured;
  
  // Convert timestamps
  if (data.created_at) converted.createdAt = new Date(data.created_at);
  if (data.updated_at) converted.updatedAt = new Date(data.updated_at);
  
  return converted;
};

// Helper function to convert frontend data to database format
const convertToDatabase = (data: any) => {
  const converted = { ...data };
  
  // Ensure image fits text column: stringify arrays
  if (Array.isArray(data.image)) {
    converted.image = JSON.stringify(data.image);
  }

  // Convert camelCase to snake_case for database
  if (data.referenceNumber) {
    converted.reference_number = data.referenceNumber;
    delete converted.referenceNumber;
  }
  if (data.completionDate) {
    converted.completion_date = data.completionDate.toISOString();
    delete converted.completionDate;
  }
  if (data.projectValue) {
    converted.project_value = data.projectValue;
    delete converted.projectValue;
  }
  if (data.keyFeatures) {
    converted.key_features = data.keyFeatures;
    delete converted.keyFeatures;
  }
  if (data.postedDate) {
    converted.posted_date = data.postedDate.toISOString();
    delete converted.postedDate;
  }
  if (data.applicationDeadline) {
    converted.application_deadline = data.applicationDeadline.toISOString();
    delete converted.applicationDeadline;
  }
  if (data.isActive !== undefined) {
    converted.is_active = data.isActive;
    delete converted.isActive;
  }
  if (data.publishedDate) {
    converted.published_date = data.publishedDate.toISOString();
    delete converted.publishedDate;
  }
  if (data.isPublished !== undefined) {
    converted.is_published = data.isPublished;
    delete converted.isPublished;
  }
  if (data.isFeatured !== undefined) {
    converted.is_featured = data.isFeatured;
    delete converted.isFeatured;
  }
  
  return converted;
};

// Projects Service
export const projectsService = {
  async getAll(): Promise<Project[]> {
    return cachedQuery('projects:all', async () => {
      try {
        const { data, error } = await supabase
          .from('projects')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Supabase error fetching projects:', error);
          throw error;
        }

        if (!data) {
          console.warn('No data returned from projects query');
          return [];
        }

        return data.map(item => convertDatabaseFields(item) as Project);
      } catch (error) {
        console.error('Error fetching projects:', error);
        throw error;
      }
    });
  },

  async getById(id: string): Promise<Project | null> {
    return cachedQuery(`projects:${id}`, async () => {
      try {
        const { data, error } = await supabase
          .from('projects')
          .select('*')
          .eq('id', id)
          .single();

        if (error) throw error;
        if (!data) return null;

        return convertDatabaseFields(data) as Project;
      } catch (error) {
        console.error('Error fetching project:', error);
        return null;
      }
    });
  },

  async create(data: ProjectFormData): Promise<string | null> {
    try {
      console.log('ProjectService.create called with:', data);
      
      const dbData = convertToDatabase({
        ...data,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      const { data: result, error } = await supabase
        .from('projects')
        .insert([dbData as any])
        .select('id')
        .single();

      if (error) throw error;
      if (!result) return null;
      
      invalidateCache('projects:');
      console.log('Project created successfully with ID:', result.id);
      return result.id;
    } catch (error) {
      console.error('Error creating project:', error);
      return null;
    }
  },

  async update(id: string, data: Partial<ProjectFormData>): Promise<boolean> {
    try {
      const dbDataRaw = convertToDatabase({
        ...data,
        updated_at: new Date().toISOString(),
      });

      // Remove undefined/null/empty-string fields to avoid accidental overwrites
      const dbData: Record<string, any> = { ...dbDataRaw };
      Object.keys(dbData).forEach((k) => {
        const v = (dbData as any)[k];
        if (v === undefined || v === null || v === '') {
          delete (dbData as any)[k];
        }
      });

      const { error } = await supabase
        .from('projects')
        .update(dbData as any)
        .eq('id', id);

      if (error) throw error;
      invalidateCache('projects:');
      return true;
    } catch (error) {
      console.error('Error updating project:', error);
      return false;
    }
  },

  async delete(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', id);

      if (error) throw error;
      invalidateCache('projects:');
      return true;
    } catch (error) {
      console.error('Error deleting project:', error);
      return false;
    }
  },
};

// Services Service
export const servicesService = {
  async getAll(): Promise<Service[]> {
    return cachedQuery('services:all', async () => {
      try {
        const { data, error } = await supabase
          .from('services')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Supabase error fetching services:', error);
          throw error;
        }

        if (!data) {
          console.warn('No data returned from services query');
          return [];
        }

        return data.map(item => convertDatabaseFields(item) as Service);
      } catch (error) {
        console.error('Error fetching services:', error);
        throw error;
      }
    });
  },

  async getById(id: string): Promise<Service | null> {
    return cachedQuery(`services:${id}`, async () => {
      try {
        const { data, error } = await supabase
          .from('services')
          .select('*')
          .eq('id', id)
          .single();

        if (error) throw error;
        if (!data) return null;

        return convertDatabaseFields(data) as Service;
      } catch (error) {
        console.error('Error fetching service:', error);
        return null;
      }
    });
  },

  async create(data: ServiceFormData): Promise<string | null> {
    try {
      console.log('ServiceService.create called with:', data);
      
      const dbData = {
        ...data,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data: result, error } = await supabase
        .from('services')
        .insert([dbData as any])
        .select('id')
        .single();

      if (error) throw error;
      if (!result) return null;
      
      invalidateCache('services:');
      console.log('Service created successfully with ID:', result.id);
      return result.id;
    } catch (error) {
      console.error('Error creating service:', error);
      return null;
    }
  },

  async update(id: string, data: Partial<ServiceFormData>): Promise<boolean> {
    try {
      const dbData = {
        ...data,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('services')
        .update(dbData as any)
        .eq('id', id);

      if (error) throw error;
      invalidateCache('services:');
      return true;
    } catch (error) {
      console.error('Error updating service:', error);
      return false;
    }
  },

  async delete(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('services')
        .delete()
        .eq('id', id);

      if (error) throw error;
      invalidateCache('services:');
      return true;
    } catch (error) {
      console.error('Error deleting service:', error);
      return false;
    }
  },
};

// Staff Service
export const staffService = {
  async getAll(): Promise<Staff[]> {
    return cachedQuery('staff:all', async () => {
      try {
        const { data, error } = await supabase
          .from('staff')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Supabase error fetching staff:', error);
          throw error;
        }

        if (!data) {
          console.warn('No data returned from staff query');
          return [];
        }

        return data.map(item => convertDatabaseFields(item) as Staff);
      } catch (error) {
        console.error('Error fetching staff:', error);
        throw error;
      }
    });
  },

  async getById(id: string): Promise<Staff | null> {
    return cachedQuery(`staff:${id}`, async () => {
      try {
        const { data, error } = await supabase
          .from('staff')
          .select('*')
          .eq('id', id)
          .single();

        if (error) throw error;
        if (!data) return null;

        return convertDatabaseFields(data) as Staff;
      } catch (error) {
        console.error('Error fetching staff member:', error);
        return null;
      }
    });
  },

  async create(data: StaffFormData): Promise<string | null> {
    try {
      console.log('StaffService.create called with:', data);
      
      const dbData = {
        ...data,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      const { data: result, error } = await supabase
        .from('staff')
        .insert([dbData as any])
        .select('id')
        .single();

      if (error) throw error;
      if (!result) return null;
      
      invalidateCache('staff:');
      console.log('Staff created successfully with ID:', result.id);
      return result.id;
    } catch (error) {
      console.error('Error creating staff member:', error);
      return null;
    }
  },

  async update(id: string, data: Partial<StaffFormData>): Promise<boolean> {
    try {
      const dbData = {
        ...data,
        updated_at: new Date().toISOString(),
      };

      const { error } = await supabase
        .from('staff')
        .update(dbData as any)
        .eq('id', id);

      if (error) throw error;
      invalidateCache('staff:');
      return true;
    } catch (error) {
      console.error('Error updating staff member:', error);
      return false;
    }
  },

  async delete(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('staff')
        .delete()
        .eq('id', id);

      if (error) throw error;
      invalidateCache('staff:');
      return true;
    } catch (error) {
      console.error('Error deleting staff member:', error);
      return false;
    }
  },
};

// Vacancies Service
export const vacanciesService = {
  async getAll(): Promise<Vacancy[]> {
    return cachedQuery('vacancies:all', async () => {
      try {
        const { data, error } = await supabase
          .from('vacancies')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Supabase error fetching vacancies:', error);
          throw error;
        }

        if (!data) {
          console.warn('No data returned from vacancies query');
          return [];
        }

        return data.map(item => convertDatabaseFields(item) as Vacancy);
      } catch (error) {
        console.error('Error fetching vacancies:', error);
        throw error;
      }
    });
  },

  async getActive(): Promise<Vacancy[]> {
    return cachedQuery('vacancies:active', async () => {
      try {
        const { data, error } = await supabase
          .from('vacancies')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false });

        if (error) throw error;

        return data.map(item => convertDatabaseFields(item) as Vacancy);
      } catch (error) {
        console.error('Error fetching active vacancies:', error);
        throw error;
      }
    });
  },

  async getById(id: string): Promise<Vacancy | null> {
    return cachedQuery(`vacancies:${id}`, async () => {
      try {
        const { data, error } = await supabase
          .from('vacancies')
          .select('*')
          .eq('id', id)
          .single();

        if (error) throw error;
        if (!data) return null;

        return convertDatabaseFields(data) as Vacancy;
      } catch (error) {
        console.error('Error fetching vacancy:', error);
        return null;
      }
    });
  },

  async create(data: VacancyFormData): Promise<string | null> {
    try {
      const dbData = convertToDatabase({
        ...data,
        posted_date: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      const { data: result, error } = await supabase
        .from('vacancies')
        .insert([dbData as any])
        .select('id')
        .single();

      if (error) throw error;
      if (!result) return null;
      invalidateCache('vacancies:');

      return result.id;
    } catch (error) {
      console.error('Error creating vacancy:', error);
      return null;
    }
  },

  async update(id: string, data: Partial<VacancyFormData>): Promise<boolean> {
    try {
      const dbData = convertToDatabase({
        ...data,
        updated_at: new Date().toISOString(),
      });

      const { error } = await supabase
        .from('vacancies')
        .update(dbData as any)
        .eq('id', id);

      if (error) throw error;
      invalidateCache('vacancies:');
      return true;
    } catch (error) {
      console.error('Error updating vacancy:', error);
      return false;
    }
  },

  async delete(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('vacancies')
        .delete()
        .eq('id', id);

      if (error) throw error;
      invalidateCache('vacancies:');
      return true;
    } catch (error) {
      console.error('Error deleting vacancy:', error);
      return false;
    }
  },
};

export const updatesService = {
  async getAll(includeDrafts = false): Promise<Update[]> {
    return cachedQuery(`updates:all:${includeDrafts}`, async () => {
      try {
        let query = supabase
          .from('updates')
          .select('*')
          .order('published_date', { ascending: false })
          .order('created_at', { ascending: false });

        if (!includeDrafts) {
          query = query.eq('is_published', true);
        }

        const { data, error } = await query;
        if (error) throw error;
        return (data || []).map(item => convertDatabaseFields(item) as Update);
      } catch (error) {
        console.error('Error fetching updates:', error);
        throw error;
      }
    });
  },

  async getById(id: string, includeDraft = false): Promise<Update | null> {
    return cachedQuery(`updates:${id}:${includeDraft}`, async () => {
      try {
        let query = supabase.from('updates').select('*').eq('id', id);
        if (!includeDraft) query = query.eq('is_published', true);
        const { data, error } = await query.single();
        if (error) throw error;
        return data ? convertDatabaseFields(data) as Update : null;
      } catch (error) {
        console.error('Error fetching update:', error);
        return null;
      }
    });
  },

  async create(data: UpdateFormData): Promise<string | null> {
    try {
      const dbData = convertToDatabase({
        ...data,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
      const { data: result, error } = await supabase
        .from('updates')
        .insert([dbData as any])
        .select('id')
        .single();
      if (error) throw error;
      invalidateCache('updates:');
      return result?.id || null;
    } catch (error) {
      console.error('Error creating update:', error);
      return null;
    }
  },

  async update(id: string, data: Partial<UpdateFormData>): Promise<boolean> {
    try {
      const dbData = convertToDatabase({
        ...data,
        updated_at: new Date().toISOString(),
      });
      const { error } = await supabase.from('updates').update(dbData as any).eq('id', id);
      if (error) throw error;
      invalidateCache('updates:');
      return true;
    } catch (error) {
      console.error('Error updating update:', error);
      return false;
    }
  },

  async delete(id: string): Promise<boolean> {
    try {
      const { error } = await supabase.from('updates').delete().eq('id', id);
      if (error) throw error;
      invalidateCache('updates:');
      return true;
    } catch (error) {
      console.error('Error deleting update:', error);
      return false;
    }
  },
};