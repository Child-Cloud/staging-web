import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  User, 
  UserPlus, 
  Search, 
  Check, 
  ChevronLeft, 
  ChevronRight,
  AlertCircle,
  Users,
  CreditCard
} from "lucide-react";
import type { Parent, Student } from "@shared/schema";

// Step definitions
const STEPS = [
  { id: 1, title: "Contact Type", description: "Choose how to add the contact" },
  { id: 2, title: "Contact Details", description: "Enter or select contact information" },
  { id: 3, title: "Account Setup", description: "Configure financial account details" },
  { id: 4, title: "Review", description: "Confirm all information" }
] as const;

// Form schemas for each step
const contactTypeSchema = z.object({
  type: z.enum(["existing", "new"]),
});

const existingContactSchema = z.object({
  parentId: z.string().min(1, "Please select a parent"),
});

const newContactSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Valid email is required"),
  phone: z.string().min(10, "Valid phone number is required"),
  relationship: z.enum(["mother", "father", "guardian", "other"]),
  idType: z.enum(["rsa_id", "passport"]),
  idNumber: z.string().min(1, "ID number is required"),
  address: z.string().min(1, "Address is required"),
  city: z.string().min(1, "City is required"),
  province: z.string().min(1, "Province is required"),
  postalCode: z.string().min(4, "Postal code is required"),
});

const accountSetupSchema = z.object({
  installmentAmount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  accountOpeningDate: z.string().min(1, "Account opening date is required"),
  defaultTermsDays: z.coerce.number().min(1, "Terms must be at least 1 day").default(30),
});

interface AddContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

type ContactType = z.infer<typeof contactTypeSchema>;
type ExistingContact = z.infer<typeof existingContactSchema>;
type NewContact = z.infer<typeof newContactSchema>;
type AccountSetup = z.infer<typeof accountSetupSchema>;

// South African provinces for TPN compliance
const SA_PROVINCES = [
  "Eastern Cape",
  "Free State", 
  "Gauteng",
  "KwaZulu-Natal",
  "Limpopo",
  "Mpumalanga",
  "Northern Cape",
  "North West",
  "Western Cape"
];

const RELATIONSHIP_OPTIONS = [
  { value: "mother", label: "Mother" },
  { value: "father", label: "Father" },
  { value: "guardian", label: "Guardian" },
  { value: "other", label: "Other" }
];

