import { parseJsonSafe } from "@/lib/http";
import { useEffect, useState, useImperativeHandle, forwardRef } from "react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, User, CheckCircle, AlertCircle, XCircle, Plus, Eye, ArrowRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";

type Guardian = {
  id: string;
  forename: string;
  surname: string;
  cellNumber?: string;
  email?: string;
  relationship?: string;
  // TPN required fields
  idNumber?: string;
  passportNumber?: string;
  dateOfBirth?: string;
  addressLine1?: string;
  addressLine2?: string;
  addressLine3?: string;
  postalCode?: string;
  province?: string;
};

type Account = {
  id: string;
  responsibleGuardianId?: string;
  responsiblePayerId?: string;
  installmentAmount?: number;
  dateOpened?: string;
  status?: string;
  savedBy?: string;
  savedAt?: string;
};

type School = {
  id: string;
  country?: string;
};

type CompletenessCheck = {
  id: string;
  name: string;
  status: 'pass' | 'fail' | 'warning';
  message: string;
  linkTo?: string;
};

interface ResponsiblePayerProps {
  studentId: string;
}

export interface ResponsiblePayerRef {
  save: () => Promise<boolean>;
  hasChanges: () => boolean;
}

const ResponsiblePayer = forwardRef<ResponsiblePayerRef, ResponsiblePayerProps>(({ studentId }, ref) => {
  const [guardians, setGuardians] = useState<Guardian[]>([]);
  const [account, setAccount] = useState<Account | null>(null);
  const [selectedGuardianId, setSelectedGuardianId] = useState("");
  const [originalSelectedGuardianId, setOriginalSelectedGuardianId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveResult, setSaveResult] = useState<{savedBy: string, savedAt: string} | null>(null);
  const [showTSVPreview, setShowTSVPreview] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  // Get school information to check country
  const { data: school } = useQuery<School>({
    queryKey: ["/api/schools/current"],
  });

  // Don't render TPN box if not South Africa
  if (school && school.country !== "South Africa") {
    return null;
  }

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
        const guardiansData = await parseJsonSafe(guardiansResponse);
        setGuardians(guardiansData);
      }

      // Load or create account for this student
      const accountResponse = await fetch(`/api/students/${studentId}/account`);
      if (accountResponse.ok) {
        const accountData = await parseJsonSafe(accountResponse);
        setAccount(accountData);
        const payerId = accountData.responsiblePayerId || "";
        setSelectedGuardianId(payerId);
        setOriginalSelectedGuardianId(payerId);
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

  const handleSave = async (): Promise<boolean> => {
    if (!selectedGuardianId || !account) {
      return false;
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
        const result = await parseJsonSafe(response);
        if (result.success) {
          // Update local state
          setAccount({ ...account, responsiblePayerId: selectedGuardianId });
          setOriginalSelectedGuardianId(selectedGuardianId);
          setSaveResult({ savedBy: result.savedBy, savedAt: result.savedAt });
          return true;
        } else {
          throw new Error(result.error || "Failed to save");
        }
      } else {
        const errorData = await parseJsonSafe(response);
        throw new Error(errorData.error || "Failed to save");
      }
    } catch (error) {
      console.error("Error saving responsible payer:", error);
      throw error;
    } finally {
      setIsSaving(false);
    }
  };

  const hasChanges = (): boolean => {
    return selectedGuardianId !== originalSelectedGuardianId && selectedGuardianId !== "";
  };

  // Expose methods to parent component
  useImperativeHandle(ref, () => ({
    save: handleSave,
    hasChanges
  }));

  const selectedGuardian = guardians.find(g => g.id === selectedGuardianId);

  // South African provinces for validation
  const validProvinces = [
    "Eastern Cape", "Free State", "Gauteng", "KwaZulu-Natal", 
    "Limpopo", "Mpumalanga", "Northern Cape", "North West", "Western Cape"
  ];

  // South African modified Luhn checksum validation
  const validateSAIdNumber = (idNumber: string): boolean => {
    const digits = idNumber.replace(/\D/g, '');
    if (digits.length !== 13) return false;
    
    const digitArray = digits.split('').map(Number);
    let sum = 0;
    
    // Process first 12 digits - double every second digit from the right
    for (let i = 0; i < 12; i++) {
      let digit = digitArray[i];
      // Double every second digit from the right (positions 1,3,5,7,9,11 from left in 0-indexed)
      if (i % 2 === 1) {
        digit *= 2;
        if (digit > 9) {
          digit -= 9;
        }
      }
      sum += digit;
    }
    
    const checkDigit = (10 - (sum % 10)) % 10;
    return checkDigit === digitArray[12];
  };

  // Validate date format (YYYY-MM-DD) and that it's a valid date
  const validateDateOfBirth = (dateString: string): boolean => {
    if (!dateString || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) return false;
    const date = new Date(dateString);
    return date instanceof Date && !isNaN(date.getTime()) && date.toISOString().startsWith(dateString);
  };

  // Completeness check for selected guardian
  const getCompletenessChecks = (guardian: Guardian | undefined): CompletenessCheck[] => {
    if (!guardian) return [];

    // Check identity: SA ID Number OR (Passport + DOB)
    const trimmedIdNumber = guardian.idNumber?.trim() || '';
    const hasValidIdNumber = trimmedIdNumber && /^\d{13}$/.test(trimmedIdNumber) && validateSAIdNumber(trimmedIdNumber);
    
    const trimmedPassport = guardian.passportNumber?.trim() || '';
    const hasValidPassportAndDob = Boolean(trimmedPassport) && validateDateOfBirth(guardian.dateOfBirth || '');
    
    const hasValidIdentity = hasValidIdNumber || hasValidPassportAndDob;

    // Check address completeness: Line 1 + postal code (4 digits) + valid province  
    const hasAddress1 = Boolean(guardian.addressLine1?.trim());
    const trimmedPostalCode = guardian.postalCode?.trim() || '';
    const hasValidPostalCode = /^\d{4}$/.test(trimmedPostalCode);
    const trimmedProvince = guardian.province?.trim() || '';
    const hasValidProvince = validProvinces.includes(trimmedProvince);
    const hasCompleteAddress = hasAddress1 && hasValidPostalCode && hasValidProvince;

    const checks: CompletenessCheck[] = [
      {
        id: "id_number",
        name: "SA ID Number",
        status: hasValidIdNumber ? 'pass' : trimmedIdNumber ? 'fail' : 'warning',
        message: hasValidIdNumber 
          ? `✓ Valid SA ID Number: ${trimmedIdNumber}` 
          : trimmedIdNumber 
            ? "Invalid SA ID number (must be 13 digits with valid checksum)"
            : "No SA ID number provided",
        linkTo: `/parents/${guardian.id}/edit`
      },
      {
        id: "passport",
        name: "Passport Number",
        status: trimmedPassport ? 'pass' : 'warning',
        message: trimmedPassport 
          ? `✓ Passport: ${trimmedPassport}` 
          : "No passport number provided",
        linkTo: `/parents/${guardian.id}/edit`
      },
      {
        id: "dob",
        name: "Date of Birth",
        status: validateDateOfBirth(guardian.dateOfBirth || '') ? 'pass' : 'fail',
        message: validateDateOfBirth(guardian.dateOfBirth || '') 
          ? `✓ DOB: ${guardian.dateOfBirth}` 
          : "Missing or invalid date of birth (YYYY-MM-DD format required)",
        linkTo: `/parents/${guardian.id}/edit`
      },
      {
        id: "cell",
        name: "Cell Phone (normalized to +27...)",
        status: guardian.cellNumber ? 'pass' : 'fail',
        message: guardian.cellNumber ? `✓ ${guardian.cellNumber}` : "Cell number missing",
        linkTo: `/parents/${guardian.id}/edit`
      },
      {
        id: "address",
        name: "Address Line 1 + 4-digit Postal Code + Valid SA Province",
        status: hasCompleteAddress ? 'pass' : 'fail',
        message: hasCompleteAddress 
          ? `✓ ${guardian.addressLine1}, ${trimmedProvince} ${trimmedPostalCode}` 
          : !hasAddress1 
            ? "Missing Address Line 1"
            : !hasValidPostalCode 
              ? `Invalid postal code: ${trimmedPostalCode} (must be 4 digits)`
              : !hasValidProvince 
                ? `Invalid province: ${trimmedProvince} (must be valid SA province)`
                : "Address incomplete",
        linkTo: `/parents/${guardian.id}/edit`
      },
      {
        id: "installment",
        name: "Installment Amount on Account",
        status: account?.installmentAmount ? 'pass' : 'fail',
        message: account?.installmentAmount ? `R${(account.installmentAmount / 100).toFixed(2)}` : "No installment amount set",
        linkTo: "finance"
      }
    ];

    return checks;
  };

  const completenessChecks = getCompletenessChecks(selectedGuardian);
  
  // For TPN compliance, we need either a valid SA ID OR (passport + DOB)
  const idCheck = completenessChecks.find(c => c.id === 'id_number');
  const passportCheck = completenessChecks.find(c => c.id === 'passport');
  const dobCheck = completenessChecks.find(c => c.id === 'dob');
  
  const hasValidIdentification = (idCheck?.status === 'pass') || 
    (passportCheck?.status === 'pass' && dobCheck?.status === 'pass');
  
  const otherChecks = completenessChecks.filter(c => !['id_number', 'passport', 'dob'].includes(c.id));
  const allOtherChecksPassed = otherChecks.every(check => check.status === 'pass');
  
  const allChecksPassed = hasValidIdentification && allOtherChecksPassed;
  const hasWarnings = completenessChecks.some(check => check.status === 'warning');

  // Generate TSV preview line (TPN-compliant format with separate columns)
  const generateTSVPreview = (guardian: Guardian | undefined): string => {
    if (!guardian || !account) return "";
    
    const fields = [
      guardian.forename || "",
      guardian.surname || "",
      guardian.idNumber || "", // SA ID Number (separate column)
      guardian.passportNumber || "", // Passport Number (separate column) 
      guardian.dateOfBirth || "", // Date of Birth (required for passport, optional for ID)
      guardian.cellNumber || "",
      guardian.addressLine1 || "", // Address Line 1
      guardian.addressLine2 || "", // Address Line 2  
      guardian.addressLine3 || "", // Address Line 3
      guardian.postalCode || "", // Postal Code (4 digits)
      guardian.province || "", // Province
      account.installmentAmount ? (account.installmentAmount / 100).toFixed(2) : "0.00",
      account.dateOpened || "",
      account.status || "O",
      "", // Email intentionally blank for TPN
    ];
    
    return fields.join("\t");
  };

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
          <Badge variant="secondary" className="ml-auto">South Africa Only</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <h3 className="font-medium text-blue-900 mb-2">About TPN Integration</h3>
          <p className="text-sm text-blue-800">
            Select the parent/guardian responsible for payments. Only this person's details 
            (ID number, cell phone, and address) will be exported to TPN credit bureau for 
            billing purposes.
          </p>
        </div>

        {guardians.length === 0 ? (
          <div className="text-center py-8 space-y-4">
            <User className="w-12 h-12 mx-auto opacity-50 text-gray-400" />
            <div>
              <p className="text-gray-600 mb-2">No parents/guardians found for this student.</p>
              <Button 
                onClick={() => setLocation(`/students/${studentId}/edit#parents`)}
                className="flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Add Parent in Parents Tab
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Guardian Selection */}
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

              {/* Save button removed - now handled by main form */}

              {saveResult && (
                <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                  <p className="text-sm text-green-800">
                    ✓ Saved by {saveResult.savedBy} at {new Date(saveResult.savedAt).toLocaleString()}
                  </p>
                </div>
              )}
            </div>

            {/* Completeness Check */}
            {selectedGuardian && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium text-gray-700">Completeness Check</h4>
                  <div className="flex items-center gap-2">
                    {allChecksPassed ? (
                      <Badge className="bg-green-100 text-green-800 border-green-200">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Ready for TPN Export
                      </Badge>
                    ) : hasWarnings ? (
                      <Badge className="bg-yellow-100 text-yellow-800 border-yellow-200">
                        <AlertCircle className="w-3 h-3 mr-1" />
                        Needs Attention
                      </Badge>
                    ) : (
                      <Badge className="bg-red-100 text-red-800 border-red-200">
                        <XCircle className="w-3 h-3 mr-1" />
                        Incomplete
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  {completenessChecks.map((check) => (
                    <div key={check.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {check.status === 'pass' ? (
                          <CheckCircle className="w-4 h-4 text-green-600" />
                        ) : check.status === 'warning' ? (
                          <AlertCircle className="w-4 h-4 text-yellow-600" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-600" />
                        )}
                        <div>
                          <p className="text-sm font-medium">{check.name}</p>
                          <p className="text-xs text-gray-600">{check.message}</p>
                        </div>
                      </div>
                      {check.linkTo && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => {
                            const linkTo = check.linkTo!;
                            if (linkTo === 'finance') {
                              setLocation('/finance?tab=invoices');
                            } else if (linkTo.startsWith('/parents/')) {
                              setLocation(linkTo);
                            } else {
                              setLocation(`/student/${studentId}/edit#${linkTo}`);
                            }
                          }}
                        >
                          <ArrowRight className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>

                {!allChecksPassed && (
                  <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
                    <p className="text-sm text-amber-800 font-medium">
                      ⚠️ TPN Export will be blocked until all completeness checks pass
                    </p>
                    <p className="text-xs text-amber-700 mt-1">
                      Fix the issues above before generating TPN export files
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* TSV Preview */}
            {selectedGuardian && (
              <div className="space-y-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowTSVPreview(!showTSVPreview)}
                  className="flex items-center gap-2"
                >
                  <Eye className="w-4 h-4" />
                  {showTSVPreview ? "Hide" : "Preview"} TPN Export Line
                </Button>

                {showTSVPreview && (
                  <div className="bg-gray-50 p-3 rounded-lg border">
                    <p className="text-xs font-medium text-gray-600 mb-2">Account Detail TSV Line:</p>
                    <pre className="text-xs font-mono text-gray-800 overflow-x-auto whitespace-pre">
                      {generateTSVPreview(selectedGuardian)}
                    </pre>
                    <p className="text-xs text-gray-500 mt-2">
                      Note: Email column is intentionally blank as emails are NOT sent to TPN
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Selected Guardian Info */}
            {selectedGuardian && (
              <div className="bg-gray-50 p-4 rounded-lg border">
                <h4 className="text-sm font-medium text-gray-700 mb-3">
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
          </>
        )}

        {/* Policy Note */}
        <div className="text-xs text-gray-500 space-y-1 border-t pt-4">
          <p><strong>Policy:</strong> Only one payer per account.</p>
          <p>This person's ID number and contact details will be used for TPN credit bureau reporting.</p>
          <p><strong>Privacy:</strong> Parent email addresses are NOT sent to TPN.</p>
        </div>
      </CardContent>
    </Card>
  );
});

ResponsiblePayer.displayName = "ResponsiblePayer";

export default ResponsiblePayer;