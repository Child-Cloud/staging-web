import { parseJsonSafe } from "@/lib/http";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  FileText, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  Download,
  TrendingUp
} from "lucide-react";

interface HomeworkStats {
  totalAssignments: number;
  totalSubmissions: number;
  pendingGrading: number;
  avgGrade: number;
  overdueAssignments: number;
}

interface HomeworkAssignment {
  id: string;
  title: string;
  subject: string;
  dueDate: string;
  submittedCount: number;
  totalRecipients: number;
  teacherName: string;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export default function HomeworkDashboard() {
  // Fetch homework stats
  const { data: stats, isLoading: statsLoading } = useQuery<HomeworkStats>({
    queryKey: ["/api/homework/stats"],
  });

  // Fetch homework assignments for charts
  const { data: assignments, isLoading: assignmentsLoading } = useQuery<HomeworkAssignment[]>({
    queryKey: ["/api/homework/assignments"],
  });

  if (statsLoading || assignmentsLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-64 bg-gray-200 dark:bg-gray-800 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Prepare data for charts
  const subjectData = assignments?.reduce((acc: any[], assignment) => {
    const existing = acc.find(item => item.subject === assignment.subject);
    if (existing) {
      existing.count += 1;
      existing.submissions += assignment.submittedCount;
      existing.total += assignment.totalRecipients;
    } else {
      acc.push({
        subject: assignment.subject,
        count: 1,
        submissions: assignment.submittedCount,
        total: assignment.totalRecipients,
        completionRate: assignment.totalRecipients > 0 
          ? ((assignment.submittedCount / assignment.totalRecipients) * 100).toFixed(1)
          : 0
      });
    }
    return acc;
  }, []) || [];

  // Submission status pie chart data
  const submissionStatusData = [
    { name: 'Submitted', value: stats?.totalSubmissions || 0, color: '#00C49F' },
    { name: 'Pending Grading', value: stats?.pendingGrading || 0, color: '#FFBB28' },
    { name: 'Overdue', value: stats?.overdueAssignments || 0, color: '#FF8042' },
  ];

  // Recent activity data
  const recentAssignments = assignments?.slice(0, 5).map(assignment => ({
    ...assignment,
    completionRate: assignment.totalRecipients > 0 
      ? ((assignment.submittedCount / assignment.totalRecipients) * 100)
      : 0
  })) || [];

  const handleExportReport = (type: string) => {
    // In a real implementation, this would generate and download a report
    console.log(`Exporting ${type} report...`);
  };

  return (
    <div className="space-y-6">
      {/* Header with Export Options */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Homework Dashboard</h2>
          <p className="text-gray-600 dark:text-gray-400">
            Analytics and insights for homework management
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => handleExportReport('summary')}
            data-testid="button-export-summary"
          >
            <Download className="h-4 w-4 mr-2" />
            Export Summary
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => handleExportReport('detailed')}
            data-testid="button-export-detailed"
          >
            <Download className="h-4 w-4 mr-2" />
            Detailed Report
          </Button>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Assignments by Subject */}
        <Card>
          <CardHeader>
            <CardTitle>Assignments by Subject</CardTitle>
            <CardDescription>Distribution of assignments across subjects</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="subject" 
                    tick={{ fontSize: 12 }}
                    angle={-45}
                    textAnchor="end"
                    height={60}
                  />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0088FE" name="Assignments" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Submission Status */}
        <Card>
          <CardHeader>
            <CardTitle>Submission Status</CardTitle>
            <CardDescription>Overall submission status breakdown</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={submissionStatusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {submissionStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Subject Completion Rates */}
      <Card>
        <CardHeader>
          <CardTitle>Subject Completion Rates</CardTitle>
          <CardDescription>Submission completion rates by subject</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="subject"
                  tick={{ fontSize: 12 }}
                  angle={-45}
                  textAnchor="end"
                  height={60}
                />
                <YAxis />
                <Tooltip 
                  formatter={(value, name) => [`${value}%`, 'Completion Rate']}
                />
                <Bar dataKey="completionRate" fill="#00C49F" name="Completion Rate %" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Recent Assignments Performance */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Assignments Performance</CardTitle>
          <CardDescription>Latest assignments and their submission rates</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentAssignments.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No recent assignments found</p>
              </div>
            ) : (
              recentAssignments.map(assignment => (
                <div 
                  key={assignment.id}
                  className="flex items-center justify-between p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h4 className="font-medium text-gray-900 dark:text-white">
                        {assignment.title}
                      </h4>
                      <Badge variant="outline">{assignment.subject}</Badge>
                      {assignment.completionRate === 100 ? (
                        <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Complete
                        </Badge>
                      ) : new Date(assignment.dueDate) < new Date() ? (
                        <Badge variant="destructive">
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          Overdue
                        </Badge>
                      ) : (
                        <Badge variant="outline">
                          <Clock className="h-3 w-3 mr-1" />
                          Active
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                      <span>Due: {format(new Date(assignment.dueDate), "MMM d, yyyy")}</span>
                      <span>•</span>
                      <span>{assignment.teacherName}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-lg font-semibold text-gray-900 dark:text-white">
                        {assignment.completionRate.toFixed(0)}%
                      </div>
                      <div className="text-sm text-gray-500">
                        {assignment.submittedCount}/{assignment.totalRecipients} submitted
                      </div>
                    </div>
                    <div className="w-16 h-16">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={[
                              { value: assignment.completionRate, fill: '#00C49F' },
                              { value: 100 - assignment.completionRate, fill: '#E5E7EB' }
                            ]}
                            cx="50%"
                            cy="50%"
                            innerRadius={20}
                            outerRadius={30}
                            startAngle={90}
                            endAngle={450}
                            dataKey="value"
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* Performance Insights */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Performance Insights
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-400">Average Grade</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {stats.avgGrade.toFixed(1)}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-400">Completion Rate</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {stats.totalAssignments > 0 
                    ? ((stats.totalSubmissions / (stats.totalAssignments * 25)) * 100).toFixed(1) 
                    : 0}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-400">On-Time Submissions</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {stats.totalSubmissions - stats.overdueAssignments} / {stats.totalSubmissions}
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recommendations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {stats.pendingGrading > 5 && (
                <div className="p-3 bg-orange-50 dark:bg-orange-900/20 rounded-lg">
                  <p className="text-sm text-orange-800 dark:text-orange-200">
                    <AlertTriangle className="h-4 w-4 inline mr-2" />
                    You have {stats.pendingGrading} submissions pending grading
                  </p>
                </div>
              )}
              {stats.overdueAssignments > 0 && (
                <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
                  <p className="text-sm text-red-800 dark:text-red-200">
                    <AlertTriangle className="h-4 w-4 inline mr-2" />
                    {stats.overdueAssignments} assignments are overdue
                  </p>
                </div>
              )}
              {stats.avgGrade >= 80 && (
                <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <p className="text-sm text-green-800 dark:text-green-200">
                    <CheckCircle className="h-4 w-4 inline mr-2" />
                    Great work! Average grade is above 80%
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}