export function AddContactModal({ isOpen, onClose, onSuccess }: AddContactModalProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [contactType, setContactType] = useState<"existing" | "new" | null>(null);
  const [selectedParent, setSelectedParent] = useState<Parent | null>(null);
  const [formData, setFormData] = useState<{
    contactType?: ContactType;
    existingContact?: ExistingContact;
    newContact?: NewContact;
    accountSetup?: AccountSetup;
  }>({});

  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Forms for each step
  const contactTypeForm = useForm<ContactType>({
    resolver: zodResolver(contactTypeSchema),
  });

  const existingContactForm = useForm<ExistingContact>({
    resolver: zodResolver(existingContactSchema),
  });

  const newContactForm = useForm<NewContact>({
    resolver: zodResolver(newContactSchema),
    defaultValues: {
      relationship: "guardian",
      idType: "rsa_id",
    },
  });

  const accountSetupForm = useForm<AccountSetup>({
    resolver: zodResolver(accountSetupSchema),
    defaultValues: {
      defaultTermsDays: 30,
      accountOpeningDate: new Date().toISOString().split('T')[0],
    },
  });

  // Fetch existing parents for selection
  const { data: parents = [], isLoading: parentsLoading } = useQuery<Parent[]>({
    queryKey: ['/api/parents'],
    enabled: isOpen && contactType === "existing",
  });

  // Create contact mutation
  const createContactMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest('/api/finance/contacts', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({
        title: "Contact Added",
        description: "Finance contact has been successfully added.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/finance/contacts'] });
      onSuccess?.();
      handleClose();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to add contact",
        variant: "destructive",
      });
    },
  });

  const handleClose = () => {
    setCurrentStep(1);
    setContactType(null);
    setSelectedParent(null);
    setFormData({});
    contactTypeForm.reset();
    existingContactForm.reset();
    newContactForm.reset();
    accountSetupForm.reset();
    onClose();
  };

  const handleNext = async () => {
    let isValid = false;
    
    switch (currentStep) {
      case 1:
        isValid = await contactTypeForm.trigger();
        if (isValid) {
          const data = contactTypeForm.getValues();
          setContactType(data.type);
          setFormData(prev => ({ ...prev, contactType: data }));
        }
        break;
      case 2:
        if (contactType === "existing") {
          isValid = await existingContactForm.trigger();
          if (isValid) {
            const data = existingContactForm.getValues();
            const parent = parents.find((p) => p.id === data.parentId);
            setSelectedParent(parent || null);
            setFormData(prev => ({ ...prev, existingContact: data }));
          }
        } else {
          isValid = await newContactForm.trigger();
          if (isValid) {
            const data = newContactForm.getValues();
            setFormData(prev => ({ ...prev, newContact: data }));
          }
        }
        break;
      case 3:
        isValid = await accountSetupForm.trigger();
        if (isValid) {
          const data = accountSetupForm.getValues();
          setFormData(prev => ({ ...prev, accountSetup: data }));
        }
        break;
    }

    if (isValid && currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSubmit = async () => {
    try {
      if (contactType === "existing" && selectedParent) {
        // Link existing parent as finance contact
        const contactData = {
          parentId: selectedParent.id,
          name: `${selectedParent.firstName} ${selectedParent.lastName}`,
          email: selectedParent.email,
          phone: selectedParent.phone,
          ...formData.accountSetup,
        };
        await createContactMutation.mutateAsync(contactData);
      } else if (contactType === "new" && formData.newContact) {
        // First create the parent via /api/parents
        const newParent = await apiRequest('/api/parents', {
          method: 'POST',
          body: JSON.stringify({
            firstName: formData.newContact.firstName,
            lastName: formData.newContact.lastName,
            email: formData.newContact.email,
            phone: formData.newContact.phone,
            relationship: formData.newContact.relationship,
            idType: formData.newContact.idType,
            idNumber: formData.newContact.idNumber,
            address: formData.newContact.address,
            city: formData.newContact.city,
            province: formData.newContact.province,
            postalCode: formData.newContact.postalCode,
          }),
        });

        // Then link as finance contact
        const contactData = {
          parentId: newParent.id,
          name: `${formData.newContact.firstName} ${formData.newContact.lastName}`,
          email: formData.newContact.email,
          phone: formData.newContact.phone,
          ...formData.accountSetup,
        };
        
        await createContactMutation.mutateAsync(contactData);
        
        // Invalidate parents cache too
        queryClient.invalidateQueries({ queryKey: ['/api/parents'] });
      }
    } catch (error) {
      console.error('Failed to create contact:', error);
      throw error;
    }
  };

  // Validate RSA ID or Passport
  const validateIdNumber = (idNumber: string, idType: "rsa_id" | "passport") => {
    if (idType === "rsa_id") {
      return /^\d{13}$/.test(idNumber);
    } else {
      return idNumber.length >= 6; // Basic passport validation
    }
  };

  // Check TPN compliance with comprehensive validation
  const checkTpnCompliance = () => {
    let isCompliant = false;
    let reasons = [];

    if (contactType === "existing" && selectedParent) {
      // Check province
      if (!selectedParent.province || !SA_PROVINCES.includes(selectedParent.province)) {
        reasons.push("Province must be in South Africa");
      } else {
        isCompliant = true;
      }
      
      // Check ID number format
      if (selectedParent.idType === "rsa_id" && selectedParent.idNumber) {
        if (!/^\d{13}$/.test(selectedParent.idNumber)) {
          reasons.push("RSA ID must be 13 digits");
          isCompliant = false;
        }
      }
    } else if (contactType === "new" && formData.newContact) {
      // Check province
      if (!SA_PROVINCES.includes(formData.newContact.province)) {
        reasons.push("Province must be in South Africa");
      } else {
        isCompliant = true;
      }
      
      // Check ID number format
      if (formData.newContact.idType === "rsa_id") {
        if (!/^\d{13}$/.test(formData.newContact.idNumber)) {
          reasons.push("RSA ID must be 13 digits");
          isCompliant = false;
        }
      } else if (formData.newContact.idType === "passport") {
        if (formData.newContact.idNumber.length < 6) {
          reasons.push("Passport number must be at least 6 characters");
          isCompliant = false;
        }
      }
      
      // Check required fields for TPN
      if (!formData.newContact.address) {
        reasons.push("Address is required for TPN compliance");
        isCompliant = false;
      }
    }

    return { isCompliant, reasons };
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <Form {...contactTypeForm}>
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="text-lg font-medium">How would you like to add this contact?</h3>
                <p className="text-sm text-gray-600 mt-2">
                  Choose whether to link an existing parent or create a new contact
                </p>
              </div>
              
              <FormField
                control={contactTypeForm.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <div className="grid grid-cols-1 gap-4">
                        <Card 
                          className={`cursor-pointer transition-all hover:shadow-md ${
                            field.value === "existing" ? "ring-2 ring-primary" : ""
                          }`}
                          onClick={() => field.onChange("existing")}
                        >
                          <CardHeader className="flex flex-row items-center space-y-0 pb-4">
                            <Search className="h-8 w-8 text-blue-500 mr-4" />
                            <div>
                              <CardTitle className="text-base">Add Existing Parent</CardTitle>
                              <p className="text-sm text-gray-600">
                                Link a parent who's already in the system
                              </p>
                            </div>
                          </CardHeader>
                        </Card>
                        
                        <Card 
                          className={`cursor-pointer transition-all hover:shadow-md ${
                            field.value === "new" ? "ring-2 ring-primary" : ""
                          }`}
                          onClick={() => field.onChange("new")}
                        >
                          <CardHeader className="flex flex-row items-center space-y-0 pb-4">
                            <UserPlus className="h-8 w-8 text-green-500 mr-4" />
                            <div>
                              <CardTitle className="text-base">Create New Contact</CardTitle>
                              <p className="text-sm text-gray-600">
                                Add a completely new person to the system
                              </p>
                            </div>
                          </CardHeader>
                        </Card>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </Form>
        );

      case 2:
        if (contactType === "existing") {
          return (
            <Form {...existingContactForm}>
              <div className="space-y-6">
                <div className="text-center">
                  <h3 className="text-lg font-medium">Select Existing Parent</h3>
                  <p className="text-sm text-gray-600 mt-2">
                    Choose from parents already in the system
                  </p>
                </div>

                <FormField
                  control={existingContactForm.control}
                  name="parentId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Parent</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a parent" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {parentsLoading ? (
                            <SelectItem value="" disabled>Loading parents...</SelectItem>
                          ) : (
                            parents.map((parent) => (
                              <SelectItem 
                                key={parent.id} 
                                value={parent.id}
                                onSelect={() => {
                                  const selected = parents.find(p => p.id === parent.id);
                                  setSelectedParent(selected || null);
                                }}
                              >
                                {parent.firstName} {parent.lastName} - {parent.email}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {selectedParent && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Selected Parent Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      <p><strong>Name:</strong> {selectedParent.firstName} {selectedParent.lastName}</p>
                      <p><strong>Email:</strong> {selectedParent.email}</p>
                      <p><strong>Phone:</strong> {selectedParent.phone}</p>
                      <p><strong>Province:</strong> {selectedParent.province || "Not specified"}</p>
                      <div className="flex items-center gap-2">
                        <strong>TPN Compliance:</strong>
                        <Badge variant={checkTpnCompliance().isCompliant ? "default" : "secondary"}>
                          {checkTpnCompliance().isCompliant ? "Compliant" : "Check Required"}
                        </Badge>
                        {!checkTpnCompliance().isCompliant && (
                          <div className="text-xs text-orange-600 ml-2">
                            {checkTpnCompliance().reasons.join(", ")}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </Form>
          );
        } else {
          return (
            <Form {...newContactForm}>
              <div className="space-y-6">
                <div className="text-center">
                  <h3 className="text-lg font-medium">New Contact Information</h3>
                  <p className="text-sm text-gray-600 mt-2">
                    Enter details for the new contact person
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={newContactForm.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-first-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={newContactForm.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-last-name" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={newContactForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input type="email" {...field} data-testid="input-email" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={newContactForm.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl>
                          <Input {...field} data-testid="input-phone" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={newContactForm.control}
                  name="relationship"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Relationship</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select relationship" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {RELATIONSHIP_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Separator />

                <div>
                  <h4 className="font-medium mb-4">ID Verification</h4>
                  <div className="space-y-4">
                    <FormField
                      control={newContactForm.control}
                      name="idType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>ID Type</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="rsa_id">RSA ID Number</SelectItem>
                              <SelectItem value="passport">Passport Number</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={newContactForm.control}
                      name="idNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>
                            {newContactForm.watch("idType") === "rsa_id" ? "RSA ID Number" : "Passport Number"}
                          </FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              placeholder={
                                newContactForm.watch("idType") === "rsa_id" 
                                  ? "0000000000000" 
                                  : "Passport number"
                              }
                              data-testid="input-id-number"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <Separator />

                <div>
                  <h4 className="font-medium mb-4">Address Information</h4>
                  <div className="space-y-4">
                    <FormField
                      control={newContactForm.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Street Address</FormLabel>
                          <FormControl>
                            <Input {...field} data-testid="input-address" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={newContactForm.control}
                        name="city"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>City</FormLabel>
                            <FormControl>
                              <Input {...field} data-testid="input-city" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={newContactForm.control}
                        name="postalCode"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Postal Code</FormLabel>
                            <FormControl>
                              <Input {...field} data-testid="input-postal-code" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={newContactForm.control}
                      name="province"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Province</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select province" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {SA_PROVINCES.map((province) => (
                                <SelectItem key={province} value={province}>
                                  {province}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {formData.newContact && (
                  <div className="flex items-center gap-2 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <Check className="h-4 w-4 text-green-600" />
                    <span className="text-sm text-green-700 dark:text-green-300">
                      TPN compliance check will be performed on submission
                    </span>
                  </div>
                )}
              </div>
            </Form>
          );
        }

      case 3:
        return (
          <Form {...accountSetupForm}>
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="text-lg font-medium">Account Setup</h3>
                <p className="text-sm text-gray-600 mt-2">
                  Configure financial account details for this contact
                </p>
              </div>

              <div className="space-y-4">
                <FormField
                  control={accountSetupForm.control}
                  name="installmentAmount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Default Installment Amount (R)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          step="0.01"
                          min="0"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          data-testid="input-installment-amount"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={accountSetupForm.control}
                  name="accountOpeningDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Account Opening Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-opening-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={accountSetupForm.control}
                  name="defaultTermsDays"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Payment Terms (Days)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          min="1"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 30)}
                          data-testid="input-terms-days"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </Form>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-lg font-medium">Review & Confirm</h3>
              <p className="text-sm text-gray-600 mt-2">
                Please review all information before adding the contact
              </p>
            </div>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <User className="h-4 w-4" />
                    Contact Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {contactType === "existing" && selectedParent ? (
                    <>
                      <p><strong>Name:</strong> {selectedParent.firstName} {selectedParent.lastName}</p>
                      <p><strong>Email:</strong> {selectedParent.email}</p>
                      <p><strong>Phone:</strong> {selectedParent.phone}</p>
                      <p><strong>Type:</strong> Existing Parent</p>
                    </>
                  ) : formData.newContact ? (
                    <>
                      <p><strong>Name:</strong> {formData.newContact.firstName} {formData.newContact.lastName}</p>
                      <p><strong>Email:</strong> {formData.newContact.email}</p>
                      <p><strong>Phone:</strong> {formData.newContact.phone}</p>
                      <p><strong>Relationship:</strong> {formData.newContact.relationship}</p>
                      <p><strong>ID Type:</strong> {formData.newContact.idType === "rsa_id" ? "RSA ID" : "Passport"}</p>
                      <p><strong>ID Number:</strong> {formData.newContact.idNumber}</p>
                      <p><strong>Address:</strong> {formData.newContact.address}, {formData.newContact.city}, {formData.newContact.province} {formData.newContact.postalCode}</p>
                    </>
                  ) : null}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    Account Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {formData.accountSetup && (
                    <>
                      <p><strong>Installment Amount:</strong> R{formData.accountSetup.installmentAmount?.toFixed(2)}</p>
                      <p><strong>Opening Date:</strong> {formData.accountSetup.accountOpeningDate}</p>
                      <p><strong>Payment Terms:</strong> {formData.accountSetup.defaultTermsDays} days</p>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <AlertCircle className="h-4 w-4" />
                    TPN Compliance Status
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={checkTpnCompliance().isCompliant ? "default" : "secondary"}>
                        {checkTpnCompliance().isCompliant ? "TPN Compliant" : "TPN Check Required"}
                      </Badge>
                      <span className="text-sm text-gray-600">
                        {checkTpnCompliance().isCompliant
                          ? "Contact information meets TPN requirements" 
                          : "Issues must be resolved before submission"
                        }
                      </span>
                    </div>
                    {!checkTpnCompliance().isCompliant && (
                      <div className="text-sm text-orange-600">
                        <strong>Issues:</strong>
                        <ul className="list-disc list-inside mt-1">
                          {checkTpnCompliance().reasons.map((reason, index) => (
                            <li key={index}>{reason}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Finance Contact</DialogTitle>
        </DialogHeader>

        {/* Step indicator */}
        <div className="flex items-center justify-between mb-6">
          {STEPS.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <div className={`
                flex items-center justify-center w-8 h-8 rounded-full text-sm font-medium
                ${currentStep === step.id 
                  ? 'bg-primary text-primary-foreground' 
                  : currentStep > step.id 
                    ? 'bg-green-500 text-white' 
                    : 'bg-gray-200 text-gray-600'
                }
              `}>
                {currentStep > step.id ? <Check className="h-4 w-4" /> : step.id}
              </div>
              <div className="ml-3 flex-1">
                <p className={`text-sm font-medium ${
                  currentStep === step.id ? 'text-primary' : 'text-gray-500'
                }`}>
                  {step.title}
                </p>
                <p className="text-xs text-gray-400">{step.description}</p>
              </div>
              {index < STEPS.length - 1 && (
                <div className={`w-12 h-px mx-4 ${
                  currentStep > step.id ? 'bg-green-500' : 'bg-gray-200'
                }`} />
              )}
            </div>
          ))}
        </div>

        {/* Step content */}
        <div className="min-h-[400px]">
          {renderStepContent()}
        </div>

        {/* Navigation buttons */}
        <div className="flex justify-between pt-6 border-t">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentStep === 1}
            data-testid="button-previous"
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>

          <div className="flex gap-2">
            <Button variant="outline" onClick={handleClose} data-testid="button-cancel">
              Cancel
            </Button>
            
            {currentStep < STEPS.length ? (
              <Button onClick={handleNext} data-testid="button-next">
                Next
                <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={createContactMutation.isPending}
                data-testid="button-submit"
              >
                {createContactMutation.isPending ? "Adding..." : "Add Contact"}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}