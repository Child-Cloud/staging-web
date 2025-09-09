import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, User } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type Guardian = {
  id: string;
  forename: string;
  surname: string;
  cellNumber?: string;
  email?: string;
  relationship?: string;
};

type Account = {
  id: string;
  responsibleGuardianId?: string;
};

interface ResponsiblePayerProps {
  studentId: string;
}

export default function ResponsiblePayer({ studentId }: ResponsiblePayerProps) {
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [account, setAccount] = useState<Account | null>(null);
  const [selectedGuardianId, setSelectedGuardianId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  // Load guardians and account data
  useEffect(() => {
    if (studentId) {
      loadData();
    }
  }, [studentId]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // Load guardians (parents) for this student
      const guardiansResponse = await fetch(`/api/students/${studentId}/guardians`);
      if (guardiansResponse.ok) {
        const guardiansData = await guardiansResponse.json();
        setGuardians(guardiansData);
      }

      // Load or create account for this student
      const accountResponse = await fetch(`/api/students/${studentId}/account`);
      if (accountResponse.ok) {
        const accountData = await accountResponse.json();
        setAccount(accountData);
        setSelectedGuardianId(accountData.responsibleGuardianId || "");
      }
    } catch (error) {
      console.error("Error loading TPN data:", error);
      toast({
        title: "Error",
        description: "Failed to load billing information",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedGuardianId || !account) {
      toast({
        title: "Error",
        description: "Please select a responsible payer",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch("/api/billing/set-responsible", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          accountId: account.id, 
          guardianId: selectedGuardianId 
        }),
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          toast({
            title: "Success",
            description: "Responsible payer updated successfully",
            className: "bg-green-50 border-green-200 text-green-800",
          });
          
          // Update local account state
          setAccount({ ...account, responsibleGuardianId: selectedGuardianId });
        } else {
          throw new Error(result.error || "Failed to save");
        }
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to save");
      }
    } catch (error) {
      console.error("Error saving responsible payer:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save responsible payer",
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const selectedGuardian = guardians.find(g => g.id === selectedGuardianId);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5" />
            TPN Integration - Responsible Payer
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-gray-600">Loading billing information...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DollarSign className="w-5 h-5" />
          TPN Integration - Responsible Payer
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <h3 className="font-medium text-blue-900 mb-2">About TPN Integration</h3>
          <p className="text-sm text-blue-800">
            Select the parent/guardian responsible for payments. Only this person's details 
            (ID number, cell phone, and address) will be exported to TPN credit bureau for 
            billing purposes.
          </p>
        </div>

        {guardians.length === 0 ? (
          <div className="text-center py-6 text-gray-500">
            <User className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p>No parents/guardians found for this student.</p>
            <p className="text-sm">Add parents in the Parents tab first.</p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              <label className="text-sm font-medium text-gray-700">
                Responsible Payer *
              </label>
              
              <Select 
                value={selectedGuardianId} 
                onValueChange={setSelectedGuardianId}
                disabled={isSaving}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select responsible payer..." />
                </SelectTrigger>
                <SelectContent>
                  {guardians.map((guardian) => (
                    <SelectItem key={guardian.id} value={guardian.id}>
                      <div className="flex items-center justify-between w-full">
                        <span className="font-medium">
                          {guardian.forename} {guardian.surname}
                        </span>
                        <span className="text-xs text-gray-500 ml-2">
                          {guardian.relationship}
                          {guardian.cellNumber && ` • ${guardian.cellNumber}`}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {selectedGuardian && (
                <div className="bg-gray-50 p-3 rounded-lg border">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">
                    Selected Responsible Payer:
                  </h4>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p><strong>Name:</strong> {selectedGuardian.forename} {selectedGuardian.surname}</p>
                    <p><strong>Relationship:</strong> {selectedGuardian.relationship}</p>
                    {selectedGuardian.cellNumber && (
                      <p><strong>Phone:</strong> {selectedGuardian.cellNumber}</p>
                    )}
                    {selectedGuardian.email && (
                      <p><strong>Email:</strong> {selectedGuardian.email}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleSave}
                disabled={!selectedGuardianId || isSaving}
                className="flex-1"
              >
                {isSaving ? "Saving..." : "Save Responsible Payer"}
              </Button>
            </div>
          </>
        )}

        <div className="text-xs text-gray-500 space-y-1 border-t pt-3">
          <p><strong>Important:</strong> Only one payer per account.</p>
          <p>This person's ID number and contact details will be used for TPN credit bureau reporting.</p>
          <p>Parent email addresses are NOT sent to TPN for privacy protection.</p>
        </div>
      </CardContent>
    </Card>
  );
}