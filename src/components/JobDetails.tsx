import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { MapPin, Briefcase, Building2, Calendar, ExternalLink } from 'lucide-react';
import { JobFeedService, XmlJob } from '../lib/jobFeed';
import { Job } from '../lib/api';

export default function JobDetails() {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const [job, setJob] = useState<XmlJob | Job | null>(location.state?.job || null);
  const [loading, setLoading] = useState(!location.state?.job);

  useEffect(() => {
    const fetchJob = async () => {
      if (job) return; // Already have job from state

      setLoading(true);
      try {
        const jobs = await JobFeedService.fetchJobs();
        // Since api.ts maps slug to id, we can compare id with slug, or slug with slug
        // The Job interface has both. generic XmlJob might only have id.
        const foundJob = jobs.find(j => j.id === slug || ('slug' in j && j.slug === slug));
        if (foundJob) {
          setJob(foundJob);
        }
      } catch (error) {
        console.error('Failed to fetch job:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchJob();
  }, [slug]);

  const getApplyUrl = (j: XmlJob | Job) => {
    if ('applyUrl' in j) return j.applyUrl;
    return (j as any).applyUrl || (j as any).externalUrl || '';
  };

  const jobApplyUrl = job ? getApplyUrl(job) : '';

  const handleApply = () => {
    if (!jobApplyUrl) return;
    window.open(jobApplyUrl, '_blank', 'noopener,noreferrer');
  };

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  const getCompanyName = (j: XmlJob | Job) => {
    if (typeof j.company === 'string') return j.company;
    return j.company.name;
  };

  const getJobType = (j: XmlJob | Job) => {
    if ('type' in j) return j.type;
    return (j as Job).employmentType?.[0] || '';
  };

  const getJobDate = (j: XmlJob | Job) => {
    if ('date' in j) return j.date;
    return (j as Job).createdAt;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent mx-auto mb-4"></div>
          <p className="text-gray-600">Loading job details...</p>
        </div>
      </div>
    );
  }

  if (!job) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-2">Job Not Found</h1>
          <p className="text-gray-600 mb-4">The job you're looking for doesn't exist.</p>
          <Link to="/" className="btn btn-primary">
            Browse All Jobs
          </Link>
        </div>
      </div>
    );
  }

  const companyName = getCompanyName(job);
  const jobType = getJobType(job);
  const jobDate = getJobDate(job);

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto px-4 max-w-5xl">
        {/* Back Button */}
        <Link to="/" className="inline-flex items-center text-accent hover:underline mb-6">
          ← Back to Jobs
        </Link>

        {/* Header Card */}
        <div className="card mb-6">
          <div className="flex flex-col md:flex-row items-start gap-6">
            <div className="flex-1 w-full">
              <h1 className="text-2xl md:text-3xl font-bold text-primary mb-2">{job.title}</h1>
              <div className="flex flex-wrap items-center gap-4 text-secondary mb-4">
                <div className="flex items-center gap-1">
                  <Building2 className="h-5 w-5" />
                  <span className="font-medium">{companyName}</span>
                </div>
                {job.location && (
                  <div className="flex items-center gap-1">
                    <MapPin className="h-5 w-5" />
                    <span>{job.location}</span>
                  </div>
                )}
                {jobType && (
                  <div className="flex items-center gap-1">
                    <Briefcase className="h-5 w-5" />
                    <span>{jobType}</span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                {jobDate && (
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>Posted: {formatDate(jobDate)}</span>
                  </div>
                )}
                {'modifiedDate' in job && job.modifiedDate && (
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>Updated: {formatDate(job.modifiedDate)}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="w-full md:w-auto mt-4 md:mt-0">
              <button onClick={handleApply} className="btn btn-primary w-full md:w-auto px-8 flex items-center justify-center gap-2">
                Apply Now
                <ExternalLink className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Job Description */}
            <div className="card">
              <h2 className="text-xl font-semibold mb-4">Job Description</h2>
              <div
                className="prose max-w-none text-gray-700"
                dangerouslySetInnerHTML={{ __html: job.description }}
              />
            </div>
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            {/* Job Details */}
            <div className="card">
              <h3 className="text-lg font-semibold mb-4">Job Details</h3>
              <div className="space-y-3 text-sm">
                {companyName && (
                  <div>
                    <span className="font-medium text-gray-700">Company:</span>
                    <span className="ml-2 text-gray-600">{companyName}</span>
                  </div>
                )}
                {job.category && (
                  <div>
                    <span className="font-medium text-gray-700">Category:</span>
                    <span className="ml-2 text-gray-600">{job.category}</span>
                  </div>
                )}
                {jobType && (
                  <div>
                    <span className="font-medium text-gray-700">Employment Type:</span>
                    <span className="ml-2 text-gray-600">{jobType}</span>
                  </div>
                )}
                {'city' in job && job.city && (
                  <div>
                    <span className="font-medium text-gray-700">City:</span>
                    <span className="ml-2 text-gray-600">{job.city}</span>
                  </div>
                )}
                {'state' in job && job.state && (
                  <div>
                    <span className="font-medium text-gray-700">State:</span>
                    <span className="ml-2 text-gray-600">{job.state}</span>
                  </div>
                )}
                {'country' in job && job.country && (
                  <div>
                    <span className="font-medium text-gray-700">Country:</span>
                    <span className="ml-2 text-gray-600">{job.country}</span>
                  </div>
                )}
                {'postalCode' in job && job.postalCode && (
                  <div>
                    <span className="font-medium text-gray-700">Postal Code:</span>
                    <span className="ml-2 text-gray-600">{job.postalCode}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Apply Button */}
            <button onClick={handleApply} className="btn btn-primary w-full flex items-center justify-center gap-2">
              Apply
              <ExternalLink className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
