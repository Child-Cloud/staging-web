import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useLocation } from "wouter";

interface GenderData {
  className: string;
  boys: number;
  girls: number;
  other: number;
  total: number;
  boysPercentage: number;
  girlsPercentage: number;
  otherPercentage: number;
}

interface GenderRatioCardProps {
  userRole: string;
  schoolId?: string;
}

export function GenderRatioCard({ userRole, schoolId }: GenderRatioCardProps) {
  const [, setLocation] = useLocation();

  const { data: genderData = [], isLoading } = useQuery<GenderData[]>({
    queryKey: ["/api/dashboard/gender-ratio", schoolId],
    queryFn: async () => {
      const url = schoolId 
        ? `/api/dashboard/gender-ratio?schoolId=${schoolId}`
        : `/api/dashboard/gender-ratio`;
      
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch gender data: ${response.status}`);
      }
      return response.json();
    },
    retry: false,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  // Calculate totals for the school
  const schoolTotals = genderData.reduce(
    (acc, classroom) => ({
      boys: acc.boys + classroom.boys,
      girls: acc.girls + classroom.girls,
      other: acc.other + classroom.other,
      total: acc.total + classroom.total,
    }),
    { boys: 0, girls: 0, other: 0, total: 0 }
  );

  const schoolBoysPercentage = schoolTotals.total > 0 ? Math.round((schoolTotals.boys / schoolTotals.total) * 100) : 0;
  const schoolGirlsPercentage = schoolTotals.total > 0 ? Math.round((schoolTotals.girls / schoolTotals.total) * 100) : 0;
  const schoolOtherPercentage = schoolTotals.total > 0 ? Math.round((schoolTotals.other / schoolTotals.total) * 100) : 0;

  const handleClassroomClick = (className: string) => {
    // Navigate to students page with classroom filter
    setLocation(`/students?classroom=${encodeURIComponent(className)}`);
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Gender Ratio</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4">
                <div className="w-20 h-4 bg-gray-300 rounded animate-pulse"></div>
                <div className="w-8 h-4 bg-gray-300 rounded animate-pulse"></div>
                <div className="w-8 h-4 bg-gray-300 rounded animate-pulse"></div>
                <div className="w-8 h-4 bg-gray-300 rounded animate-pulse"></div>
                <div className="flex-1 h-2 bg-gray-300 rounded animate-pulse"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Gender Ratio</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-1">
          {/* Header Row */}
          <div className="grid grid-cols-12 gap-2 text-xs font-medium text-gray-600 uppercase tracking-wide pb-2 border-b border-gray-200">
            <div className="col-span-4">Grade</div>
            <div className="col-span-2 text-center">Boys</div>
            <div className="col-span-2 text-center">Girls</div>
            <div className="col-span-2 text-center">Other</div>
            <div className="col-span-2 text-right">Total</div>
          </div>

          {/* Classroom Rows */}
          {genderData.map((classroom) => (
            <div 
              key={classroom.className}
              className="grid grid-cols-12 gap-2 py-3 hover:bg-gray-50 cursor-pointer rounded-lg transition-colors"
              onClick={() => handleClassroomClick(classroom.className)}
            >
              {/* Classroom Name */}
              <div className="col-span-4 font-medium text-gray-900">
                {classroom.className}
              </div>
              
              {/* Boys Count */}
              <div className="col-span-2 text-center">
                <div className="text-blue-600 font-semibold">{classroom.boys}</div>
                <div className="text-xs text-gray-500">{classroom.boysPercentage}%</div>
              </div>
              
              {/* Girls Count */}
              <div className="col-span-2 text-center">
                <div className="text-pink-600 font-semibold">{classroom.girls}</div>
                <div className="text-xs text-gray-500">{classroom.girlsPercentage}%</div>
              </div>
              
              {/* Other Count */}
              <div className="col-span-2 text-center">
                <div className="text-gray-600 font-semibold">{classroom.other}</div>
                <div className="text-xs text-gray-500">{classroom.otherPercentage}%</div>
              </div>
              
              {/* Total Count */}
              <div className="col-span-2 text-right font-semibold text-gray-900">
                {classroom.total}
              </div>
              
              {/* Visual Bar - Full Width Row */}
              <div className="col-span-12 mt-1">
                <div className="w-full bg-gray-200 rounded-full h-1.5 flex overflow-hidden">
                  {classroom.total > 0 && (
                    <>
                      <div 
                        className="bg-blue-500" 
                        style={{ width: `${classroom.boysPercentage}%` }}
                      ></div>
                      <div 
                        className="bg-pink-500" 
                        style={{ width: `${classroom.girlsPercentage}%` }}
                      ></div>
                      <div 
                        className="bg-gray-500" 
                        style={{ width: `${classroom.otherPercentage}%` }}
                      ></div>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Totals Row */}
          {genderData.length > 0 && (
            <div className="grid grid-cols-12 gap-2 pt-3 mt-3 border-t border-gray-300 bg-gray-50 rounded-lg p-3">
              {/* School Total Label */}
              <div className="col-span-4 font-bold text-gray-900">
                School Total
              </div>
              
              {/* Boys Total */}
              <div className="col-span-2 text-center">
                <div className="text-blue-600 font-bold">{schoolTotals.boys}</div>
                <div className="text-xs text-gray-600">{schoolBoysPercentage}%</div>
              </div>
              
              {/* Girls Total */}
              <div className="col-span-2 text-center">
                <div className="text-pink-600 font-bold">{schoolTotals.girls}</div>
                <div className="text-xs text-gray-600">{schoolGirlsPercentage}%</div>
              </div>
              
              {/* Other Total */}
              <div className="col-span-2 text-center">
                <div className="text-gray-600 font-bold">{schoolTotals.other}</div>
                <div className="text-xs text-gray-600">{schoolOtherPercentage}%</div>
              </div>
              
              {/* Total Count */}
              <div className="col-span-2 text-right font-bold text-gray-900 text-lg">
                {schoolTotals.total}
              </div>
              
              {/* School Total Visual Bar */}
              <div className="col-span-12 mt-2">
                <div className="w-full bg-gray-300 rounded-full h-2 flex overflow-hidden">
                  {schoolTotals.total > 0 && (
                    <>
                      <div 
                        className="bg-blue-600" 
                        style={{ width: `${schoolBoysPercentage}%` }}
                      ></div>
                      <div 
                        className="bg-pink-600" 
                        style={{ width: `${schoolGirlsPercentage}%` }}
                      ></div>
                      <div 
                        className="bg-gray-600" 
                        style={{ width: `${schoolOtherPercentage}%` }}
                      ></div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {genderData.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <div className="text-sm">No student data available</div>
              <div className="text-xs">Gender statistics will appear here once students are enrolled</div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}