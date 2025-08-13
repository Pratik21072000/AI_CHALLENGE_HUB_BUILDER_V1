import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Settings, RefreshCw, Save } from 'lucide-react';
import { toast } from '@/hooks/use-toast.js';
import { useAuth } from '@/contexts/AuthContext.jsx';
import { Navigate } from 'react-router-dom';
import Layout from '@/components/Layout.jsx';

const DEFAULT_CONFIG = {
  challengeBasePoints: 500,
  missedDeadlinePenalty: 50
};

export default function ScoringConfig() {
  const { hasAccess } = useAuth();
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Redirect if user doesn't have management access
  if (!hasAccess('Management')) {
    return <Navigate to="/" replace />;
  }

  // Load scoring configuration on component mount
  useEffect(() => {
    loadScoringConfig();
  }, []);

  const loadScoringConfig = async () => {
    setIsLoading(true);
    try {
      // Load from localStorage for now (can be updated to use API later)
      const savedConfig = localStorage.getItem('challengeHub_scoringConfig');
      if (savedConfig) {
        const loadedConfig = JSON.parse(savedConfig);
        setConfig(loadedConfig);
      } else {
        setConfig(DEFAULT_CONFIG);
      }
    } catch (error) {
      console.error('Error loading scoring config:', error);
      toast({
        title: "Error Loading Configuration",
        description: "Failed to load scoring configuration. Using default values.",
        variant: "destructive"
      });
      setConfig(DEFAULT_CONFIG);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field, value) => {
    const numericValue = parseInt(value) || 0;
    setConfig(prev => ({
      ...prev,
      [field]: numericValue
    }));
  };

  const handleResetToDefaults = () => {
    setConfig(DEFAULT_CONFIG);
    toast({
      title: "Reset to Defaults",
      description: "Configuration values have been reset to default values.",
    });
  };

  const handleSaveConfiguration = async () => {
    setIsSaving(true);
    try {
      // Validate input values
      if (config.challengeBasePoints <= 0) {
        throw new Error('Challenge Base Points must be greater than 0');
      }
      if (config.missedDeadlinePenalty < 0) {
        throw new Error('Missed Deadline Penalty cannot be negative');
      }

      // Save configuration to localStorage (can be updated to use API later)
      localStorage.setItem('challengeHub_scoringConfig', JSON.stringify(config));

      toast({
        title: "✅ Configuration Saved",
        description: "Scoring configuration updated successfully.",
      });

      // Trigger custom event for other components to refresh
      window.dispatchEvent(new CustomEvent('challengeHub:scoringConfigUpdated'));
    } catch (error) {
      console.error('Error saving scoring config:', error);
      toast({
        title: "❌ Error Saving Configuration",
        description: error.message || "Failed to save scoring configuration.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-center min-h-[400px]">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading configuration...</p>
            </div>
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
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Scoring Configuration</h1>
            <p className="text-gray-600 mt-1">
              Configure challenge scoring and penalty settings
            </p>
          </div>
        </div>

        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Settings className="w-5 h-5" />
                <span>Scoring Settings</span>
              </CardTitle>
              <CardDescription>
                Adjust the base points for challenges and penalty for missed deadlines
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Challenge Base Points */}
              <div className="space-y-2">
                <Label htmlFor="challengeBasePoints">Challenge Base Points</Label>
                <Input
                  id="challengeBasePoints"
                  type="number"
                  min="1"
                  value={config.challengeBasePoints}
                  onChange={(e) => handleInputChange('challengeBasePoints', e.target.value)}
                  placeholder="500"
                />
                <p className="text-sm text-gray-500">
                  Base points awarded for completing a challenge successfully
                </p>
              </div>

              {/* Missed Deadline Penalty */}
              <div className="space-y-2">
                <Label htmlFor="missedDeadlinePenalty">Missed Deadline Penalty</Label>
                <Input
                  id="missedDeadlinePenalty"
                  type="number"
                  min="0"
                  value={config.missedDeadlinePenalty}
                  onChange={(e) => handleInputChange('missedDeadlinePenalty', e.target.value)}
                  placeholder="50"
                />
                <p className="text-sm text-gray-500">
                  Points deducted for submitting after the deadline
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={handleResetToDefaults}
                  className="flex items-center space-x-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Reset to Defaults</span>
                </Button>
                <Button
                  onClick={handleSaveConfiguration}
                  disabled={isSaving}
                  className="flex items-center space-x-2"
                >
                  {isSaving ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Save Configuration</span>
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Information Card */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>How Scoring Works</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Base Points</h4>
                  <p className="text-sm text-gray-600">
                    Every challenge has a base point value. When a submission is approved, 
                    the user receives these base points.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Deadline Penalty</h4>
                  <p className="text-sm text-gray-600">
                    If a submission is made after the challenge deadline, 
                    the penalty points are deducted from the final score.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Final Score</h4>
                  <p className="text-sm text-gray-600">
                    Final score = Base Points - Deadline Penalty (if applicable)
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Minimum Score</h4>
                  <p className="text-sm text-gray-600">
                    The minimum score a user can receive is 0 points, 
                    even if penalties exceed the base points.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
