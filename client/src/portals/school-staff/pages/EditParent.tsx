import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { ArrowLeft, Save, User, CreditCard, Shield } from "lucide-react";
import type { Parent } from "@shared/schema";
import { validateRSAIdNumber, formatRSAIdForDisplay, cleanIdNumber, validatePassportNumber, getIdentificationType } from "@/lib/rsaValidation";

// Nationality options (comprehensive list)
const nationalities = [
  "Afghan", "Albanian", "Algerian", "American", "Andorran", "Angolan", "Argentine", "Armenian", "Australian", "Austrian", "Azerbaijani",
  "Bahraini", "Bangladeshi", "Barbadian", "Belarusian", "Belgian", "Belizean", "Beninese", "Bhutanese", "Bolivian", "Bosnian", "Brazilian", "British", "Bruneian", "Bulgarian", "Burkinabe", "Burmese", "Burundian",
  "Cambodian", "Cameroonian", "Canadian", "Cape Verdean", "Central African", "Chadian", "Chilean", "Chinese", "Colombian", "Comorian", "Congolese", "Costa Rican", "Croatian", "Cuban", "Cypriot", "Czech",
  "Danish", "Djiboutian", "Dominican", "Dutch",
  "East Timorese", "Ecuadorian", "Egyptian", "Emirati", "English", "Equatorial Guinean", "Eritrean", "Estonian", "Ethiopian",
  "Fijian", "Filipino", "Finnish", "French",
  "Gabonese", "Gambian", "Georgian", "German", "Ghanaian", "Greek", "Grenadian", "Guatemalan", "Guinean", "Guinea-Bissauan", "Guyanese",
  "Haitian", "Honduran", "Hungarian",
  "Icelandic", "Indian", "Indonesian", "Iranian", "Iraqi", "Irish", "Israeli", "Italian", "Ivorian",
  "Jamaican", "Japanese", "Jordanian",
  "Kazakh", "Kenyan", "Kuwaiti", "Kyrgyz",
  "Laotian", "Latvian", "Lebanese", "Liberian", "Libyan", "Lithuanian", "Luxembourgish",
  "Macedonian", "Malagasy", "Malawian", "Malaysian", "Maldivian", "Malian", "Maltese", "Marshallese", "Mauritanian", "Mauritian", "Mexican", "Micronesian", "Moldovan", "Monacan", "Mongolian", "Montenegrin", "Moroccan", "Mozambican",
  "Namibian", "Nauruan", "Nepalese", "New Zealander", "Nicaraguan", "Nigerian", "Nigerien", "North Korean", "Norwegian",
  "Omani",
  "Pakistani", "Palauan", "Palestinian", "Panamanian", "Papua New Guinean", "Paraguayan", "Peruvian", "Polish", "Portuguese",
  "Qatari",
  "Romanian", "Russian", "Rwandan",
  "Saint Lucian", "Salvadoran", "Samoan", "San Marinese", "Sao Tomean", "Saudi", "Scottish", "Senegalese", "Serbian", "Seychellois", "Sierra Leonean", "Singaporean", "Slovak", "Slovenian", "Solomon Islander", "Somali", "South African", "South Korean", "South Sudanese", "Spanish", "Sri Lankan", "Sudanese", "Surinamese", "Swazi", "Swedish", "Swiss", "Syrian",
  "Taiwanese", "Tajik", "Tanzanian", "Thai", "Togolese", "Tongan", "Trinidadian", "Tunisian", "Turkish", "Turkmen", "Tuvaluan",
  "Ugandan", "Ukrainian", "Uruguayan", "Uzbek",
  "Vanuatuan", "Vatican", "Venezuelan", "Vietnamese",
  "Welsh",
  "Yemeni",
  "Zambian", "Zimbabwean"
];

const maritalStatusOptions = [
  { value: "unknown", label: "Unknown" },
  { value: "married", label: "Married" },
  { value: "remarried", label: "Remarried" },
  { value: "separated", label: "Separated" },
  { value: "single", label: "Single" },
  { value: "widowed", label: "Widowed" },
  { value: "with_partner", label: "With Partner" }
];

