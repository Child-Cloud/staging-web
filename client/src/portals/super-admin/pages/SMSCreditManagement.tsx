import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  Plus,
  Smartphone,
  Building2,
  Clock,
  AlertCircle,
  TrendingUp,
} from "lucide-react";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { School, SmsCreditAllocation } from "@shared/schema";

const creditAllocationSchema = z.object({
  schoolId: z.string().min(1, "Please select a school"),
  creditsAllocated: z.coerce.number().min(1, "Credits must be at least 1"),
  expiryDate: z.string().optional(),
  notes: z.string().optional(),
});

type CreditAllocationData = z.infer<typeof creditAllocationSchema>;

interface SchoolCreditSummary {
  schoolId: string;
  schoolName: string;
  totalAllocated: number;
  totalUsed: number;
  totalRemaining: number;
  lastAllocation?: Date;
  isExpiringSoon: boolean;
}

function AllocateCreditsModal({ onSuccess }: { onSuccess: () => void }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();

  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ['/api/schools']
  });

  const form = useForm<CreditAllocationData>({
    resolver: zodResolver(creditAllocationSchema),
    defaultValues: {
      creditsAllocated: 100,
      notes: "",
    },
  });

  const allocateCredits = useMutation({
    mutationFn: async (data: CreditAllocationData) => {
      return await apiRequest("/api/sms-credits/allocate", {
        method: "POST",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: "Credits allocated successfully",
        description: "SMS credits have been allocated to the selected school.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/sms-credits'] });
      queryClient.invalidateQueries({ queryKey: ['/api/sms-credits/allocations'] });
      queryClient.invalidateQueries({ queryKey: ['/api/schools'] });
      form.reset();
      setOpen(false);
      onSuccess();
    },
    onError: (error: any) => {
      toast({
        title: "Failed to allocate credits",
        description: error?.message || "An error occurred while allocating credits.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (data: CreditAllocationData) => {
    allocateCredits.mutate(data);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Allocate Credits
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Allocate SMS Credits</DialogTitle>
          <DialogDescription>
            Allocate SMS credits to a school account for sending messages to parents and staff.
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="schoolId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>School</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a school" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {schools.map((school) => (
                        <SelectItem key={school.id} value={school.id}>
                          {school.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="creditsAllocated"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Credits to Allocate</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      placeholder="100"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Number of SMS credits to allocate (1 credit = 1 SMS message)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="expiryDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Expiry Date (Optional)</FormLabel>
                  <FormControl>
                    <Input
                      type="date"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    When these credits should expire (leave blank for no expiry)
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Additional notes about this allocation..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={allocateCredits.isPending}>
                {allocateCredits.isPending ? "Allocating..." : "Allocate Credits"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function CreditSummaryCards({ summaries }: { summaries: SchoolCreditSummary[] }) {
  const totalAllocated = summaries.reduce((sum, s) => sum + s.totalAllocated, 0);
  const totalUsed = summaries.reduce((sum, s) => sum + s.totalUsed, 0);
  const totalRemaining = summaries.reduce((sum, s) => sum + s.totalRemaining, 0);
  const schoolsWithCredits = summaries.filter(s => s.totalRemaining > 0).length;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Credits Allocated</CardTitle>
          <CreditCard className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalAllocated.toLocaleString()}</div>
          <p className="text-xs text-muted-foreground">
            Across all schools
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Credits Used</CardTitle>
          <Smartphone className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalUsed.toLocaleString()}</div>
          <p className="text-xs text-muted-foreground">
            {totalAllocated > 0 ? `${((totalUsed / totalAllocated) * 100).toFixed(1)}% of allocated` : '0% of allocated'}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Credits Remaining</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalRemaining.toLocaleString()}</div>
          <p className="text-xs text-muted-foreground">
            Available for use
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Active Schools</CardTitle>
          <Building2 className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{schoolsWithCredits}</div>
          <p className="text-xs text-muted-foreground">
            With SMS credits
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function SMSCreditManagement() {
  const { data: allocations = [], isLoading } = useQuery<SmsCreditAllocation[]>({
    queryKey: ['/api/sms-credits/allocations']
  });

  const { data: schools = [] } = useQuery<School[]>({
    queryKey: ['/api/schools']
  });

  // Create summary data
  const schoolSummaries: SchoolCreditSummary[] = schools.map(school => {
    const schoolAllocations = allocations.filter(a => a.schoolId === school.id && a.isActive);
    const totalAllocated = schoolAllocations.reduce((sum, a) => sum + a.creditsAllocated, 0);
    const totalUsed = schoolAllocations.reduce((sum, a) => sum + (a.creditsUsed || 0), 0);
    const totalRemaining = schoolAllocations.reduce((sum, a) => sum + (a.creditsRemaining || 0), 0);
    const lastAllocation = schoolAllocations.length > 0 
      ? new Date(Math.max(...schoolAllocations.map(a => a.allocationDate ? new Date(a.allocationDate).getTime() : 0)))
      : undefined;
    
    // Check if any credits expire within 30 days
    const isExpiringSoon = schoolAllocations.some(a => 
      a.expiryDate && new Date(a.expiryDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    );

    return {
      schoolId: school.id,
      schoolName: school.name,
      totalAllocated,
      totalUsed,
      totalRemaining,
      lastAllocation,
      isExpiringSoon,
    };
  });

  const handleAllocationSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['/api/sms-credits'] });
    queryClient.invalidateQueries({ queryKey: ['/api/sms-credits/allocations'] });
    queryClient.invalidateQueries({ queryKey: ['/api/schools'] });
  };

  if (isLoading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">SMS Credit Management</h1>
          <p className="text-muted-foreground">
            Manage SMS credit allocations for all schools on your platform
          </p>
        </div>
        <AllocateCreditsModal onSuccess={handleAllocationSuccess} />
      </div>

      <CreditSummaryCards summaries={schoolSummaries} />

      {/* School Credit Overview */}
      <Card>
        <CardHeader>
          <CardTitle>School Credit Overview</CardTitle>
          <CardDescription>
            SMS credit status for each school on your platform
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>School</TableHead>
                  <TableHead>Total Allocated</TableHead>
                  <TableHead>Used</TableHead>
                  <TableHead>Remaining</TableHead>
                  <TableHead>Usage Rate</TableHead>
                  <TableHead>Last Allocation</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {schoolSummaries.map((summary) => (
                  <TableRow key={summary.schoolId}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{summary.schoolName}</span>
                      </div>
                    </TableCell>
                    <TableCell>{summary.totalAllocated.toLocaleString()}</TableCell>
                    <TableCell>{summary.totalUsed.toLocaleString()}</TableCell>
                    <TableCell>
                      <span className={summary.totalRemaining < 50 ? "text-amber-600 font-medium" : ""}>
                        {summary.totalRemaining.toLocaleString()}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-blue-600 h-2 rounded-full"
                            style={{
                              width: `${summary.totalAllocated > 0 ? (summary.totalUsed / summary.totalAllocated) * 100 : 0}%`
                            }}
                          />
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {summary.totalAllocated > 0 ? `${((summary.totalUsed / summary.totalAllocated) * 100).toFixed(0)}%` : '0%'}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {summary.lastAllocation 
                        ? format(summary.lastAllocation, "MMM d, yyyy")
                        : "Never"
                      }
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {summary.totalRemaining === 0 && (
                          <Badge variant="destructive">No Credits</Badge>
                        )}
                        {summary.totalRemaining > 0 && summary.totalRemaining < 50 && (
                          <Badge variant="secondary" className="bg-amber-100 text-amber-800 border-amber-200">
                            <AlertCircle className="w-3 h-3 mr-1" />
                            Low Credits
                          </Badge>
                        )}
                        {summary.isExpiringSoon && (
                          <Badge variant="outline" className="text-amber-600 border-amber-200">
                            <Clock className="w-3 h-3 mr-1" />
                            Expiring Soon
                          </Badge>
                        )}
                        {summary.totalRemaining >= 50 && !summary.isExpiringSoon && (
                          <Badge variant="outline" className="text-green-600 border-green-200">
                            Active
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Recent Allocations */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Credit Allocations</CardTitle>
          <CardDescription>
            Latest SMS credit allocations made to schools
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>School</TableHead>
                  <TableHead>Credits Allocated</TableHead>
                  <TableHead>Credits Used</TableHead>
                  <TableHead>Credits Remaining</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allocations
                  .sort((a, b) => {
                    const dateA = a.allocationDate ? new Date(a.allocationDate).getTime() : 0;
                    const dateB = b.allocationDate ? new Date(b.allocationDate).getTime() : 0;
                    return dateB - dateA;
                  })
                  .slice(0, 10)
                  .map((allocation) => {
                    const school = schools.find(s => s.id === allocation.schoolId);
                    return (
                      <TableRow key={allocation.id}>
                        <TableCell className="text-sm">
                          {allocation.allocationDate ? format(new Date(allocation.allocationDate), "MMM d, yyyy") : "Unknown"}
                        </TableCell>
                        <TableCell>
                          <span className="font-medium">{school?.name || 'Unknown School'}</span>
                        </TableCell>
                        <TableCell>{allocation.creditsAllocated.toLocaleString()}</TableCell>
                        <TableCell>{(allocation.creditsUsed || 0).toLocaleString()}</TableCell>
                        <TableCell>
                          <span className={(allocation.creditsRemaining || 0) < 10 ? "text-amber-600 font-medium" : ""}>
                            {(allocation.creditsRemaining || 0).toLocaleString()}
                          </span>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {allocation.expiryDate 
                            ? format(new Date(allocation.expiryDate), "MMM d, yyyy")
                            : "No expiry"
                          }
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-xs truncate">
                          {allocation.notes || "-"}
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}