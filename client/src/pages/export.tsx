
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Download, Info, Shield, Clock, ShieldQuestion } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Export() {
  const [dataType, setDataType] = useState("");
  const [format, setFormat] = useState("");
  const [dateRange, setDateRange] = useState("");
  const [schoolFilter, setSchoolFilter] = useState("");
  const [includePhotos, setIncludePhotos] = useState(false);
  const [anonymize, setAnonymize] = useState(false);
  const [includeInactive, setIncludeInactive] = useState(false);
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

    // Simulate export process
    toast({
      title: "Export Started",
      description: "Your export is being generated. You'll receive a download link shortly.",
    });

    // In a real application, this would make an API call to generate the export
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

  const handleDownloadRecent = (exportItem: { name: string; time: string; downloadUrl: string }) => {
    // In a real application, this would download the actual file
    // For now, we'll simulate the download
    toast({
      title: "Download Started",
      description: `Downloading ${exportItem.name}...`,
    });

    // Simulate file download - in production this would be a real file URL
    const link = document.createElement('a');
    link.href = exportItem.downloadUrl;
    link.download = exportItem.name.toLowerCase().replace(/\s+/g, '_') + '_export';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    console.log("Downloading recent export:", exportItem);
  };

  const recentExports = [
    {
      name: "All Students - CSV",
      time: "2 hours ago",
      downloadUrl: "#"
    },
    {
      name: "Staff Report - PDF",
      time: "1 day ago",
      downloadUrl: "#"
    },
    {
      name: "Schools Data - Excel",
      time: "3 days ago",
      downloadUrl: "#"
    }
  ];

  const guidelines = [
    {
      icon: Info,
      text: "Large exports may take several minutes",
      color: "text-blue-600"
    },
    {
      icon: Shield,
      text: "All exports are encrypted and secure",
      color: "text-green-600"
    },
    {
      icon: Clock,
      text: "Export links expire after 24 hours",
      color: "text-yellow-600"
    },
    {
      icon: ShieldQuestion,
      text: "Respect data privacy regulations",
      color: "text-blue-600"
    }
  ];

  return (
    <section className="p-6">
      <div className="container-fluid">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-gray-900">Data Export</h2>
          <p className="text-gray-600 mt-2">Export data for compliance, reporting, and backup purposes</p>
        </div>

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
                  {guidelines.map((guideline, index) => {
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
      </div>
    </section>
  );
}