// Base schema for all parent fields
const baseParentSchema = z.object({
  title: z.string().optional(),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z.string().email("Please enter a valid email address"),
  phone: z.string().optional(),
  relationship: z.string().min(1, "Relationship is required"),
  identificationType: z.enum(["rsa", "passport"]),
  idNumber: z.string().optional(),
  passportNumber: z.string().optional(),
  dateOfBirth: z.string().optional(),
  addressLine1: z.string().optional(),
  addressLine2: z.string().optional(),
  addressLine3: z.string().optional(),
  postalCode: z.string().optional(),
  province: z.string().optional(),
  nationality: z.string().optional(),
  maritalStatus: z.string().optional(),
  occupation: z.string().optional(),
  childResidesWith: z.boolean().optional(),
  status: z.string().default("active"),
  isActive: z.number().default(1),
});

// Dynamic validation schema with conditional rules
const editParentSchema = baseParentSchema.refine((data) => {
  if (data.identificationType === "rsa") {
    // RSA ID mode: require valid SA ID number
    if (!data.idNumber || !validateRSAIdNumber(data.idNumber)) {
      return false;
    }
  } else if (data.identificationType === "passport") {
    // Passport mode: require both passport number and date of birth
    if (!data.passportNumber || !validatePassportNumber(data.passportNumber)) {
      return false;
    }
    if (!data.dateOfBirth) {
      return false;
    }
  }
  return true;
}, {
  message: "Invalid identification details",
  path: ["identificationType"]
});

type EditParentFormData = z.infer<typeof editParentSchema>;

