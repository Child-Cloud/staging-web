import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Cell, Tooltip } from "recharts";

interface StudentEnrollmentData {
  month: string;
  students: number;
  color: string;
}

interface ActiveStudentsChartProps {
  userRole: string;
  schoolId?: string;
}

export function ActiveStudentsChart({ userRole, schoolId }: ActiveStudentsChartProps) {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);

  // Custom tooltip component
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      const studentCount = data.value;
      const studentText = studentCount === 1 ? 'active student' : 'active students';
      
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          <p className="text-sm font-medium text-gray-900">
            {label} {selectedYear} - {studentCount} {studentText}
          </p>
        </div>
      );
    }
    return null;
  };
  
  // Generate year options (current year and 5 years back)
  const yearOptions = Array.from({ length: 6 }, (_, i) => currentYear - i);

  const { data: enrollmentData = [], isLoading } = useQuery<StudentEnrollmentData[]>({
    queryKey: ["/api/dashboard/student-enrollment", selectedYear, schoolId],
    queryFn: async () => {
      const url = schoolId 
        ? `/api/dashboard/student-enrollment/${selectedYear}?schoolId=${schoolId}`
        : `/api/dashboard/student-enrollment/${selectedYear}`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch enrollment data: ${response.status}`);
      }
      return parseJsonSafe(response);
    },
    retry: false,
    refetchInterval: 30000, // Refresh every 30 seconds to pick up changes
  });

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Active Students for {selectedYear}</CardTitle>
            <div className="w-24 h-8 bg-gray-300 rounded animate-pulse"></div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-64 bg-gray-200 rounded animate-pulse"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Active Students for {selectedYear}</CardTitle>
          <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {yearOptions.map((year) => (
                <SelectItem key={year} value={year.toString()}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-64 sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={enrollmentData} 
              margin={{ top: 20, right: 10, left: 10, bottom: 30 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="month" 
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10 }}
                interval={0}
                angle={-45}
                textAnchor="end"
                height={60}
              />
              <YAxis 
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10 }}
                domain={[0, 'dataMax + 50']}
                width={40}
              />
              <Tooltip content={<CustomTooltip />} />
              <Bar 
                dataKey="students" 
                radius={[2, 2, 0, 0]}
              >
                {enrollmentData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        {enrollmentData.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <div className="text-sm">No enrollment data available for {selectedYear}</div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}