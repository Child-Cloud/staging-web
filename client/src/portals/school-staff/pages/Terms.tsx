import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Calendar, Edit, Trash2, Clock } from "lucide-react";
import { AddTermModal } from "../components/AddTermModal";
import { EditTermModal } from "../components/EditTermModal";
import { DeleteTermModal } from "../components/DeleteTermModal";
import type { SchoolTerm } from "@shared/schema";

export function Terms() {
  const [selectedYear, setSelectedYear] = useState<string>("");
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTerm, setEditingTerm] = useState<SchoolTerm | null>(null);
  const [deletingTerm, setDeleteingTerm] = useState<SchoolTerm | null>(null);
  
  const queryClient = useQueryClient();

  // Get all academic years for filtering
  const { data: academicYears = [], isLoading: yearsLoading } = useQuery<string[]>({
    queryKey: ["/api/school-terms/academic-years"],
  });

  // Get terms based on selected year
  const { data: terms = [], isLoading: termsLoading } = useQuery<SchoolTerm[]>({
    queryKey: selectedYear && selectedYear !== "all" ? ["/api/school-terms", selectedYear] : ["/api/school-terms"],
    queryFn: selectedYear && selectedYear !== "all"
      ? () => apiRequest(`/api/school-terms?academicYear=${selectedYear}`)
      : () => apiRequest("/api/school-terms"),
  });

  // Group terms by academic year
  const termsByYear = terms.reduce((acc, term) => {
    if (!acc[term.academicYear]) {
      acc[term.academicYear] = [];
    }
    acc[term.academicYear].push(term);
    return acc;
  }, {} as Record<string, SchoolTerm[]>);

  // Get current academic year (most recent)
  const currentYear = academicYears[0] || "";

  // If no year is selected, use current year
  const displayYear = selectedYear || currentYear;

  const handleAddTerm = () => {
    setShowAddModal(true);
  };

  const handleEditTerm = (term: SchoolTerm) => {
    setEditingTerm(term);
  };

  const handleDeleteTerm = (term: SchoolTerm) => {
    setDeleteingTerm(term);
  };

  const formatDateRange = (startDate: string, endDate: string) => {
    return `${format(new Date(startDate), "MMM d")} - ${format(new Date(endDate), "MMM d, yyyy")}`;
  };

  const formatHolidayRange = (startDate: string | null, endDate: string | null) => {
    if (!startDate || !endDate) return null;
    return `${format(new Date(startDate), "MMM d")} - ${format(new Date(endDate), "MMM d")}`;
  };

  const getTermStatusBadge = (term: SchoolTerm) => {
    const now = new Date();
    const startDate = new Date(term.startDate);
    const endDate = new Date(term.endDate);
    
    if (now < startDate) {
      return <Badge variant="secondary" data-testid={`badge-status-${term.id}`}>Upcoming</Badge>;
    } else if (now > endDate) {
      return <Badge variant="outline" data-testid={`badge-status-${term.id}`}>Past</Badge>;
    } else {
      return <Badge variant="default" data-testid={`badge-status-${term.id}`}>Current</Badge>;
    }
  };

  if (yearsLoading || termsLoading) {
    return (
      <div className="p-6">
        <div className="space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4 animate-pulse"></div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded animate-pulse"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" data-testid="terms-page">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold" data-testid="page-title">School Terms</h1>
          <p className="text-muted-foreground" data-testid="page-description">
            Manage academic terms and holiday periods for your school
          </p>
        </div>
        <Button onClick={handleAddTerm} data-testid="button-add-term">
          <Plus className="h-4 w-4 mr-2" />
          Add Term
        </Button>
      </div>

      {/* Year Filter */}
      <div className="flex items-center gap-4">
        <span className="text-sm font-medium">Academic Year:</span>
        <Select value={selectedYear} onValueChange={setSelectedYear}>
          <SelectTrigger className="w-48" data-testid="select-academic-year">
            <SelectValue placeholder="Select academic year" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all" data-testid="select-item-all-years">All Years</SelectItem>
            {academicYears.map((year: string) => (
              <SelectItem key={year} value={year} data-testid={`select-item-year-${year}`}>
                {year}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Terms Display */}
      {selectedYear && selectedYear !== "all" ? (
        // Single year view
        <div className="space-y-4">
          <h2 className="text-xl font-semibold" data-testid={`year-heading-${selectedYear}`}>
            {selectedYear} Academic Year
          </h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {termsByYear[selectedYear]?.map((term: SchoolTerm) => (
              <TermCard
                key={term.id}
                term={term}
                onEdit={handleEditTerm}
                onDelete={handleDeleteTerm}
                formatDateRange={formatDateRange}
                formatHolidayRange={formatHolidayRange}
                getTermStatusBadge={getTermStatusBadge}
              />
            )) || (
              <div className="col-span-full text-center text-muted-foreground py-8" data-testid="no-terms-message">
                No terms found for {selectedYear}
              </div>
            )}
          </div>
        </div>
      ) : (
        // All years view with tabs
        <Tabs value={displayYear} onValueChange={setSelectedYear} className="space-y-4">
          <TabsList data-testid="tabs-academic-years">
            {academicYears.map((year: string) => (
              <TabsTrigger key={year} value={year} data-testid={`tab-year-${year}`}>
                {year}
              </TabsTrigger>
            ))}
          </TabsList>
          
          {academicYears.map((year: string) => (
            <TabsContent key={year} value={year} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {termsByYear[year]?.map((term: SchoolTerm) => (
                  <TermCard
                    key={term.id}
                    term={term}
                    onEdit={handleEditTerm}
                    onDelete={handleDeleteTerm}
                    formatDateRange={formatDateRange}
                    formatHolidayRange={formatHolidayRange}
                    getTermStatusBadge={getTermStatusBadge}
                  />
                )) || (
                  <div className="col-span-full text-center text-muted-foreground py-8" data-testid={`no-terms-message-${year}`}>
                    No terms found for {year}
                  </div>
                )}
              </div>
            </TabsContent>
          ))}
        </Tabs>
      )}

      {/* Modals */}
      <AddTermModal 
        open={showAddModal} 
        onOpenChange={setShowAddModal}
        academicYears={academicYears}
      />
      
      {editingTerm && (
        <EditTermModal
          term={editingTerm}
          open={!!editingTerm}
          onOpenChange={(open: boolean) => !open && setEditingTerm(null)}
          academicYears={academicYears}
        />
      )}
      
      {deletingTerm && (
        <DeleteTermModal
          term={deletingTerm}
          open={!!deletingTerm}
          onOpenChange={(open: boolean) => !open && setDeleteingTerm(null)}
        />
      )}
    </div>
  );
}

// Term Card Component
interface TermCardProps {
  term: SchoolTerm;
  onEdit: (term: SchoolTerm) => void;
  onDelete: (term: SchoolTerm) => void;
  formatDateRange: (start: string, end: string) => string;
  formatHolidayRange: (start: string | null, end: string | null) => string | null;
  getTermStatusBadge: (term: SchoolTerm) => React.ReactNode;
}

function TermCard({ 
  term, 
  onEdit, 
  onDelete, 
  formatDateRange, 
  formatHolidayRange, 
  getTermStatusBadge 
}: TermCardProps) {
  const holidayRange = formatHolidayRange(term.holidayStartDate, term.holidayEndDate);
  
  return (
    <Card className="hover:shadow-md transition-shadow" data-testid={`card-term-${term.id}`}>
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg" data-testid={`text-term-name-${term.id}`}>
              {term.termName}
            </CardTitle>
            <CardDescription data-testid={`text-term-number-${term.id}`}>
              Term {term.termNumber} • {term.academicYear}
            </CardDescription>
          </div>
          {getTermStatusBadge(term)}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2 text-sm">
          <Calendar className="h-4 w-4 text-muted-foreground" />
          <span data-testid={`text-term-dates-${term.id}`}>
            {formatDateRange(term.startDate, term.endDate)}
          </span>
        </div>
        
        {holidayRange && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock className="h-4 w-4" />
            <span data-testid={`text-holiday-dates-${term.id}`}>
              Holiday: {holidayRange}
            </span>
          </div>
        )}
        
        {term.notes && (
          <p className="text-sm text-muted-foreground line-clamp-2" data-testid={`text-term-notes-${term.id}`}>
            {term.notes}
          </p>
        )}
        
        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(term)}
            data-testid={`button-edit-term-${term.id}`}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onDelete(term)}
            data-testid={`button-delete-term-${term.id}`}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}