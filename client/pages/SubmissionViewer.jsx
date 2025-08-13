import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  ArrowLeft, 
  ExternalLink, 
  Calendar, 
  Code, 
  Globe, 
  FileText, 
  Download,
  Lock,
  CheckCircle,
  XCircle,
  RotateCcw,
  Clock
} from 'lucide-react';
import Layout from '@/components/Layout.jsx';
import { useChallenges } from '@/contexts/ChallengesContext.jsx';
import { useSubmission } from '@/contexts/SubmissionContext.jsx';
import { useSubmissionReview } from '@/contexts/SubmissionReviewContext.jsx';
import { useAuth } from '@/contexts/AuthContext.jsx';

const statusConfig = {
  'Submitted': {
    color: 'bg-blue-50 text-blue-700 border-blue-200',
    icon: Clock,
    label: 'Submitted'
  },
  'Under Review': {
    color: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    icon: Clock,
    label: 'Under Review'
  },
  'Approved': {
    color: 'bg-green-50 text-green-700 border-green-200',
    icon: CheckCircle,
    label: 'Approved'
  },
  'Rejected': {
    color: 'bg-red-50 text-red-700 border-red-200',
    icon: XCircle,
    label: 'Rejected'
  },
  'Needs Rework': {
    color: 'bg-orange-50 text-orange-700 border-orange-200',
    icon: RotateCcw,
    label: 'Needs Rework'
  }
};

export default function SubmissionViewer() {
  const { challengeId, username } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getChallenge } = useChallenges();
  const { getUserSubmission } = useSubmission();
  const { getSubmissionReview } = useSubmissionReview();

  // Get challenge, submission, and review data
  const challenge = getChallenge(challengeId || '');
  const submission = getUserSubmission(username || '', challengeId || '');
  const review = getSubmissionReview(submission?.id);

  // Access control - employees can only view their own submissions
  const canView = user?.role === 'Management' || user?.role === 'Admin' || user?.username === username;

  if (!canView) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Access Denied</h1>
            <p className="text-gray-600 mb-4">You don't have permission to view this submission.</p>
            <Button onClick={() => navigate(-1)}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go Back
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  if (!challenge || !submission) {
    return (
      <Layout>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Submission Not Found</h1>
            <p className="text-gray-600 mb-4">The requested submission could not be found.</p>
            <Button onClick={() => navigate(-1)}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go Back
            </Button>
          </div>
        </div>
      </Layout>
    );
  }

  const formatDate = (dateString) => {
    if (!dateString) return 'Not available';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusConfig = (status) => {
    return statusConfig[status] || statusConfig['Submitted'];
  };

  const StatusIcon = getStatusConfig(submission.status).icon;

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(-1)}
              className="flex items-center space-x-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Submission Details</h1>
              <p className="text-gray-600 mt-1">
                {challenge.title} - {username}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge className={`${getStatusConfig(submission.status).color} border`}>
              <StatusIcon className="w-4 h-4 mr-1" />
              {getStatusConfig(submission.status).label}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Submission Overview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <FileText className="w-5 h-5" />
                  <span>Submission Overview</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Description</h3>
                  <p className="text-gray-700 whitespace-pre-wrap">{submission.description}</p>
                </div>
                
                {submission.shortDescription && submission.shortDescription !== submission.description && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Short Description</h3>
                    <p className="text-gray-700">{submission.shortDescription}</p>
                  </div>
                )}

                {submission.technologies && submission.technologies.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-2">Technologies Used</h3>
                    <div className="flex flex-wrap gap-2">
                      {submission.technologies.map((tech, index) => (
                        <Badge key={index} variant="secondary" className="flex items-center space-x-1">
                          <Code className="w-3 h-3" />
                          <span>{tech}</span>
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Links */}
            <Card>
              <CardHeader>
                <CardTitle>Links & Resources</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {submission.sourceCodeUrl && (
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Code className="w-5 h-5 text-gray-500" />
                      <div>
                        <p className="font-medium text-gray-900">Source Code</p>
                        <p className="text-sm text-gray-600">{submission.sourceCodeUrl}</p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(submission.sourceCodeUrl, '_blank')}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      View
                    </Button>
                  </div>
                )}

                {submission.hostedAppUrl && (
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Globe className="w-5 h-5 text-gray-500" />
                      <div>
                        <p className="font-medium text-gray-900">Live Application</p>
                        <p className="text-sm text-gray-600">{submission.hostedAppUrl}</p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(submission.hostedAppUrl, '_blank')}
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Visit
                    </Button>
                  </div>
                )}

                {(!submission.sourceCodeUrl && !submission.hostedAppUrl) && (
                  <div className="text-center py-8 text-gray-500">
                    <FileText className="w-12 h-12 mx-auto mb-2 text-gray-300" />
                    <p>No links provided</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Review Information */}
            {review && (
              <Card>
                <CardHeader>
                  <CardTitle>Review Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">Status</p>
                      <Badge className={`${getStatusConfig(review.status).color} border`}>
                        <StatusIcon className="w-4 h-4 mr-1" />
                        {getStatusConfig(review.status).label}
                      </Badge>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-gray-900">Reviewed By</p>
                      <p className="text-sm text-gray-600">{review.reviewedBy}</p>
                    </div>
                  </div>
                  
                  {review.reviewComment && (
                    <div>
                      <p className="font-medium text-gray-900 mb-2">Review Comments</p>
                      <p className="text-gray-700 whitespace-pre-wrap">{review.reviewComment}</p>
                    </div>
                  )}

                  {review.pointsAwarded !== undefined && (
                    <div>
                      <p className="font-medium text-gray-900 mb-2">Points Awarded</p>
                      <p className="text-2xl font-bold text-green-600">{review.pointsAwarded}</p>
                    </div>
                  )}

                  <div className="text-sm text-gray-500">
                    Reviewed on {formatDate(review.reviewedAt)}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Challenge Information */}
            <Card>
              <CardHeader>
                <CardTitle>Challenge Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <h4 className="font-semibold text-gray-900">{challenge.title}</h4>
                  <p className="text-sm text-gray-600 mt-1">{challenge.description}</p>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Points</span>
                  <span className="font-semibold">{challenge.points}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Deadline</span>
                  <span className="font-semibold">{formatDate(challenge.deadline)}</span>
                </div>

                {challenge.tags && challenge.tags.length > 0 && (
                  <div>
                    <span className="text-sm text-gray-600">Technologies</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {challenge.tags.map((tag, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Submission Details */}
            <Card>
              <CardHeader>
                <CardTitle>Submission Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Submitted by</span>
                  <span className="font-semibold">{username}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Submitted on</span>
                  <span className="font-semibold">{formatDate(submission.submittedAt)}</span>
                </div>

                {submission.additionalNotes && (
                  <div>
                    <span className="text-sm text-gray-600">Additional Notes</span>
                    <p className="text-sm mt-1 text-gray-700">{submission.additionalNotes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Actions */}
            {user?.role === 'Management' && !review && (
              <Card>
                <CardHeader>
                  <CardTitle>Review Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    className="w-full" 
                    onClick={() => navigate(`/submit`)}
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Review Submission
                  </Button>
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => navigate(`/challenge/${challengeId}`)}
                  >
                    <FileText className="w-4 h-4 mr-2" />
                    View Challenge
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}
