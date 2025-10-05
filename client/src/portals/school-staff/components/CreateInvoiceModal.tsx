import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CalendarIcon, Plus, Trash2, Calculator } from "lucide-react";
import { format, addDays } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

// Invoice form schema
const invoiceLineSchema = z.object({
  itemId: z.string().optional(),
  description: z.string().min(1, "Description is required"),
  quantity: z.number().min(0.01, "Quantity must be greater than 0"),
  unitPrice: z.number().min(0, "Unit price must be positive"),
  amount: z.number().min(0, "Amount must be positive"),
});

const createInvoiceSchema = z.object({
  contactId: z.string().min(1, "Contact is required"),
  reference: z.string().optional(),
  issueDate: z.string().min(1, "Issue date is required"),
  dueDate: z.string().min(1, "Due date is required"),
  notes: z.string().optional(),
  lines: z.array(invoiceLineSchema).min(1, "At least one line item is required"),
});

type CreateInvoiceForm = z.infer<typeof createInvoiceSchema>;

interface FinanceContact {
  id: string;
  name: string;
  email: string;
  defaultTermsDays: number;
}

interface FinanceItem {
  id: string;
  code: string;
  name: string;
  description: string;
  unitPrice: number;
  isActive: boolean;
}

interface CreateInvoiceModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function CreateInvoiceModal({ open, onOpenChange }: CreateInvoiceModalProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedContact, setSelectedContact] = useState<FinanceContact | null>(null);

  // Load contacts and items
  const { data: contacts } = useQuery<FinanceContact[]>({
    queryKey: ["/api/finance/contacts"],
    enabled: open,
  });

  const { data: items } = useQuery<FinanceItem[]>({
    queryKey: ["/api/finance/items"],
    enabled: open,
  });

  // Load finance settings to check VAT exemption
  const { data: financeSettings } = useQuery<{
    id: string;
    defaultTaxCode: string;
    currency: string;
  }>({
    queryKey: ["/api/finance/settings"],
    enabled: open,
  });

  const form = useForm<CreateInvoiceForm>({
    resolver: zodResolver(createInvoiceSchema),
    defaultValues: {
      contactId: "",
      reference: "",
      issueDate: format(new Date(), "yyyy-MM-dd"),
      dueDate: format(addDays(new Date(), 30), "yyyy-MM-dd"),
      notes: "",
      lines: [
        {
          description: "",
          quantity: 1,
          unitPrice: 0,
          amount: 0,
        },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "lines",
  });

  const watchedLines = form.watch("lines");
  const watchedContactId = form.watch("contactId");

  // Update contact and due date when contact changes
  const handleContactChange = (contactId: string) => {
    const contact = contacts?.find((c) => c.id === contactId);
    if (contact) {
      setSelectedContact(contact);
      const issueDate = form.getValues("issueDate");
      if (issueDate) {
        const dueDate = addDays(new Date(issueDate), contact.defaultTermsDays);
        form.setValue("dueDate", format(dueDate, "yyyy-MM-dd"));
      }
    }
  };

  // Update line amount when quantity or unit price changes
  const updateLineAmount = (index: number) => {
    const line = watchedLines[index];
    if (line) {
      const quantity = Number(line.quantity) || 0;
      const unitPrice = Number(line.unitPrice) || 0;
      const amount = quantity * unitPrice;
      
      // Ensure the amount is a valid number
      const validAmount = isNaN(amount) ? 0 : amount;
      form.setValue(`lines.${index}.amount`, validAmount);
    }
  };

  // Handle item selection for a line
  const handleItemSelect = (index: number, itemId: string) => {
    const item = items?.find((i) => i.id === itemId);
    if (item) {
      form.setValue(`lines.${index}.itemId`, itemId);
      form.setValue(`lines.${index}.description`, `${item.code} - ${item.name}`);
      form.setValue(`lines.${index}.unitPrice`, item.unitPrice / 100); // Convert cents to rands
      updateLineAmount(index);
    }
  };

  // Calculate totals
  const subtotal = watchedLines.reduce((sum, line) => sum + (line.amount || 0), 0);
  const isVatExempt = financeSettings?.defaultTaxCode === 'EXEMPT';
  const vatRate = isVatExempt ? 0 : 0.15; // Use 0% VAT if exempt, otherwise 15%
  const vatAmount = subtotal * vatRate;
  const total = subtotal + vatAmount;

  // Create invoice mutation
  const createInvoiceMutation = useMutation({
    mutationFn: async (data: CreateInvoiceForm) => {
      // Generate invoice number
      const invoiceNumber = `INV-${Date.now()}`;
      
      const invoiceData = {
        number: invoiceNumber,
        contactId: data.contactId,
        reference: data.reference || "",
        issueDate: data.issueDate,
        dueDate: data.dueDate,
        subtotal: Math.round(subtotal * 100), // Convert to cents
        taxTotal: Math.round(vatAmount * 100), // Convert to cents
        total: Math.round(total * 100), // Convert to cents
        amountDue: Math.round(total * 100), // Convert to cents
        status: "DRAFT",
        notes: data.notes || "",
        lines: data.lines.map((line, index) => ({
          lineNumber: index + 1,
          itemId: line.itemId || null,
          description: line.description,
          quantity: line.quantity,
          unitPrice: Math.round((line.unitPrice || 0) * 100), // Convert to cents
          lineTotal: Math.round((line.amount || 0) * 100), // Convert to cents
          accountId: "default-account", // Will be handled by backend
          taxCode: isVatExempt ? "EXEMPT" : "STANDARD",
          taxAmount: Math.round(((line.amount || 0) * vatRate) * 100), // Use dynamic VAT rate in cents
          sortOrder: index + 1,
        })),
      };

      return apiRequest("/api/finance/invoices", {
        method: "POST",
        body: JSON.stringify(invoiceData),
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Invoice created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/finance/invoices"] });
      queryClient.invalidateQueries({ queryKey: ["/api/finance/dashboard"] });
      onOpenChange(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create invoice",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: CreateInvoiceForm) => {
    createInvoiceMutation.mutate(data);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-ZA', {
      style: 'currency',
      currency: 'ZAR'
    }).format(amount);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Invoice</DialogTitle>
          <DialogDescription>
            Create a new invoice for your school's finance records
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Contact Selection */}
              <FormField
                control={form.control}
                name="contactId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contact *</FormLabel>
                    <Select 
                      onValueChange={(value) => {
                        field.onChange(value);
                        handleContactChange(value);
                      }}
                      value={field.value}
                      data-testid="select-contact"
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a contact" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {contacts?.map((contact) => (
                          <SelectItem key={contact.id} value={contact.id}>
                            {contact.name} ({contact.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Reference */}
              <FormField
                control={form.control}
                name="reference"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reference</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-reference" placeholder="Optional reference" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Issue Date */}
              <FormField
                control={form.control}
                name="issueDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Issue Date *</FormLabel>
                    <FormControl>
                      <Input 
                        {...field} 
                        type="date" 
                        data-testid="input-issue-date"
                        onChange={(e) => {
                          field.onChange(e);
                          // Update due date when issue date changes
                          if (selectedContact && e.target.value) {
                            const dueDate = addDays(new Date(e.target.value), selectedContact.defaultTermsDays);
                            form.setValue("dueDate", format(dueDate, "yyyy-MM-dd"));
                          }
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Due Date */}
              <FormField
                control={form.control}
                name="dueDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Due Date *</FormLabel>
                    <FormControl>
                      <Input {...field} type="date" data-testid="input-due-date" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Contact Info Display */}
            {selectedContact && (
              <Card>
                <CardContent className="p-4">
                  <h4 className="font-medium mb-2">Contact Details</h4>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    <p><strong>Name:</strong> {selectedContact.name}</p>
                    <p><strong>Email:</strong> {selectedContact.email}</p>
                    <p><strong>Payment Terms:</strong> {selectedContact.defaultTermsDays} days</p>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Line Items */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">Line Items</h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({
                    description: "",
                    quantity: 1,
                    unitPrice: 0,
                    amount: 0,
                  })}
                  data-testid="button-add-line"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Line
                </Button>
              </div>

              {fields.map((field, index) => (
                <Card key={field.id}>
                  <CardContent className="p-4">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                      {/* Item Selection */}
                      <div className="md:col-span-3">
                        <label className="text-sm font-medium">Item (Optional)</label>
                        <Select onValueChange={(value) => handleItemSelect(index, value)}>
                          <SelectTrigger className="mt-1">
                            <SelectValue placeholder="Select item" />
                          </SelectTrigger>
                          <SelectContent>
                            {items?.filter(item => item.isActive).map((item) => (
                              <SelectItem key={item.id} value={item.id}>
                                {item.code} - {item.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Description */}
                      <div className="md:col-span-4">
                        <FormField
                          control={form.control}
                          name={`lines.${index}.description`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Description *</FormLabel>
                              <FormControl>
                                <Input {...field} data-testid={`input-description-${index}`} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Quantity */}
                      <div className="md:col-span-2">
                        <FormField
                          control={form.control}
                          name={`lines.${index}.quantity`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Qty *</FormLabel>
                              <FormControl>
                                <Input 
                                  {...field}
                                  type="number"
                                  step="1"
                                  min="0"
                                  data-testid={`input-quantity-${index}`}
                                  onChange={(e) => {
                                    field.onChange(parseInt(e.target.value) || 0);
                                    setTimeout(() => updateLineAmount(index), 0);
                                  }}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Unit Price */}
                      <div className="md:col-span-2">
                        <FormField
                          control={form.control}
                          name={`lines.${index}.unitPrice`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Unit Price *</FormLabel>
                              <FormControl>
                                <Input 
                                  {...field}
                                  type="number"
                                  step="0.01"
                                  min="0"
                                  data-testid={`input-unit-price-${index}`}
                                  onChange={(e) => {
                                    field.onChange(parseFloat(e.target.value) || 0);
                                    setTimeout(() => updateLineAmount(index), 0);
                                  }}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Amount (readonly) */}
                      <div className="md:col-span-1">
                        <label className="text-sm font-medium">Amount</label>
                        <div className="mt-1 p-2 bg-gray-50 dark:bg-gray-800 rounded border text-sm font-medium">
                          {formatCurrency(watchedLines[index]?.amount || 0)}
                        </div>
                      </div>

                      {/* Remove Button */}
                      {fields.length > 1 && (
                        <div className="md:col-span-12 flex justify-end">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => remove(index)}
                            data-testid={`button-remove-line-${index}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Invoice Totals */}
            <Card>
              <CardContent className="p-4">
                <div className="flex justify-end">
                  <div className="w-64 space-y-2">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span className="font-medium">{formatCurrency(subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>VAT (15%):</span>
                      <span className="font-medium">{formatCurrency(vatAmount)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-lg font-bold">
                      <span>Total:</span>
                      <span>{formatCurrency(total)}</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Notes */}
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea 
                      {...field} 
                      data-testid="textarea-notes"
                      placeholder="Optional notes for this invoice"
                      rows={3}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                data-testid="button-cancel"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={createInvoiceMutation.isPending}
                data-testid="button-create-invoice"
              >
                {createInvoiceMutation.isPending ? "Creating..." : "Create Invoice"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}