export default function EditParent() {
  const params = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const parentId = params.id;

  // Fetch parent data
  const { data: parent, isLoading, error } = useQuery<Parent>({
    queryKey: [`/api/parents/${parentId}`],
    enabled: !!parentId,
  });

  const form = useForm<EditParentFormData>({
    resolver: zodResolver(editParentSchema),
    defaultValues: {
      title: "",
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      relationship: "",
      identificationType: "rsa",
      idNumber: "",
      passportNumber: "",
      dateOfBirth: "",
      addressLine1: "",
      addressLine2: "",
      addressLine3: "",
      postalCode: "",
      province: "",
      nationality: "",
      maritalStatus: "",
      occupation: "",
      childResidesWith: false,
      status: "active",
      isActive: 1,
    },
  });

  // Track if form has been initialized to prevent multiple resets
  const [formInitialized, setFormInitialized] = React.useState(false);

  // Update form when parent data loads (only once)
  React.useEffect(() => {
    if (parent && !formInitialized) {
      // Determine identification type based on existing data
      const identificationType = getIdentificationType({
        idNumber: parent.idNumber || undefined,
        passportNumber: parent.passportNumber || undefined,
        dateOfBirth: parent.dateOfBirth || undefined
      });
      
      // Only populate the appropriate field based on identification type to prevent data corruption
      const resetData: any = {
        title: parent.title || "",
        firstName: parent.firstName,
        lastName: parent.lastName,
        email: parent.email,
        phone: parent.phone || "",
        relationship: parent.relationship,
        identificationType: identificationType === 'none' ? 'rsa' : identificationType,
        idNumber: "",
        passportNumber: "",
        dateOfBirth: parent.dateOfBirth ? new Date(parent.dateOfBirth).toISOString().split('T')[0] : "",
        addressLine1: parent.addressLine1 || "",
        addressLine2: parent.addressLine2 || "",
        addressLine3: parent.addressLine3 || "",
        postalCode: parent.postalCode || "",
        province: parent.province || "",
        nationality: parent.nationality || "",
        maritalStatus: parent.maritalStatus || "",
        occupation: parent.occupation || "",
        childResidesWith: parent.childResidesWith === "yes" || !!parent.childResidesWith,
        status: parent.status || "active",
        isActive: parent.isActive || 1,
      };

      // Only populate the appropriate identification field based on the determined type
      if (identificationType === 'rsa') {
        resetData.idNumber = parent.idNumber || "";
        resetData.passportNumber = ""; // Clear passport field to prevent confusion
      } else if (identificationType === 'passport') {
        resetData.passportNumber = parent.passportNumber || "";
        resetData.idNumber = ""; // Clear ID field to prevent confusion
      }

      form.reset(resetData);
      setFormInitialized(true);
    }
  }, [parent, formInitialized, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: EditParentFormData) => {
      // Clean data based on identification type
      const cleanData = { ...data };
      
      if (data.identificationType === "rsa") {
        // RSA ID mode: clear passport fields, clean ID number
        cleanData.passportNumber = "";
        cleanData.idNumber = cleanIdNumber(data.idNumber || "");
        // Date of birth is optional for RSA ID
      } else if (data.identificationType === "passport") {
        // Passport mode: clear ID number
        cleanData.idNumber = "";
        // Passport number and date of birth are required
      }
      
      // Convert boolean to string for database compatibility
      (cleanData as any).childResidesWith = data.childResidesWith ? "yes" : "no";
      
      // Remove the identificationType field from the data sent to the server
      const { identificationType, ...serverData } = cleanData;
      
      return await apiRequest(`/api/parents/${parentId}`, {
        method: "PUT",
        body: JSON.stringify(serverData),
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Parent details updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/parents'] });
      queryClient.invalidateQueries({ queryKey: [`/api/parents/${parentId}`] });
      
      // Check for returnTo parameter for TPN integration
      const urlParams = new URLSearchParams(window.location.search);
      const returnTo = urlParams.get('returnTo');
      if (returnTo) {
        window.location.href = returnTo;
      } else {
        setLocation("/parents");
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update parent details",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EditParentFormData) => {
    updateMutation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-300 rounded w-48"></div>
          <div className="h-96 bg-gray-300 rounded"></div>
        </div>
      </div>
    );
  }

  if (error || !parent) {
    return (
      <div className="p-6">
        <div className="text-center py-12">
          <User className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-600 mb-2">Parent not found</h3>
          <p className="text-gray-500 mb-4">The parent you're looking for doesn't exist.</p>
          <Button onClick={() => setLocation("/parents")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Parents
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="outline" onClick={() => setLocation("/parents")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Parents
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Edit Parent</h1>
            <p className="text-gray-600">Update parent information and details</p>
          </div>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Title</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-title">
                          <SelectValue placeholder="Select title" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Mr">Mr</SelectItem>
                        <SelectItem value="Mrs">Mrs</SelectItem>
                        <SelectItem value="Ms">Ms</SelectItem>
                        <SelectItem value="Dr">Dr</SelectItem>
                        <SelectItem value="Prof">Prof</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name *</FormLabel>
                    <FormControl>
                      <Input data-testid="input-firstName" placeholder="First name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Name *</FormLabel>
                    <FormControl>
                      <Input data-testid="input-lastName" placeholder="Last name" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email *</FormLabel>
                    <FormControl>
                      <Input data-testid="input-email" type="email" placeholder="Email address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input data-testid="input-phone" placeholder="Phone number" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="relationship"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Relationship *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-relationship">
                          <SelectValue placeholder="Select relationship" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="Mother">Mother</SelectItem>
                        <SelectItem value="Father">Father</SelectItem>
                        <SelectItem value="Guardian">Guardian</SelectItem>
                        <SelectItem value="Stepmother">Stepmother</SelectItem>
                        <SelectItem value="Stepfather">Stepfather</SelectItem>
                        <SelectItem value="Grandmother">Grandmother</SelectItem>
                        <SelectItem value="Grandfather">Grandfather</SelectItem>
                        <SelectItem value="Aunt">Aunt</SelectItem>
                        <SelectItem value="Uncle">Uncle</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Identity & Personal Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Identity & Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Identification Type Toggle */}
              <FormField
                control={form.control}
                name="identificationType"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel className="text-base font-medium">Identification Type</FormLabel>
                    <FormDescription>
                      TPN requires either a valid RSA ID, or a Passport + Date of Birth.
                    </FormDescription>
                    <FormControl>
                      <RadioGroup 
                        onValueChange={field.onChange}
                        value={field.value}
                        className="flex flex-row space-x-6"
                        data-testid="radio-identificationType"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="rsa" id="rsa" />
                          <label htmlFor="rsa" className="text-sm font-medium cursor-pointer">
                            RSA ID
                          </label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="passport" id="passport" />
                          <label htmlFor="passport" className="text-sm font-medium cursor-pointer">
                            Passport
                          </label>
                        </div>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Conditional Fields Based on Identification Type */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {form.watch("identificationType") === "rsa" ? (
                  <>
                    {/* RSA ID Number Field */}
                    <FormField
                      control={form.control}
                      name="idNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>RSA ID Number *</FormLabel>
                          <FormControl>
                            <Input 
                              data-testid="input-idNumber" 
                              placeholder="1234567890123"
                              maxLength={13}
                              {...field}
                              onChange={(e) => {
                                // Format ID number as user types
                                const value = e.target.value.replace(/\s/g, '');
                                if (value.length <= 13 && /^\d*$/.test(value)) {
                                  const formatted = value.length > 6 ? 
                                    `${value.substring(0, 6)} ${value.substring(6)}` : value;
                                  field.onChange(value); // Store raw digits
                                  e.target.value = formatted; // Display formatted
                                }
                              }}
                            />
                          </FormControl>
                          <FormDescription className="text-xs">
                            Enter your 13-digit South African ID number
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    {/* Date of Birth (Optional for RSA ID) */}
                    <FormField
                      control={form.control}
                      name="dateOfBirth"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date of Birth</FormLabel>
                          <FormControl>
                            <Input data-testid="input-dateOfBirth" type="date" {...field} />
                          </FormControl>
                          <FormDescription className="text-xs">
                            Optional - can be derived from ID number
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                ) : (
                  <>
                    {/* Passport Number Field */}
                    <FormField
                      control={form.control}
                      name="passportNumber"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Passport Number *</FormLabel>
                          <FormControl>
                            <Input 
                              data-testid="input-passportNumber" 
                              placeholder="Enter passport number"
                              value={field.value || ""}
                              onChange={field.onChange}
                              onBlur={field.onBlur}
                              disabled={field.disabled}
                              ref={field.ref}
                            />
                          </FormControl>
                          <FormDescription className="text-xs">
                            Enter your passport number
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    {/* Date of Birth (Required for Passport) */}
                    <FormField
                      control={form.control}
                      name="dateOfBirth"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Date of Birth *</FormLabel>
                          <FormControl>
                            <Input data-testid="input-dateOfBirth" type="date" {...field} />
                          </FormControl>
                          <FormDescription className="text-xs">
                            Required when using passport
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </>
                )}
              </div>

              {/* Additional Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="nationality"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nationality</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-nationality">
                            <SelectValue placeholder="Select nationality" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {nationalities.map((nationality) => (
                            <SelectItem key={nationality} value={nationality}>
                              {nationality}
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
                  name="maritalStatus"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Marital Status</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-maritalStatus">
                            <SelectValue placeholder="Select marital status" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {maritalStatusOptions.map((option) => (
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

                <FormField
                  control={form.control}
                  name="occupation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Occupation</FormLabel>
                      <FormControl>
                        <Input data-testid="input-occupation" placeholder="Occupation" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="childResidesWith"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Child Resides With Parent</FormLabel>
                        <p className="text-sm text-gray-600">Does the child live with this parent?</p>
                      </div>
                      <FormControl>
                        <Switch
                          data-testid="switch-childResidesWith"
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Address Information */}
          <Card>
            <CardHeader>
              <CardTitle>Address Information</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4">
              <FormField
                control={form.control}
                name="addressLine1"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address Line 1</FormLabel>
                    <FormControl>
                      <Input data-testid="input-addressLine1" placeholder="Street address" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="addressLine2"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address Line 2</FormLabel>
                    <FormControl>
                      <Input data-testid="input-addressLine2" placeholder="Apartment, unit, etc. (optional)" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="addressLine3"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address Line 3</FormLabel>
                    <FormControl>
                      <Input data-testid="input-addressLine3" placeholder="Additional address info (optional)" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="postalCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Postal Code</FormLabel>
                      <FormControl>
                        <Input data-testid="input-postalCode" placeholder="Postal code" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="province"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Province/State</FormLabel>
                      <FormControl>
                        <Input data-testid="input-province" placeholder="Province or state" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </CardContent>
          </Card>

          {/* Status */}
          <Card>
            <CardHeader>
              <CardTitle>Status</CardTitle>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Parent Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger data-testid="select-status">
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="archived">Archived</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          {/* Submit Button */}
          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLocation("/parents")}
              disabled={updateMutation.isPending}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={updateMutation.isPending}
              data-testid="button-save"
            >
              <Save className="w-4 h-4 mr-2" />
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}