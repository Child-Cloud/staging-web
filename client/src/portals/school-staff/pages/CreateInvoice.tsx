import { parseJsonSafe } from "@/lib/http";
import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Plus, Trash2, Save, X } from "lucide-react";
import { format } from "date-fns";

interface FinanceContact {
  id: string;
  name: string;
  email: string;
  phone: string;
  defaultTermsDays: number;
  isActive: boolean;
}

interface FinanceItem {
  id: string;
  code: string;
  name: string;
  description: string;
  unitPrice: number;
  isActive: boolean;
}

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  grade: string;
}

interface InvoiceLine {
  id: string;
  itemId: string;
  studentId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export default function CreateInvoice() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [selectedContactId, setSelectedContactId] = useState<string>("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [applyingToSiblings, setApplyingToSiblings] = useState<number | null>(null); // Track which line is being applied
  const [dueDate, setDueDate] = useState<string>(() => {
    const date = new Date();
    date.setDate(date.getDate() + 30); // Default to 30 days from now
    return date.toISOString().split('T')[0];
  });
  const [notes, setNotes] = useState<string>("");
  const [terms, setTerms] = useState<string>("Payment due within 30 days");
  const [invoiceLines, setInvoiceLines] = useState<InvoiceLine[]>([{
    id: '1',
    itemId: '',
    studentId: '',
    description: '',
    quantity: 1,
    unitPrice: 0,
    lineTotal: 0
  }]);

  // Fetch finance contacts
  const { data: contacts = [], isLoading: contactsLoading } = useQuery<FinanceContact[]>({
    queryKey: ['/api/finance/contacts'],
  });

  // Fetch finance items
  const { data: items = [], isLoading: itemsLoading } = useQuery<FinanceItem[]>({
    queryKey: ['/api/finance/items'],
  });

  // Fetch family summary which includes children/students data
  const { data: familyData, isLoading: studentsLoading } = useQuery({
    queryKey: ['/api/finance/contacts', selectedContactId, 'family-summary'],
    enabled: !!selectedContactId,
  });

  // Extract students from family data
  const students = (familyData as any)?.children?.map((child: any) => ({
    id: child.studentId,
    firstName: child.name.split(' ')[0] || child.name,
    lastName: child.name.split(' ').slice(1).join(' ') || '',
    grade: 'Not specified', // We don't get grade from family summary
  })) || [];


  // Create invoice mutation
  const createInvoiceMutation = useMutation({
    mutationFn: async (invoiceData: any) => {
      return apiRequest('/api/finance/invoices', {
        method: 'POST',
        body: JSON.stringify(invoiceData),
      });
    },
    onSuccess: (data) => {
      toast({
        title: "Invoice Created",
        description: `Invoice ${data.number} has been created successfully.`,
      });
      setLocation('/finance?tab=invoices');
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create invoice",
        variant: "destructive",
      });
    },
  });

  const handleContactChange = (contactId: string) => {
    setSelectedContactId(contactId);
    setSelectedStudentIds([]); // Clear selected students when contact changes
    // Clear existing invoice lines when contact changes
    setInvoiceLines([{
      id: '1',
      itemId: '',
      studentId: '',
      description: '',
      quantity: 1,
      unitPrice: 0,
      lineTotal: 0
    }]);
  };

  // Student selection handlers
  const handleStudentToggle = (studentId: string) => {
    setSelectedStudentIds(prev => 
      prev.includes(studentId) 
        ? prev.filter(id => id !== studentId)
        : [...prev, studentId]
    );
  };

  const selectAllStudents = () => {
    setSelectedStudentIds(students.map(s => s.id));
  };

  const clearAllStudents = () => {
    setSelectedStudentIds([]);
  };

  // Function to apply a line to selected siblings with proper duplicate detection
  const applyLineToSelectedSiblings = async (lineIndex: number) => {
    // Prevent multiple simultaneous applications
    if (applyingToSiblings !== null) return;
    
    setApplyingToSiblings(lineIndex);
    
    try {
      const currentLine = invoiceLines[lineIndex];
      if (!currentLine.itemId || selectedStudentIds.length === 0) {
        toast({
          title: "Cannot apply to siblings",
          description: "Please select a finance item and at least one sibling.",
          variant: "destructive"
        });
        return;
      }

      // Create a set of existing (studentId, itemId) combinations for duplicate detection
    const existingCombinations = new Set(
      invoiceLines.map(line => `${line.studentId}-${line.itemId}`)
    );

    // Handle case where current line has no student assigned and only one sibling selected
    if (!currentLine.studentId && selectedStudentIds.length === 1) {
      const studentId = selectedStudentIds[0];
      const comboKey = `${studentId}-${currentLine.itemId}`;
      
      if (!existingCombinations.has(comboKey)) {
        // Auto-assign the selected student to current line instead of creating new one
        handleLineChange(lineIndex, 'studentId', studentId);
        toast({
          title: "Student assigned",
          description: "The selected child has been assigned to this line item.",
          variant: "default"
        });
        return;
      }
    }

    // Filter selected students to avoid duplicates
    const studentsToCreate = selectedStudentIds.filter(studentId => {
      const comboKey = `${studentId}-${currentLine.itemId}`;
      return !existingCombinations.has(comboKey);
    });

    if (studentsToCreate.length === 0) {
      toast({
        title: "No new lines to create",
        description: "All selected siblings already have this line item assigned.",
        variant: "default"
      });
      return;
    }

    // Create new lines only for students who don't already have this item
    const newLines = studentsToCreate.map(studentId => ({
      id: `line-${Date.now()}-${Math.random()}`,
      itemId: currentLine.itemId,
      studentId: studentId,
      description: currentLine.description,
      quantity: currentLine.quantity,
      unitPrice: currentLine.unitPrice,
      lineTotal: currentLine.lineTotal
    }));

    // Add the new lines to the invoice
    setInvoiceLines(prev => [...prev, ...newLines]);

    const skippedCount = selectedStudentIds.length - studentsToCreate.length;
    const message = skippedCount > 0 
      ? `Created ${newLines.length} new line items. Skipped ${skippedCount} duplicate(s).`
      : `Created ${newLines.length} new line items for selected siblings.`;
    
    toast({
      title: "Lines applied successfully",
      description: message,
      variant: "default"
    });
    } finally {
      setApplyingToSiblings(null);
    }
  };

  const handleItemChange = (lineIndex: number, itemId: string) => {
    const item = items.find(i => i.id === itemId);
    if (item) {
      const updatedLines = [...invoiceLines];
      updatedLines[lineIndex] = {
        ...updatedLines[lineIndex],
        itemId: itemId,
        description: item.description,
        unitPrice: item.unitPrice / 100, // Convert from cents to rands for display
        lineTotal: updatedLines[lineIndex].quantity * (item.unitPrice / 100)
      };
      setInvoiceLines(updatedLines);
    }
  };

  const handleLineChange = (lineIndex: number, field: keyof InvoiceLine, value: any) => {
    const updatedLines = [...invoiceLines];
    updatedLines[lineIndex] = {
      ...updatedLines[lineIndex],
      [field]: value
    };

    // Recalculate line total for quantity/unitPrice changes
    if (field === 'quantity' || field === 'unitPrice') {
      const quantity = field === 'quantity' ? Number(value) : updatedLines[lineIndex].quantity;
      const unitPrice = field === 'unitPrice' ? Number(value) : updatedLines[lineIndex].unitPrice;
      updatedLines[lineIndex].lineTotal = quantity * unitPrice;
    }

    setInvoiceLines(updatedLines);
  };

  const addLine = () => {
    const newLineId = (invoiceLines.length + 1).toString();
    setInvoiceLines([...invoiceLines, {
      id: newLineId,
      itemId: '',
      studentId: '',
      description: '',
      quantity: 1,
      unitPrice: 0,
      lineTotal: 0
    }]);
  };

  const removeLine = (lineIndex: number) => {
    if (invoiceLines.length > 1) {
      const updatedLines = invoiceLines.filter((_, index) => index !== lineIndex);
      setInvoiceLines(updatedLines);
    }
  };

  const handleSubmit = () => {
    // Validation
    if (!selectedContactId) {
      toast({
        title: "Error",
        description: "Please select a family/contact",
        variant: "destructive",
      });
      return;
    }

    if (invoiceLines.some(line => !line.studentId)) {
      toast({
        title: "Error", 
        description: "Please assign each line item to a specific child",
        variant: "destructive",
      });
      return;
    }

    if (invoiceLines.some(line => !line.description || line.lineTotal <= 0)) {
      toast({
        title: "Error",
        description: "Please ensure all line items have descriptions and positive amounts",
        variant: "destructive",
      });
      return;
    }

    // Prepare invoice data
    const totalAmount = invoiceLines.reduce((sum, line) => sum + line.lineTotal, 0);
    
    const invoiceData = {
      contactId: selectedContactId,
      number: `INV-${Date.now()}`, // Generate unique invoice number
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: dueDate,
      currency: 'ZAR',
      status: 'SENT',
      subtotal: Math.round(totalAmount * 100), // Convert to cents
      taxTotal: 0, // Assuming VAT exempt
      total: Math.round(totalAmount * 100), // Convert to cents
      amountDue: Math.round(totalAmount * 100), // Convert to cents
      notes: notes,
      terms: terms,
      lines: invoiceLines.map(line => ({
        studentId: line.studentId,
        description: line.description,
        quantity: line.quantity,
        unitPrice: Math.round(line.unitPrice * 100), // Convert to cents
        lineTotal: Math.round(line.lineTotal * 100), // Convert to cents
        taxCode: 'EXEMPT' // Assuming VAT exempt
      }))
    };

    createInvoiceMutation.mutate(invoiceData);
  };

  const totalAmount = invoiceLines.reduce((sum, line) => sum + line.lineTotal, 0);

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => setLocation('/finance?tab=invoices')}
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Finance
          </Button>
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-page-title">Create New Invoice</h1>
            <p className="text-gray-600">Select a family and assign line items to specific children</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={() => setLocation('/finance?tab=invoices')}
            data-testid="button-cancel"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={createInvoiceMutation.isPending || !selectedContactId}
            data-testid="button-create-invoice"
          >
            <Save className="w-4 h-4 mr-2" />
            {createInvoiceMutation.isPending ? 'Creating...' : 'Create Invoice'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Invoice Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contact Selection */}
          <Card>
            <CardHeader>
              <CardTitle>Invoice Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="contact" data-testid="label-contact">Family/Contact *</Label>
                <Select value={selectedContactId} onValueChange={handleContactChange}>
                  <SelectTrigger data-testid="select-contact">
                    <SelectValue placeholder="Select a family..." />
                  </SelectTrigger>
                  <SelectContent>
                    {contacts.filter(c => c.isActive).map(contact => (
                      <SelectItem key={contact.id} value={contact.id} data-testid={`option-contact-${contact.id}`}>
                        {contact.name} ({contact.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="dueDate" data-testid="label-due-date">Due Date *</Label>
                  <Input
                    id="dueDate"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    data-testid="input-due-date"
                  />
                </div>
                <div>
                  <Label htmlFor="total" data-testid="label-total">Total Amount</Label>
                  <Input
                    id="total"
                    value={`R${totalAmount.toFixed(2)}`}
                    disabled
                    className="bg-gray-100"
                    data-testid="input-total"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="notes" data-testid="label-notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any notes for this invoice..."
                  data-testid="textarea-notes"
                />
              </div>

              <div>
                <Label htmlFor="terms" data-testid="label-terms">Payment Terms</Label>
                <Input
                  id="terms"
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  placeholder="Payment terms..."
                  data-testid="input-terms"
                />
              </div>
            </CardContent>
          </Card>

          {/* Sibling Selection */}
          {selectedContactId && students.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Select Siblings for Quick Assignment</CardTitle>
                <p className="text-sm text-gray-600">Choose which children you want to create line items for. You can apply line items to selected siblings with one click.</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Student Selection */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Available Children</Label>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={selectAllStudents}
                        disabled={selectedStudentIds.length === students.length}
                        data-testid="button-select-all-students"
                      >
                        Select All
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={clearAllStudents}
                        disabled={selectedStudentIds.length === 0}
                        data-testid="button-clear-all-students"
                      >
                        Clear All
                      </Button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {students.map((student: any) => (
                      <div key={student.id} className="flex items-center space-x-3">
                        <Checkbox
                          id={`student-${student.id}`}
                          checked={selectedStudentIds.includes(student.id)}
                          onCheckedChange={() => handleStudentToggle(student.id)}
                          data-testid={`checkbox-student-${student.id}`}
                        />
                        <Label
                          htmlFor={`student-${student.id}`}
                          className="flex-1 cursor-pointer"
                          data-testid={`label-student-${student.id}`}
                        >
                          {student.firstName} {student.lastName} ({student.grade})
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Selected Students Display */}
                {selectedStudentIds.length > 0 && (
                  <div className="space-y-2">
                    <Label>Selected Children ({selectedStudentIds.length})</Label>
                    <div className="flex flex-wrap gap-2">
                      {selectedStudentIds.map(studentId => {
                        const student = students.find((s: any) => s.id === studentId);
                        return student ? (
                          <div
                            key={studentId}
                            className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm"
                            data-testid={`chip-student-${studentId}`}
                          >
                            {student.firstName} {student.lastName}
                            <button
                              onClick={() => handleStudentToggle(studentId)}
                              className="ml-1 hover:bg-blue-200 rounded-full p-0.5"
                              data-testid={`button-remove-student-${studentId}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ) : null;
                      })}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Line Items */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Line Items with Child Assignment</CardTitle>
                <Button variant="outline" size="sm" onClick={addLine} data-testid="button-add-line">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Line
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {invoiceLines.map((line, index) => (
                <div key={line.id} className="border rounded-lg p-4 mb-4 last:mb-0">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium">Line Item #{index + 1}</h4>
                    <div className="flex items-center gap-2">
                      {/* Apply to Selected Siblings Button */}
                      {selectedStudentIds.length > 0 && line.itemId && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => applyLineToSelectedSiblings(index)}
                          disabled={applyingToSiblings === index}
                          className="text-blue-600 border-blue-200 hover:bg-blue-50 disabled:opacity-50"
                          data-testid={`button-apply-siblings-${index}`}
                        >
                          <Plus className="w-4 h-4 mr-1" />
                          {applyingToSiblings === index 
                            ? 'Applying...' 
                            : `Apply to ${selectedStudentIds.length} sibling${selectedStudentIds.length > 1 ? 's' : ''}`
                          }
                        </Button>
                      )}
                      {invoiceLines.length > 1 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeLine(index)}
                          className="text-red-600 hover:text-red-800"
                          data-testid={`button-remove-line-${index}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Finance Item Selection */}
                    <div>
                      <Label data-testid={`label-item-${index}`}>Finance Item</Label>
                      <Select
                        value={line.itemId}
                        onValueChange={(itemId) => handleItemChange(index, itemId)}
                      >
                        <SelectTrigger data-testid={`select-item-${index}`}>
                          <SelectValue placeholder="Select an item..." />
                        </SelectTrigger>
                        <SelectContent>
                          {items.filter(i => i.isActive).map(item => (
                            <SelectItem key={item.id} value={item.id} data-testid={`option-item-${item.id}`}>
                              {item.code} - {item.name} (R{(item.unitPrice / 100).toFixed(2)})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Child Selection */}
                    <div>
                      <Label data-testid={`label-student-${index}`}>Assign to Child *</Label>
                      <Select
                        value={line.studentId}
                        onValueChange={(studentId) => handleLineChange(index, 'studentId', studentId)}
                        disabled={!selectedContactId}
                      >
                        <SelectTrigger data-testid={`select-student-${index}`}>
                          <SelectValue placeholder={selectedContactId ? "Select a child..." : "Select family first"} />
                        </SelectTrigger>
                        <SelectContent>
                          {students.map((student: any) => (
                            <SelectItem key={student.id} value={student.id} data-testid={`option-student-${student.id}`}>
                              {student.firstName} {student.lastName} ({student.grade})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Description */}
                    <div className="md:col-span-2">
                      <Label data-testid={`label-description-${index}`}>Description *</Label>
                      <Input
                        value={line.description}
                        onChange={(e) => handleLineChange(index, 'description', e.target.value)}
                        placeholder="Description of the charge..."
                        data-testid={`input-description-${index}`}
                      />
                    </div>

                    {/* Quantity */}
                    <div>
                      <Label data-testid={`label-quantity-${index}`}>Quantity</Label>
                      <Input
                        type="number"
                        min="1"
                        value={line.quantity}
                        onChange={(e) => handleLineChange(index, 'quantity', Number(e.target.value))}
                        data-testid={`input-quantity-${index}`}
                      />
                    </div>

                    {/* Unit Price */}
                    <div>
                      <Label data-testid={`label-unit-price-${index}`}>Unit Price (R)</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={line.unitPrice}
                        onChange={(e) => handleLineChange(index, 'unitPrice', Number(e.target.value))}
                        data-testid={`input-unit-price-${index}`}
                      />
                    </div>

                    {/* Line Total */}
                    <div className="md:col-span-2">
                      <Label data-testid={`label-line-total-${index}`}>Line Total</Label>
                      <Input
                        value={`R${line.lineTotal.toFixed(2)}`}
                        disabled
                        className="bg-gray-100 font-medium"
                        data-testid={`input-line-total-${index}`}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Summary Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Invoice Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between" data-testid="summary-subtotal">
                <span>Subtotal:</span>
                <span>R{totalAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-600" data-testid="summary-vat">
                <span>VAT (Exempt):</span>
                <span>R0.00</span>
              </div>
              <hr />
              <div className="flex justify-between font-bold text-lg" data-testid="summary-total">
                <span>Total:</span>
                <span>R{totalAmount.toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>

          {selectedContactId && students.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Children in Family</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {students.map(student => (
                    <div key={student.id} className="flex items-center justify-between text-sm">
                      <span data-testid={`student-name-${student.id}`}>
                        {student.firstName} {student.lastName}
                      </span>
                      <span className="text-gray-500" data-testid={`student-grade-${student.id}`}>
                        {student.grade}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}