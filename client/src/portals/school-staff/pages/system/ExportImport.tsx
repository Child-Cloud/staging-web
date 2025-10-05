import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Download, Upload, Info, Shield, Clock, ShieldQuestion, FileText, AlertTriangle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ExportImport() {
  // Export state
  const [dataType, setDataType] = useState("");
  const [format, setFormat] = useState("");
  const [dateRange, setDateRange] = useState("");
  const [schoolFilter, setSchoolFilter] = useState("");
  const [includePhotos, setIncludePhotos] = useState(false);
  const [anonymize, setAnonymize] = useState(false);
  const [includeInactive, setIncludeInactive] = useState(false);

  // Import state
  const [importType, setImportType] = useState("");
  const [importFormat, setImportFormat] = useState("");
  const [validateOnly, setValidateOnly] = useState(false);
  const [updateExisting, setUpdateExisting] = useState(false);
  const [createNew, setCreateNew] = useState(true);

  const { toast } = useToast();

  const handleExport = () => {
    if (!dataType || !format) {
      toast({
        title: "Missing Information",
        description: "Please select both data type and format before exporting.",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Export Started",
      description: "Your export is being generated. You'll receive a download link shortly.",
    });

    console.log("Export parameters:", {
      dataType,
      format,
      dateRange,
      schoolFilter,
      includePhotos,
      anonymize,
      includeInactive,
    });
  };

  const handleImport = () => {
    if (!importType || !importFormat) {
      toast({
        title: "Missing Information",
        description: "Please select both import type and format before importing.",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Import Validation Started",
      description: validateOnly 
        ? "Validating your import file. You'll see a preview shortly."
        : "Processing your import file. Changes will be applied to the system.",
    });

    console.log("Import parameters:", {
      importType,
      importFormat,
      validateOnly,
      updateExisting,
      createNew,
    });
  };

  const handleDownloadRecent = (exportItem: { name: string; time: string; downloadUrl: string }) => {
    toast({
      title: "Download Started",
      description: `Downloading ${exportItem.name}...`,
    });

    const link = document.createElement('a');
    link.href = exportItem.downloadUrl;
    link.download = exportItem.name.toLowerCase().replace(/\s+/g, '_') + '_export';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const recentExports = [
    { name: "All Students - CSV", time: "2 hours ago", downloadUrl: "#" },
    { name: "Staff Report - PDF", time: "1 day ago", downloadUrl: "#" },
    { name: "Schools Data - Excel", time: "3 days ago", downloadUrl: "#" }
  ];

  const exportGuidelines = [
    { icon: Info, text: "Large exports may take several minutes", color: "text-blue-600" },
    { icon: Shield, text: "All exports are encrypted and secure", color: "text-green-600" },
    { icon: Clock, text: "Export links expire after 24 hours", color: "text-yellow-600" },
    { icon: ShieldQuestion, text: "Respect data privacy regulations", color: "text-blue-600" }
  ];

  const importGuidelines = [
    { icon: AlertTriangle, text: "Always backup data before importing", color: "text-red-600" },
    { icon: FileText, text: "Use provided templates for best results", color: "text-blue-600" },
    { icon: Shield, text: "Data is validated before import", color: "text-green-600" },
    { icon: Info, text: "Test with validation-only mode first", color: "text-yellow-600" }
  ];

  return (
    <section className="p-6">
      <div className="container-fluid">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-gray-900">Export / Import Data</h2>
          <p className="text-gray-600 mt-2">Export data for backup and compliance, or import data from external sources</p>
        </div>

        <Tabs defaultValue="export" className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="export" className="flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export Data
            </TabsTrigger>
            <TabsTrigger value="import" className="flex items-center gap-2">
              <Upload className="w-4 h-4" />
              Import Data
            </TabsTrigger>
          </TabsList>

          <TabsContent value="export">
            <div className="grid grid-cols-1 lg:grid-cols-8 gap-6">
              <div className="lg:col-span-5">
                <Card>
                  <CardHeader>
                    <CardTitle>Export Options</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="dataType">Data Type</Label>
                        <Select value={dataType} onValueChange={setDataType}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select data type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Data</SelectItem>
                            <SelectItem value="schools">Schools Only</SelectItem>
                            <SelectItem value="staff">Staff Only</SelectItem>
                            <SelectItem value="students">Students Only</SelectItem>
                            <SelectItem value="parents">Parents Only</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label htmlFor="format">Format</Label>
                        <Select value={format} onValueChange={setFormat}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select format" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="csv">CSV</SelectItem>
                            <SelectItem value="xlsx">Excel (XLSX)</SelectItem>
                            <SelectItem value="json">JSON</SelectItem>
                            <SelectItem value="pdf">PDF Report</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="dateRange">Date Range</Label>
                        <Select value={dateRange} onValueChange={setDateRange}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select date range" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Time</SelectItem>
                            <SelectItem value="30days">Last 30 Days</SelectItem>
                            <SelectItem value="3months">Last 3 Months</SelectItem>
                            <SelectItem value="1year">Last Year</SelectItem>
                            <SelectItem value="custom">Custom Range</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label htmlFor="schoolFilter">School Filter</Label>
                        <Select value={schoolFilter} onValueChange={setSchoolFilter}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select school" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Schools</SelectItem>
                            <SelectItem value="greenfield">Greenfield Primary</SelectItem>
                            <SelectItem value="sunshine">Sunshine Academy</SelectItem>
                            <SelectItem value="rivervalley">River Valley School</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label>Additional Options</Label>
                      <div className="space-y-3 mt-2">
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="includePhotos" 
                            checked={includePhotos}
                            onCheckedChange={(checked) => setIncludePhotos(checked === true)}
                          />
                          <Label htmlFor="includePhotos" className="text-sm">
                            Include Profile Photos
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="anonymize" 
                            checked={anonymize}
                            onCheckedChange={(checked) => setAnonymize(checked === true)}
                          />
                          <Label htmlFor="anonymize" className="text-sm">
                            Anonymize Personal Data
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="includeInactive" 
                            checked={includeInactive}
                            onCheckedChange={(checked) => setIncludeInactive(checked === true)}
                          />
                          <Label htmlFor="includeInactive" className="text-sm">
                            Include Inactive Records
                          </Label>
                        </div>
                      </div>
                    </div>

                    <Button 
                      onClick={handleExport}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Generate Export
                    </Button>
                  </CardContent>
                </Card>
              </div>
              
              <div className="lg:col-span-3 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Exports</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {recentExports.map((exportItem, index) => (
                        <div key={index} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
                          <div>
                            <div className="font-semibold text-sm">{exportItem.name}</div>
                            <small className="text-gray-500">{exportItem.time}</small>
                          </div>
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleDownloadRecent(exportItem)}
                            data-testid={`button-download-${index}`}
                          >
                            <Download className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Export Guidelines</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {exportGuidelines.map((guideline, index) => {
                        const Icon = guideline.icon;
                        return (
                          <div key={index} className="flex items-start space-x-2">
                            <Icon className={`w-4 h-4 mt-0.5 ${guideline.color}`} />
                            <span className="text-sm text-gray-600">{guideline.text}</span>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="import">
            <div className="grid grid-cols-1 lg:grid-cols-8 gap-6">
              <div className="lg:col-span-5">
                <Card>
                  <CardHeader>
                    <CardTitle>Import Options</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="importType">Import Type</Label>
                        <Select value={importType} onValueChange={setImportType}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select import type" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="schools">Schools</SelectItem>
                            <SelectItem value="staff">Staff Members</SelectItem>
                            <SelectItem value="students">Students</SelectItem>
                            <SelectItem value="parents">Parents</SelectItem>
                            <SelectItem value="classrooms">Classrooms</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label htmlFor="importFormat">File Format</Label>
                        <Select value={importFormat} onValueChange={setImportFormat}>
                          <SelectTrigger>
                            <SelectValue placeholder="Select format" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="csv">CSV</SelectItem>
                            <SelectItem value="xlsx">Excel (XLSX)</SelectItem>
                            <SelectItem value="json">JSON</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="file">Upload File</Label>
                      <div className="mt-2 flex justify-center px-6 pt-5 pb-6 border-2 border-gray-300 border-dashed rounded-md hover:border-gray-400 transition-colors">
                        <div className="space-y-1 text-center">
                          <Upload className="mx-auto h-12 w-12 text-gray-400" />
                          <div className="flex text-sm text-gray-600">
                            <label
                              htmlFor="file-upload"
                              className="relative cursor-pointer bg-white rounded-md font-medium text-blue-600 hover:text-blue-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-blue-500"
                            >
                              <span>Upload a file</span>
                              <input id="file-upload" name="file-upload" type="file" className="sr-only" />
                            </label>
                            <p className="pl-1">or drag and drop</p>
                          </div>
                          <p className="text-xs text-gray-500">CSV, Excel, or JSON up to 10MB</p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <Label>Import Options</Label>
                      <div className="space-y-3 mt-2">
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="validateOnly" 
                            checked={validateOnly}
                            onCheckedChange={(checked) => setValidateOnly(checked === true)}
                          />
                          <Label htmlFor="validateOnly" className="text-sm">
                            Validation Only (Preview changes without applying)
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="updateExisting" 
                            checked={updateExisting}
                            onCheckedChange={(checked) => setUpdateExisting(checked === true)}
                          />
                          <Label htmlFor="updateExisting" className="text-sm">
                            Update Existing Records
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox 
                            id="createNew" 
                            checked={createNew}
                            onCheckedChange={(checked) => setCreateNew(checked === true)}
                          />
                          <Label htmlFor="createNew" className="text-sm">
                            Create New Records
                          </Label>
                        </div>
                      </div>
                    </div>

                    <Button 
                      onClick={handleImport}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {validateOnly ? "Validate Import" : "Process Import"}
                    </Button>
                  </CardContent>
                </Card>
              </div>
              
              <div className="lg:col-span-3 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Download Templates</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <Button variant="outline" size="sm" className="w-full justify-start">
                        <FileText className="w-4 h-4 mr-2" />
                        Schools Template
                      </Button>
                      <Button variant="outline" size="sm" className="w-full justify-start">
                        <FileText className="w-4 h-4 mr-2" />
                        Staff Template  
                      </Button>
                      <Button variant="outline" size="sm" className="w-full justify-start">
                        <FileText className="w-4 h-4 mr-2" />
                        Students Template
                      </Button>
                      <Button variant="outline" size="sm" className="w-full justify-start">
                        <FileText className="w-4 h-4 mr-2" />
                        Parents Template
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Import Guidelines</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {importGuidelines.map((guideline, index) => {
                        const Icon = guideline.icon;
                        return (
                          <div key={index} className="flex items-start space-x-2">
                            <Icon className={`w-4 h-4 mt-0.5 ${guideline.color}`} />
                            <span className="text-sm text-gray-600">{guideline.text}</span>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}