'use client';

import { useState, useEffect } from 'react';
import {
  projectsService,
  servicesService,
  staffService,
  vacanciesService,
  updatesService,
} from '@/lib/supabase-service';
import {
  defaultProjects,
  defaultServices,
  defaultStaff,
  defaultVacancies,
} from '@/lib/default-data';
import { Project, Service, Staff, Vacancy, Update } from '@/lib/types';

const getErrorMessage = (err: unknown, fallback: string) => {
  if (typeof err === 'object' && err !== null && 'message' in err) {
    return String((err as { message: unknown }).message);
  }
  return err instanceof Error ? err.message : fallback;
};

export const useProjects = (dashboardMode = false) => {
  const seededDefaults = defaultProjects.map((project, index) => ({
    id: `default-${index}`,
    ...project,
    createdAt: new Date(),
    updatedAt: new Date(),
  }));

  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProjects = async () => {
    try {
      setLoading(true);
      setError(null);
      const supabaseProjects = await projectsService.getAll();

      if (supabaseProjects.length > 0) {
        setProjects(supabaseProjects);
      } else if (!dashboardMode) {
        setProjects(seededDefaults);
      } else {
        setProjects([]);
      }
    } catch (err) {
      console.error('Error fetching projects:', err);
      setError(getErrorMessage(err, 'Failed to fetch projects'));
      setProjects(dashboardMode ? [] : seededDefaults);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  return {
    projects,
    loading,
    error,
    refetch: fetchProjects,
  };
};

export const useServices = (dashboardMode = false) => {
  const seededDefaults = defaultServices.map((service, index) => ({
    id: `default-${index}`,
    ...service,
    createdAt: new Date(),
    updatedAt: new Date(),
  }));

  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchServices = async () => {
    try {
      setLoading(true);
      setError(null);
      const supabaseServices = await servicesService.getAll();

      if (supabaseServices.length > 0) {
        setServices(supabaseServices);
      } else if (!dashboardMode) {
        setServices(seededDefaults);
      } else {
        setServices([]);
      }
    } catch (err) {
      console.error('Error fetching services:', err);
      setError(getErrorMessage(err, 'Failed to fetch services'));
      setServices(dashboardMode ? [] : seededDefaults);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  return {
    services,
    loading,
    error,
    refetch: fetchServices,
  };
};

export const useStaff = (dashboardMode = false) => {
  const seededDefaults = defaultStaff.map((member, index) => ({
    id: `default-${index}`,
    ...member,
    createdAt: new Date(),
    updatedAt: new Date(),
  }));

  const [staff, setStaff] = useState<Staff[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStaff = async () => {
    try {
      setLoading(true);
      setError(null);
      const supabaseStaff = await staffService.getAll();

      if (supabaseStaff.length > 0) {
        setStaff(supabaseStaff);
      } else if (!dashboardMode) {
        setStaff(seededDefaults);
      } else {
        setStaff([]);
      }
    } catch (err) {
      console.error('Error fetching staff:', err);
      setError(getErrorMessage(err, 'Failed to fetch staff'));
      setStaff(dashboardMode ? [] : seededDefaults);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  return {
    staff,
    loading,
    error,
    refetch: fetchStaff,
  };
};

export const useVacancies = (dashboardMode = false) => {
  const seededDefaults: Vacancy[] = defaultVacancies.map((vacancy, index) => ({
    id: `default-${index}`,
    ...vacancy,
    postedDate: new Date(),
    applicationDeadline: undefined,
    createdAt: new Date(),
    updatedAt: new Date(),
  })) as Vacancy[];

  const activeDefaults = seededDefaults.filter(vacancy => vacancy.isActive);

  const [vacancies, setVacancies] = useState<Vacancy[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchVacancies = async () => {
    try {
      setLoading(true);
      setError(null);
      const supabaseVacancies = await vacanciesService.getAll();

      if (supabaseVacancies.length > 0) {
        setVacancies(supabaseVacancies);
      } else if (!dashboardMode) {
        setVacancies(seededDefaults);
      } else {
        setVacancies([]);
      }
    } catch (err) {
      console.error('Error fetching vacancies:', err);
      setError(getErrorMessage(err, 'Failed to fetch vacancies'));
      setVacancies(dashboardMode ? [] : seededDefaults);
    } finally {
      setLoading(false);
    }
  };

  const fetchActiveVacancies = async () => {
    try {
      setLoading(true);
      setError(null);
      const supabaseVacancies = await vacanciesService.getActive();

      if (supabaseVacancies.length > 0) {
        setVacancies(supabaseVacancies);
      } else if (!dashboardMode) {
        setVacancies(activeDefaults);
      } else {
        setVacancies([]);
      }
    } catch (err) {
      console.error('Error fetching active vacancies:', err);
      setError(getErrorMessage(err, 'Failed to fetch active vacancies'));
      setVacancies(dashboardMode ? [] : activeDefaults);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVacancies();
  }, []);

  return {
    vacancies,
    loading,
    error,
    refetch: fetchVacancies,
    refetchActive: fetchActiveVacancies,
  };
};

export const useUpdates = (dashboardMode = false) => {
  const [updates, setUpdates] = useState<Update[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUpdates = async () => {
    try {
      setLoading(true);
      setError(null);
      setUpdates(await updatesService.getAll(dashboardMode));
    } catch (err) {
      console.error('Error fetching updates:', err);
      setError(getErrorMessage(err, 'Failed to fetch updates'));
      setUpdates([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUpdates();
  }, [dashboardMode]);

  return { updates, loading, error, refetch: fetchUpdates };
};