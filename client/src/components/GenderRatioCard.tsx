import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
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
    const currentUrl = new URL(window.location.href);
    const searchParams = new URLSearchParams(currentUrl.search);
    searchParams.set('classroom', className);
    setLocation(`/students?${searchParams.toString()}`);
  };

  // Helper function to format count display
  const formatCountDisplay = (count: number, percentage: number) => {
    if (count === 0) {
      return { count: '—', percentage: '—' };
    }
    return { count: count.toString(), percentage: `${percentage}%` };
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
    <TooltipProvider>
      <Card>
        <CardHeader>
          <div className="space-y-3">
            <CardTitle>Gender Ratio</CardTitle>
            {/* Legend - mobile responsive */}
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 rounded-full bg-[var(--gender-boys-color)]" />
                <span>Boys</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 rounded-full bg-[var(--gender-girls-color)]" />
                <span>Girls</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 rounded-full bg-[var(--gender-other-color)]" />
                <span className="hidden sm:inline">Other/Undisclosed</span>
                <span className="sm:hidden">Other</span>
              </div>
            </div>
          </div>
        </CardHeader>
      <CardContent>
        <div className="space-y-1">
          {/* Header Row - responsive */}
          <div className="hidden sm:grid grid-cols-12 gap-2 text-xs font-medium text-gray-600 uppercase tracking-wide pb-2 border-b border-gray-200">
            <div className="col-span-4">Grade</div>
            <div className="col-span-2 text-right">Boys</div>
            <div className="col-span-2 text-right">Girls</div>
            <div className="col-span-2 text-right">Other</div>
            <div className="col-span-2 text-right">Total</div>
          </div>
          
          {/* Mobile Header */}
          <div className="sm:hidden grid grid-cols-5 gap-1 text-xs font-medium text-gray-600 uppercase tracking-wide pb-2 border-b border-gray-200">
            <div className="col-span-2">Grade</div>
            <div className="text-center">B</div>
            <div className="text-center">G</div>
            <div className="text-center">O</div>
          </div>

          {/* Classroom Rows - Desktop */}
          <div className="hidden sm:block">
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
                <div className="col-span-2 text-right">
                  <Tooltip>
                    <TooltipTrigger>
                      <div className="text-[var(--gender-boys-color)] font-semibold">
                        {formatCountDisplay(classroom.boys, classroom.boysPercentage).count}
                      </div>
                      <div className="text-xs text-gray-500">
                        {formatCountDisplay(classroom.boys, classroom.boysPercentage).percentage}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Boys: {classroom.boys} ({classroom.boysPercentage}%)</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                
                {/* Girls Count */}
                <div className="col-span-2 text-right">
                  <Tooltip>
                    <TooltipTrigger>
                      <div className="text-[var(--gender-girls-color)] font-semibold">
                        {formatCountDisplay(classroom.girls, classroom.girlsPercentage).count}
                      </div>
                      <div className="text-xs text-gray-500">
                        {formatCountDisplay(classroom.girls, classroom.girlsPercentage).percentage}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Girls: {classroom.girls} ({classroom.girlsPercentage}%)</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                
                {/* Other Count */}
                <div className="col-span-2 text-right">
                  <Tooltip>
                    <TooltipTrigger>
                      <div className="text-[var(--gender-other-color)] font-semibold">
                        {formatCountDisplay(classroom.other, classroom.otherPercentage).count}
                      </div>
                      <div className="text-xs text-gray-500">
                        {formatCountDisplay(classroom.other, classroom.otherPercentage).percentage}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Other/Undisclosed: {classroom.other} ({classroom.otherPercentage}%)</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                
                {/* Total Count */}
                <div className="col-span-2 text-right font-semibold text-gray-900">
                  {classroom.total}
                </div>
                
                {/* Visual Bar - Full Width Row */}
                <div className="col-span-12 mt-1">
                  <Tooltip>
                    <TooltipTrigger className="w-full">
                      <div className="w-full bg-gray-200 rounded-full h-1.5 flex overflow-hidden">
                        {classroom.total > 0 && (
                          <>
                            <div 
                              className="bg-[var(--gender-boys-color)]" 
                              style={{ width: `${classroom.boysPercentage}%` }}
                            ></div>
                            <div 
                              className="bg-[var(--gender-girls-color)]" 
                              style={{ width: `${classroom.girlsPercentage}%` }}
                            ></div>
                            <div 
                              className="bg-[var(--gender-other-color)]" 
                              style={{ width: `${classroom.otherPercentage}%` }}
                            ></div>
                          </>
                        )}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <div className="space-y-1">
                        <p>Boys: {classroom.boys} ({classroom.boysPercentage}%)</p>
                        <p>Girls: {classroom.girls} ({classroom.girlsPercentage}%)</p>
                        <p>Other/Undisclosed: {classroom.other} ({classroom.otherPercentage}%)</p>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </div>
              </div>
            ))}
          </div>
          
          {/* Classroom Rows - Mobile */}
          <div className="sm:hidden space-y-3">
            {genderData.map((classroom) => (
              <div 
                key={classroom.className}
                className="bg-gray-50 rounded-lg p-3 cursor-pointer hover:bg-gray-100 transition-colors"
                onClick={() => handleClassroomClick(classroom.className)}
              >
                {/* Class name and total */}
                <div className="flex justify-between items-center mb-2">
                  <div className="font-medium text-gray-900">{classroom.className}</div>
                  <div className="text-sm font-semibold text-gray-900">Total: {classroom.total}</div>
                </div>
                
                {/* Numbers row */}
                <div className="grid grid-cols-3 gap-2 mb-2 text-center text-sm">
                  <Tooltip>
                    <TooltipTrigger>
                      <div className="text-[var(--gender-boys-color)] font-semibold">
                        {formatCountDisplay(classroom.boys, classroom.boysPercentage).count}
                      </div>
                      <div className="text-xs text-gray-500">
                        {formatCountDisplay(classroom.boys, classroom.boysPercentage).percentage}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Boys: {classroom.boys} ({classroom.boysPercentage}%)</p>
                    </TooltipContent>
                  </Tooltip>
                  
                  <Tooltip>
                    <TooltipTrigger>
                      <div className="text-[var(--gender-girls-color)] font-semibold">
                        {formatCountDisplay(classroom.girls, classroom.girlsPercentage).count}
                      </div>
                      <div className="text-xs text-gray-500">
                        {formatCountDisplay(classroom.girls, classroom.girlsPercentage).percentage}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Girls: {classroom.girls} ({classroom.girlsPercentage}%)</p>
                    </TooltipContent>
                  </Tooltip>
                  
                  <Tooltip>
                    <TooltipTrigger>
                      <div className="text-[var(--gender-other-color)] font-semibold">
                        {formatCountDisplay(classroom.other, classroom.otherPercentage).count}
                      </div>
                      <div className="text-xs text-gray-500">
                        {formatCountDisplay(classroom.other, classroom.otherPercentage).percentage}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Other/Undisclosed: {classroom.other} ({classroom.otherPercentage}%)</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                
                {/* Visual Bar */}
                <Tooltip>
                  <TooltipTrigger className="w-full">
                    <div className="w-full bg-gray-200 rounded-full h-2 flex overflow-hidden">
                      {classroom.total > 0 && (
                        <>
                          <div 
                            className="bg-[var(--gender-boys-color)]" 
                            style={{ width: `${classroom.boysPercentage}%` }}
                          ></div>
                          <div 
                            className="bg-[var(--gender-girls-color)]" 
                            style={{ width: `${classroom.girlsPercentage}%` }}
                          ></div>
                          <div 
                            className="bg-[var(--gender-other-color)]" 
                            style={{ width: `${classroom.otherPercentage}%` }}
                          ></div>
                        </>
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <div className="space-y-1">
                      <p>Boys: {classroom.boys} ({classroom.boysPercentage}%)</p>
                      <p>Girls: {classroom.girls} ({classroom.girlsPercentage}%)</p>
                      <p>Other/Undisclosed: {classroom.other} ({classroom.otherPercentage}%)</p>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </div>
            ))}
          </div>

          {/* Totals Row - Desktop */}
          {genderData.length > 0 && (
            <div className="hidden sm:grid grid-cols-12 gap-2 pt-3 mt-3 border-t border-gray-300 bg-gray-50 rounded-lg p-3">
              {/* School Total Label */}
              <div className="col-span-4 font-bold text-gray-900">
                School Total
              </div>
              
              {/* Boys Total */}
              <div className="col-span-2 text-right">
                <Tooltip>
                  <TooltipTrigger>
                    <div className="text-[var(--gender-boys-color)] font-bold">{schoolTotals.boys}</div>
                    <div className="text-xs text-gray-600">{schoolBoysPercentage}%</div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Total Boys: {schoolTotals.boys} ({schoolBoysPercentage}%)</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              
              {/* Girls Total */}
              <div className="col-span-2 text-right">
                <Tooltip>
                  <TooltipTrigger>
                    <div className="text-[var(--gender-girls-color)] font-bold">{schoolTotals.girls}</div>
                    <div className="text-xs text-gray-600">{schoolGirlsPercentage}%</div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Total Girls: {schoolTotals.girls} ({schoolGirlsPercentage}%)</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              
              {/* Other Total */}
              <div className="col-span-2 text-right">
                <Tooltip>
                  <TooltipTrigger>
                    <div className="text-[var(--gender-other-color)] font-bold">{schoolTotals.other}</div>
                    <div className="text-xs text-gray-600">{schoolOtherPercentage}%</div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Total Other/Undisclosed: {schoolTotals.other} ({schoolOtherPercentage}%)</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              
              {/* Total Count */}
              <div className="col-span-2 text-right font-bold text-gray-900 text-lg">
                {schoolTotals.total}
              </div>
              
              {/* School Total Visual Bar */}
              <div className="col-span-12 mt-2">
                <Tooltip>
                  <TooltipTrigger className="w-full">
                    <div className="w-full bg-gray-300 rounded-full h-2 flex overflow-hidden">
                      {schoolTotals.total > 0 && (
                        <>
                          <div 
                            className="bg-[var(--gender-boys-color)]" 
                            style={{ width: `${schoolBoysPercentage}%` }}
                          ></div>
                          <div 
                            className="bg-[var(--gender-girls-color)]" 
                            style={{ width: `${schoolGirlsPercentage}%` }}
                          ></div>
                          <div 
                            className="bg-[var(--gender-other-color)]" 
                            style={{ width: `${schoolOtherPercentage}%` }}
                          ></div>
                        </>
                      )}
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <div className="space-y-1">
                      <p>School Total Boys: {schoolTotals.boys} ({schoolBoysPercentage}%)</p>
                      <p>School Total Girls: {schoolTotals.girls} ({schoolGirlsPercentage}%)</p>
                      <p>School Total Other/Undisclosed: {schoolTotals.other} ({schoolOtherPercentage}%)</p>
                    </div>
                  </TooltipContent>
                </Tooltip>
              </div>
            </div>
          )}
          
          {/* Totals Row - Mobile */}
          {genderData.length > 0 && (
            <div className="sm:hidden mt-3 pt-3 border-t border-gray-300 bg-blue-50 rounded-lg p-3">
              {/* School Total Header */}
              <div className="flex justify-between items-center mb-2">
                <div className="font-bold text-gray-900">School Total</div>
                <div className="text-lg font-bold text-gray-900">{schoolTotals.total}</div>
              </div>
              
              {/* Numbers row */}
              <div className="grid grid-cols-3 gap-2 mb-2 text-center">
                <Tooltip>
                  <TooltipTrigger>
                    <div className="text-[var(--gender-boys-color)] font-bold">{schoolTotals.boys}</div>
                    <div className="text-xs text-gray-600">{schoolBoysPercentage}%</div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Total Boys: {schoolTotals.boys} ({schoolBoysPercentage}%)</p>
                  </TooltipContent>
                </Tooltip>
                
                <Tooltip>
                  <TooltipTrigger>
                    <div className="text-[var(--gender-girls-color)] font-bold">{schoolTotals.girls}</div>
                    <div className="text-xs text-gray-600">{schoolGirlsPercentage}%</div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Total Girls: {schoolTotals.girls} ({schoolGirlsPercentage}%)</p>
                  </TooltipContent>
                </Tooltip>
                
                <Tooltip>
                  <TooltipTrigger>
                    <div className="text-[var(--gender-other-color)] font-bold">{schoolTotals.other}</div>
                    <div className="text-xs text-gray-600">{schoolOtherPercentage}%</div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Total Other/Undisclosed: {schoolTotals.other} ({schoolOtherPercentage}%)</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              
              {/* School Total Visual Bar */}
              <Tooltip>
                <TooltipTrigger className="w-full">
                  <div className="w-full bg-gray-300 rounded-full h-2.5 flex overflow-hidden">
                    {schoolTotals.total > 0 && (
                      <>
                        <div 
                          className="bg-[var(--gender-boys-color)]" 
                          style={{ width: `${schoolBoysPercentage}%` }}
                        ></div>
                        <div 
                          className="bg-[var(--gender-girls-color)]" 
                          style={{ width: `${schoolGirlsPercentage}%` }}
                        ></div>
                        <div 
                          className="bg-[var(--gender-other-color)]" 
                          style={{ width: `${schoolOtherPercentage}%` }}
                        ></div>
                      </>
                    )}
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <div className="space-y-1">
                    <p>School Total Boys: {schoolTotals.boys} ({schoolBoysPercentage}%)</p>
                    <p>School Total Girls: {schoolTotals.girls} ({schoolGirlsPercentage}%)</p>
                    <p>School Total Other/Undisclosed: {schoolTotals.other} ({schoolOtherPercentage}%)</p>
                  </div>
                </TooltipContent>
              </Tooltip>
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
    </TooltipProvider>
  );
}