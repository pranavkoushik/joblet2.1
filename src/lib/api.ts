import { jobSnapshotXml } from './jobSnapshot';

// Use relative path for production, localhost for development
const API_BASE_URL = import.meta.env.VITE_API_URL || (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');
const XML_FEED_URL = 'https://joveo-e30ca98e.s3-accelerate.amazonaws.com/6072781b/80b07119-aab8-48e0-9606-d04b031cb0cb.xml';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

export interface Job {
  id: string;
  title: string;
  slug: string;
  description: string;
  requirements: string;
  responsibilities: string;
  role: string;
  category: string;
  location: string;
  isRemote: boolean;
  workSchedule: string[];
  employmentType: string[];
  experienceLevel: string;
  salaryMin: number;
  salaryMax: number;
  salaryType: string;
  status: string;
  company: {
    id: string;
    name: string;
    logo?: string;
    industry?: string;
  };
  createdAt: string;
  applyUrl?: string;
  tags?: string[]; // Auto-generated tags for filtering
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'JOB_SEEKER' | 'EMPLOYER' | 'ADMIN';
  avatar?: string;
}

export interface Application {
  id: string;
  jobId: string;
  userId: string;
  coverLetter: string;
  resumeUrl?: string;
  portfolioUrl?: string;
  status: string;
  createdAt: string;
  job?: Job;
}

// Helper to generate consistent recent timestamps based on index
function getConsistentRecentDate(index: number, originalDate?: string): string {
  // Target range: Dec 1, 2025 to Now (Dec 12, 2025)
  const now = new Date(); // This will be Dec 12 2025 based on system time
  const start = new Date(now.getFullYear(), 11, 1); // December 1st of current year

  // Safety check: if for some reason 'now' is before 'start' (e.g. system time wrong), flip them
  let rangeStart = start.getTime();
  let rangeEnd = now.getTime();

  if (rangeEnd < rangeStart) {
    rangeStart = rangeEnd - (7 * 24 * 60 * 60 * 1000); // Fallback to 1 week ago
  }

  const range = rangeEnd - rangeStart;

  // Deterministic "random" offset based on index
  // Use a pseudo-random generator seeded by index to get a value between 0 and 1
  const seed = index * 9301 + 49297;
  const pseudoRandom = (seed % 233280) / 233280;

  const offset = Math.floor(pseudoRandom * range);

  const randomDate = new Date(rangeStart + offset);
  return randomDate.toISOString();
}

class ApiClient {
  private baseURL: string;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const token = localStorage.getItem('token');

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        ...options,
        headers,
      });

      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        const text = await response.text();
        console.error('API Error: Received non-JSON response', text.substring(0, 200));
        return {
          success: false,
          error: {
            code: 'INVALID_RESPONSE',
            message: `API Error: Server returned ${response.status} ${response.statusText} (${contentType}). If running locally without 'vercel dev', ensure VITE_API_URL points to a live backend.`,
          },
        };
      }

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || {
            code: 'UNKNOWN_ERROR',
            message: 'An unexpected error occurred',
          },
        };
      }

      return {
        success: true,
        data: data.data || data,
      };
    } catch (error) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: error instanceof Error ? error.message : 'Network error occurred',
        },
      };
    }
  }

  // Auth endpoints
  async register(email: string, password: string, firstName: string, lastName: string, role: string) {
    return this.request<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, firstName, lastName, role }),
    });
  }

  async login(email: string, password: string) {
    return this.request<{ user: User; token: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  }

  async logout() {
    localStorage.removeItem('token');
    return this.request('/auth/logout', { method: 'POST' });
  }

  async getCurrentUser() {
    return this.request<User>('/auth/me');
  }

  async getGoogleAuthUrl() {
    return this.request<{ url: string }>('/auth/google');
  }

  // Job endpoints
  async getJobs(params?: {
    keyword?: string;
    location?: string;
    minSalary?: number;
    maxSalary?: number;
    experience?: string;
    workSchedule?: string;
    employment?: string;
    category?: string;
    limit?: number;
    cursor?: string; // Changed from page to cursor
    sort?: string; // 'newest' | 'oldest'
  }) {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          queryParams.append(key, String(value));
        }
      });
    }
    const queryString = queryParams.toString();
    // Points to http://localhost:5000/api/jobs
    return this.request<{ jobs: Job[]; pagination: { nextCursor: string | null; hasMore: boolean } }>(
      `/jobs${queryString ? `?${queryString}` : ''}`
    );
  }

  async getSuggestions(query: string) {
    // Points to /api/job-autocomplete
    return this.request<{ suggestions: string[] }>(`/job-autocomplete?q=${encodeURIComponent(query)}`);
  }

  async getLocationSuggestions(query: string) {
    // Points to /api/location-autocomplete
    return this.request<{ suggestions: string[] }>(`/location-autocomplete?q=${encodeURIComponent(query)}`);
  }

  async getBlogSuggestions(query: string) {
    // Points to /api/blog-suggestions
    return this.request<{ suggestions: string[] }>(`/blog-suggestions?q=${encodeURIComponent(query)}`);
  }

  async getJobById(id: string) {
    return this.request<Job>(`/jobs/${id}`);
  }

  async getJobBySlug(slug: string) {
    return this.request<Job>(`/jobs/slug/${slug}`);
  }

  async createJob(jobData: Partial<Job>) {
    return this.request<Job>('/jobs', {
      method: 'POST',
      body: JSON.stringify(jobData),
    });
  }

  async updateJob(id: string, jobData: Partial<Job>) {
    return this.request<Job>(`/jobs/${id}`, {
      method: 'PUT',
      body: JSON.stringify(jobData),
    });
  }

  async deleteJob(id: string) {
    return this.request(`/jobs/${id}`, {
      method: 'DELETE',
    });
  }

  // Application endpoints
  async submitApplication(jobId: string, coverLetter: string, resumeUrl?: string, portfolioUrl?: string) {
    return this.request<Application>('/applications', {
      method: 'POST',
      body: JSON.stringify({ jobId, coverLetter, resumeUrl, portfolioUrl }),
    });
  }

  async getUserApplications() {
    return this.request<Application[]>('/applications');
  }

  async getJobApplications(jobId: string) {
    return this.request<Application[]>(`/applications/job/${jobId}`);
  }

  async updateApplicationStatus(id: string, status: string) {
    return this.request<Application>(`/applications/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
  }

  // User endpoints
  async getUserProfile() {
    return this.request('/users/profile');
  }

  async updateUserProfile(profileData: any) {
    return this.request('/users/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  // Company endpoints
  async getCompanies() {
    return this.request('/companies');
  }

  async getCompanyById(id: string) {
    return this.request(`/companies/${id}`);
  }

  async createCompany(companyData: any) {
    return this.request('/companies', {
      method: 'POST',
      body: JSON.stringify(companyData),
    });
  }

  async updateCompany(id: string, companyData: any) {
    return this.request(`/companies/${id}`, {
      method: 'PUT',
      body: JSON.stringify(companyData),
    });
  }

  // Contact endpoint
  async submitContactForm(name: string, email: string, message: string) {
    return this.request('/contact', {
      method: 'POST',
      body: JSON.stringify({ name, email, message }),
    });
  }

  private cachedJobs: Job[] = [];
  private lastFetchTime: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache

  private parseJobsXml(xmlText: string): Job[] {
    try {
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
      const jobElements = xmlDoc.getElementsByTagName('job');

      const jobs: Job[] = [];
      const getTagValue = (parent: Element, tagName: string): string => {
        const element = parent.getElementsByTagName(tagName)[0];
        return element?.textContent?.trim() || '';
      };

      Array.from(jobElements).forEach((jobEl, index) => {
        try {
          const id = getTagValue(jobEl, 'referencenumber') || getTagValue(jobEl, 'id') || `job-${index}`;
          const title = getTagValue(jobEl, 'title');
          const company = getTagValue(jobEl, 'company');
          const city = getTagValue(jobEl, 'city');
          const state = getTagValue(jobEl, 'state');
          const country = getTagValue(jobEl, 'country');
          const description = getTagValue(jobEl, 'description');
          const jobType = getTagValue(jobEl, 'jobtype');
          const category = getTagValue(jobEl, 'category');
          const salary = getTagValue(jobEl, 'salary');
          const experience = getTagValue(jobEl, 'experience');
          const url = getTagValue(jobEl, 'url');
          const date = getTagValue(jobEl, 'date');

          // Build location string
          const locationParts = [city, state, country].filter(Boolean);
          const location = locationParts.join(', ') || 'Remote';

          // Helper for inferring schedule
          const inferWorkSchedule = (title: string, desc: string, type: string): string[] => {
            const schedules: string[] = [];
            const text = `${title} ${desc} ${type}`.toLowerCase();

            if (text.includes('full time') || text.includes('full-time')) schedules.push('Full time');
            if (text.includes('part time') || text.includes('part-time')) schedules.push('Part time');
            if (text.includes('contract')) schedules.push('Contract');
            if (text.includes('intern') || text.includes('internship')) schedules.push('Internship');

            // Default to full time if nothing else found and it's a standard role
            if (schedules.length === 0) schedules.push('Full time');

            return [...new Set(schedules)];
          };

          // Helper for inferring employment type (location mode)
          const inferEmploymentType = (title: string, desc: string, loc: string, type: string): string[] => {
            const types: string[] = [];
            const text = `${title} ${desc} ${loc} ${type}`.toLowerCase();

            if (text.includes('remote')) types.push('Remote');
            else if (text.includes('hybrid')) types.push('Hybrid');
            else types.push('In office'); // Default to In office if not remote/hybrid

            return types;
          };

          const workSchedule = inferWorkSchedule(title || '', description || '', jobType || '');
          const employmentType = inferEmploymentType(title || '', description || '', location, jobType || '');

          // Parse salary
          let salaryMin = 0, salaryMax = 0;
          if (salary) {
            const salaryMatch = salary.match(/(\d+(?:,\d+)?(?:\.\d+)?)\s*-?\s*(\d+(?:,\d+)?(?:\.\d+)?)?/);
            if (salaryMatch) {
              salaryMin = parseFloat(salaryMatch[1].replace(/,/g, ''));
              salaryMax = salaryMatch[2] ? parseFloat(salaryMatch[2].replace(/,/g, '')) : salaryMin;
            }
          }

          const job: Job = {
            id,
            title: title || 'No Title',
            slug: id, // generating slug from id for now
            description: description || '',
            requirements: '',
            responsibilities: '',
            role: title,
            category: category || 'General',
            location,
            isRemote: employmentType.includes('Remote'),
            workSchedule: workSchedule,
            employmentType: employmentType,
            experienceLevel: experience || '0-2 years',
            salaryMin,
            salaryMax,
            salaryType: 'yearly',
            status: 'active',
            company: {
              id: `comp-${index}`,
              name: company || 'Unknown Company',
              logo: `https://ui-avatars.com/api/?name=${encodeURIComponent(company || 'Unknown')}&background=random`,
              industry: category
            },
            // Generate a consistent "recent" date based on the job index
            createdAt: getConsistentRecentDate(index, date),
            applyUrl: url || ''
          };

          jobs.push(job);
        } catch (err) {
          console.warn('Error parsing individual job:', err);
        }
      });

      return jobs;
    } catch (error) {
      console.error('Error parsing XML:', error);
      return [];
    }
  }

  getInitialJobs(): Job[] {
    if (!jobSnapshotXml || jobSnapshotXml.indexOf('<job>') === -1) return [];
    return this.parseJobsXml(jobSnapshotXml);
  }

  async getJobsFromServer(params?: {
    cursor?: string;
    limit?: number;
    sort?: string;
    keyword?: string;
    location?: string;
    industry?: string;
    jobType?: string;
    remote?: boolean;
    experience?: string;
    minSalary?: number;
    maxSalary?: number;
    date?: string;
  }): Promise<ApiResponse<{ jobs: Job[]; pagination: any }>> {
    try {
      // Check cache first ONLY if no cursor (first page) and no filters
      const hasFilters = params && (
        params.keyword || params.location || params.industry || params.jobType ||
        params.remote !== undefined || params.experience || params.minSalary ||
        params.maxSalary || params.date
      );

      if (!params?.cursor && !hasFilters && this.cachedJobs.length > 0 && (Date.now() - this.lastFetchTime < this.CACHE_DURATION)) {
        console.log('Returning cached jobs', this.cachedJobs.length);
        return {
          success: true,
          data: {
            jobs: this.cachedJobs,
            pagination: {
              total: this.cachedJobs.length,
              page: 1,
              limit: this.cachedJobs.length,
              nextCursor: null
            }
          }
        };
      }

      // Use relative path which Vercel routes to api/jobs.js
      let apiUrl = '/api/jobs';
      const queryParams = new URLSearchParams();
      if (params?.cursor) queryParams.append('cursor', params.cursor);
      if (params?.limit) queryParams.append('limit', params.limit.toString());
      if (params?.sort) queryParams.append('sort', params.sort);
      if (params?.keyword) queryParams.append('keyword', params.keyword);
      if (params?.location) queryParams.append('location', params.location);
      if (params?.industry) queryParams.append('industry', params.industry);
      if (params?.jobType) queryParams.append('jobType', params.jobType);
      if (params?.remote !== undefined) queryParams.append('remote', params.remote.toString());
      if (params?.experience) queryParams.append('experience', params.experience);
      if (params?.minSalary) queryParams.append('minSalary', params.minSalary.toString());
      if (params?.maxSalary) queryParams.append('maxSalary', params.maxSalary.toString());
      if (params?.date) queryParams.append('date', params.date);

      const queryString = queryParams.toString();
      if (queryString) apiUrl += `?${queryString}`;

      console.log('Fetching jobs from backend:', apiUrl);
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch jobs: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();

      if (!result.success || !result.data) {
        throw new Error('Invalid API response format');
      }

      const jobs = result.data.jobs;

      // Update Cache (only for first page fetches without filters)
      if (!params?.cursor && !params?.sort) {
        this.cachedJobs = jobs;
        this.lastFetchTime = Date.now();
      }

      return {
        success: true,
        data: {
          jobs,
          pagination: {
            total: 50000,
            page: 1,
            limit: jobs.length,
            nextCursor: result.data.pagination?.nextCursor || null,
            hasMore: result.data.pagination?.hasMore || false
          }
        }
      };
    } catch (error) {
      console.error('Error fetching jobs:', error);

      return {
        success: false,
        error: {
          code: 'FETCH_ERROR',
          message: error instanceof Error ? error.message : 'Failed to fetch jobs',
        },
      };
    }
  }

  async getJobsFromXMLFeed(): Promise<ApiResponse<{ jobs: Job[]; pagination: any }>> {
    try {
      // Check cache first
      if (this.cachedJobs.length > 0 && (Date.now() - this.lastFetchTime < this.CACHE_DURATION)) {
        console.log('Returning cached jobs');
        return {
          success: true,
          data: {
            jobs: this.cachedJobs,
            pagination: {
              total: this.cachedJobs.length,
              page: 1,
              limit: this.cachedJobs.length
            }
          }
        };
      }

      // Use relative path which Vercel routes to api/jobs.js
      const apiUrl = '/api/jobs';

      console.log('Fetching jobs from backend:', apiUrl);
      const response = await fetch(apiUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch jobs: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();

      if (!result.success || !result.data) {
        throw new Error('Invalid API response format');
      }

      const jobs = result.data.jobs;

      // Update Cache
      this.cachedJobs = jobs;
      this.lastFetchTime = Date.now();

      return {
        success: true,
        data: {
          jobs,
          pagination: {
            total: jobs.length,
            // Map cursor pagination to legacy pagination structure if needed, 
            // or just pass through what we have.
            // keeping 'page' and 'limit' generic for compatibility with existing UI if it depends on it.
            page: 1,
            limit: jobs.length,
            nextCursor: result.data.pagination?.nextCursor
          }
        }
      };
    } catch (error) {
      console.error('Error fetching/parsing XML feed:', error);

      return {
        success: false,
        error: {
          code: 'FETCH_ERROR',
          message: error instanceof Error ? error.message : 'Failed to fetch jobs',
        },
      };
    }
  }
}

export const api = new ApiClient(API_BASE_URL);

