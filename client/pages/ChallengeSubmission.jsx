import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ArrowLeft, Upload, ExternalLink, Code, Globe, FileText, CheckCircle, Trophy, X } from 'lucide-react';
import { toast } from '@/hooks/use-toast.js';
import Layout from '@/components/Layout.jsx';
import { useChallenges } from '@/contexts/ChallengesContext.jsx';
import { useSubmission } from '@/contexts/SubmissionContext.jsx';
import { useAuth } from '@/contexts/AuthContext.jsx';

const submissionSchema = z.object({
  description: z.string().min(50, 'Description must be at least 50 characters'),
  techStack: z.string().min(1, 'Enter at least one technology'),
  sourceCodeUrl: z.string().url('Please enter a valid URL'),
  hostedAppUrl: z.string().url('Please enter a valid URL').optional().or(z.literal('')),
  additionalNotes: z.string().optional()
});

export default function ChallengeSubmission() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getChallenge } = useChallenges();
  const { submitSolution } = useSubmission();
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [submissionData, setSubmissionData] = useState(null);

  const challenge = getChallenge(id || '');

  const form = useForm({
    resolver: zodResolver(submissionSchema),
    defaultValues: {
      description: '',
      techStack: '',
      sourceCodeUrl: '',
      hostedAppUrl: '',
      additionalNotes: ''
    }
  });

  const onSubmit = async (data) => {
    // Store submission data and show confirmation dialog
    setSubmissionData(data);
    setShowConfirmDialog(true);
  };

  const handleFinalSubmission = async () => {
    if (!submissionData || !challenge || !user?.username) return;

    setIsSubmitting(true);

    try {
      console.log('Submission data:', { ...submissionData, files: selectedFiles });

      // Submit solution using the API service
      const success = await submitSolution(challenge.id, {
        shortDescription: submissionData.description,
        description: submissionData.description,
        technologies: submissionData.techStack.split(',').map(tech => tech.trim()).filter(tech => tech),
        sourceCodeUrl: submissionData.sourceCodeUrl,
        hostedAppUrl: submissionData.hostedAppUrl || '',
        additionalNotes: submissionData.additionalNotes || '',
        files: selectedFiles.map(file => file.name)
      });

      if (success) {
        // Show success notification
        toast({
          title: "Solution Submitted Successfully!",
          description: "Your submission has been sent to the review panel.",
          duration: 3000,
        });

        // Navigate back to dashboard
        navigate('/');
      }
    } catch (error) {
      console.error('Error submitting solution:', error);
      toast({
        title: "Submission Failed",
        description: "Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
      setShowConfirmDialog(false);
    }
  };

  const handleFileChange = (event) => {
    const files = Array.from(event.target.files);
    setSelectedFiles(files);
  };

  const removeFile = (index) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  if (!challenge) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading challenge...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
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
              <h1 className="text-3xl font-bold text-gray-900">Submit Solution</h1>
              <p className="text-gray-600 mt-1">Challenge: {challenge.title}</p>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Submission Form */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Upload className="w-5 h-5" />
                  <span>Solution Details</span>
                </CardTitle>
                <CardDescription>
                  Provide detailed information about your solution implementation
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    {/* Description */}
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Solution Description</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Describe your solution in detail (minimum 50 characters)..."
                              className="min-h-[120px]"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Explain how you implemented the challenge requirements
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Tech Stack */}
                    <FormField
                      control={form.control}
                      name="techStack"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Technologies Used</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="React, TypeScript, Node.js, etc."
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            List the technologies, frameworks, and libraries you used
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Source Code URL */}
                    <FormField
                      control={form.control}
                      name="sourceCodeUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Source Code Repository</FormLabel>
                          <FormControl>
                            <div className="flex space-x-2">
                              <Input
                                placeholder="https://github.com/username/repository"
                                {...field}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => window.open(field.value, '_blank')}
                                disabled={!field.value}
                              >
                                <ExternalLink className="w-4 h-4" />
                              </Button>
                            </div>
                          </FormControl>
                          <FormDescription>
                            Link to your source code repository (GitHub, GitLab, etc.)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Hosted App URL */}
                    <FormField
                      control={form.control}
                      name="hostedAppUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Live Application URL (Optional)</FormLabel>
                          <FormControl>
                            <div className="flex space-x-2">
                              <Input
                                placeholder="https://your-app.vercel.app"
                                {...field}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => window.open(field.value, '_blank')}
                                disabled={!field.value}
                              >
                                <Globe className="w-4 h-4" />
                              </Button>
                            </div>
                          </FormControl>
                          <FormDescription>
                            Link to your deployed application (if applicable)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Additional Notes */}
                    <FormField
                      control={form.control}
                      name="additionalNotes"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Additional Notes (Optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Any additional information, setup instructions, or notes..."
                              className="min-h-[100px]"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Include setup instructions, known issues, or any other relevant information
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* File Upload */}
                    <div className="space-y-4">
                      <div>
                        <label className="text-sm font-medium">Attachments (Optional)</label>
                        <p className="text-sm text-gray-500 mt-1">
                          Upload any additional files (documentation, screenshots, etc.)
                        </p>
                      </div>
                      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6">
                        <div className="text-center">
                          <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                          <p className="text-sm text-gray-600 mb-2">
                            Click to upload files or drag and drop
                          </p>
                          <input
                            type="file"
                            multiple
                            onChange={handleFileChange}
                            className="hidden"
                            id="file-upload"
                          />
                          <label
                            htmlFor="file-upload"
                            className="cursor-pointer inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
                          >
                            Choose Files
                          </label>
                        </div>
                      </div>
                      {selectedFiles.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-sm font-medium">Selected Files:</p>
                          {selectedFiles.map((file, index) => (
                            <div
                              key={index}
                              className="flex items-center justify-between p-2 bg-gray-50 rounded"
                            >
                              <span className="text-sm">{file.name}</span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeFile(index)}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Submit Button */}
                    <div className="flex justify-end space-x-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => navigate(-1)}
                      >
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="flex items-center space-x-2"
                      >
                        <CheckCircle className="w-4 h-4" />
                        <span>Review Submission</span>
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Challenge Info */}
          <div className="space-y-6">
            {/* Challenge Details */}
            <Card>
              <CardHeader>
                <CardTitle>Challenge Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-gray-900">{challenge.title}</h4>
                    <p className="text-sm text-gray-600 mt-1">{challenge.description}</p>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline" className="flex items-center space-x-1">
                      <Trophy className="w-4 h-4" />
                      <span>{challenge.points} points</span>
                    </Badge>
                  </div>
                  <div>
                    <span className="text-sm text-gray-600">Expected Outcome:</span>
                    <p className="text-sm mt-1">{challenge.expectedOutcome}</p>
                  </div>
                  {challenge.tags && challenge.tags.length > 0 && (
                    <div>
                      <span className="text-sm text-gray-600">Technologies:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {challenge.tags.map((tag, index) => (
                          <Badge key={index} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Submission Guidelines */}
            <Card>
              <CardHeader>
                <CardTitle>Submission Guidelines</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 text-sm">
                  <div className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Provide a detailed description of your implementation</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Include all technologies and frameworks used</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Share your source code repository link</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Include a live demo link if applicable</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                    <span>Add any relevant documentation or screenshots</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Confirmation Dialog */}
        <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Confirm Submission</DialogTitle>
              <DialogDescription>
                Please review your submission details before finalizing:
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold">Description:</h4>
                <p className="text-sm text-gray-600">{submissionData?.description}</p>
              </div>
              <div>
                <h4 className="font-semibold">Technologies:</h4>
                <p className="text-sm text-gray-600">{submissionData?.techStack}</p>
              </div>
              <div>
                <h4 className="font-semibold">Source Code:</h4>
                <p className="text-sm text-gray-600">{submissionData?.sourceCodeUrl}</p>
              </div>
              {submissionData?.hostedAppUrl && (
                <div>
                  <h4 className="font-semibold">Live App:</h4>
                  <p className="text-sm text-gray-600">{submissionData.hostedAppUrl}</p>
                </div>
              )}
              {selectedFiles.length > 0 && (
                <div>
                  <h4 className="font-semibold">Attachments:</h4>
                  <ul className="text-sm text-gray-600">
                    {selectedFiles.map((file, index) => (
                      <li key={index}>{file.name}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={() => setShowConfirmDialog(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleFinalSubmission}
                disabled={isSubmitting}
                className="flex items-center space-x-2"
              >
                {isSubmitting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Submit Solution</span>
                  </>
                )}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
