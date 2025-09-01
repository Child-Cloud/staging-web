import { useState, useRef, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Trash2, Upload, Pen, Save, RotateCcw } from 'lucide-react';
import { apiRequest } from '@/lib/queryClient';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

interface DigitalSignatureData {
  id: string;
  staffId: string;
  storagePath: string;
  format: 'svg' | 'png';
  version: number;
  hash: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
  updatedAt: string;
  signedUrl?: string;
}

export function DigitalSignature() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isDrawing, setIsDrawing] = useState(false);
  const [canvasData, setCanvasData] = useState<string>('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadedPreview, setUploadedPreview] = useState<string>('');
  const [activeTab, setActiveTab] = useState('draw');

  // Fetch existing signature
  const { data: signature, isLoading } = useQuery<DigitalSignatureData>({
    queryKey: ['/api/digital-signature'],
    retry: false,
    refetchOnWindowFocus: false,
  });

  // Save signature mutation
  const saveSignatureMutation = useMutation({
    mutationFn: async ({ signatureData, format }: { signatureData: string; format: 'svg' | 'png' }) => {
      return apiRequest('/api/digital-signature', {
        method: 'POST',
        body: { signatureData, format },
      });
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Digital signature saved successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/digital-signature'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to save signature',
        variant: 'destructive',
      });
    },
  });

  // Delete signature mutation
  const deleteSignatureMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('/api/digital-signature', {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Digital signature deleted successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/digital-signature'] });
      clearCanvas();
      setUploadedFile(null);
      setUploadedPreview('');
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete signature',
        variant: 'destructive',
      });
    },
  });

  // Initialize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Set canvas properties
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.fillStyle = 'transparent';
  }, []);

  // Drawing functions
  const startDrawing = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  }, []);

  const draw = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  }, [isDrawing]);

  const stopDrawing = useCallback(() => {
    setIsDrawing(false);
  }, []);

  // Touch event handlers for mobile
  const handleTouchStart = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const touch = e.touches[0];
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setIsDrawing(true);
    ctx.beginPath();
    ctx.moveTo(touch.clientX - rect.left, touch.clientY - rect.top);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();

    const touch = e.touches[0];
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.lineTo(touch.clientX - rect.left, touch.clientY - rect.top);
    ctx.stroke();
  }, [isDrawing]);

  const handleTouchEnd = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    setIsDrawing(false);
  }, []);

  // Canvas operations
  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setCanvasData('');
  };

  const saveDrawnSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Check if canvas is empty
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const isEmpty = imageData.data.every((pixel, index) => index % 4 === 3 ? pixel === 0 : true);
    
    if (isEmpty) {
      toast({
        title: 'Error',
        description: 'Please draw your signature first',
        variant: 'destructive',
      });
      return;
    }

    // Export as PNG
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const base64Data = dataUrl.split(',')[1];

      if (!base64Data) {
        toast({
          title: 'Error',
          description: 'Failed to process signature data',
          variant: 'destructive',
        });
        return;
      }

      saveSignatureMutation.mutate({
        signatureData: base64Data,
        format: 'png'
      });
    } catch (error) {
      console.error('Canvas export error:', error);
      toast({
        title: 'Error',
        description: 'Failed to process signature',
        variant: 'destructive',
      });
    }
  };

  // File upload operations
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/png')) {
      toast({
        title: 'Error',
        description: 'Only PNG files are allowed',
        variant: 'destructive',
      });
      return;
    }

    // Validate file size (1MB)
    if (file.size > 1024 * 1024) {
      toast({
        title: 'Error',
        description: 'File size must be less than 1MB',
        variant: 'destructive',
      });
      return;
    }

    // Validate image dimensions
    const img = new Image();
    img.onload = () => {
      if (img.width > 1000 || img.height > 300) {
        toast({
          title: 'Error',
          description: 'Image dimensions must be 1000×300 pixels or smaller',
          variant: 'destructive',
        });
        return;
      }

      setUploadedFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          setUploadedPreview(e.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    };

    img.src = URL.createObjectURL(file);
  };

  const saveUploadedSignature = () => {
    if (!uploadedFile) {
      toast({
        title: 'Error',
        description: 'Please select a file first',
        variant: 'destructive',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (reader.result) {
        const dataUrl = reader.result as string;
        const base64Data = dataUrl.split(',')[1];

        saveSignatureMutation.mutate({
          signatureData: base64Data,
          format: 'png'
        });
      }
    };
    reader.readAsDataURL(uploadedFile);
  };

  const hasSignature = signature && !isLoading;

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Pen className="h-5 w-5" />
          Digital Signature
        </CardTitle>
        <CardDescription>
          Create or upload your digital signature for use in official documents and report cards.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {hasSignature && (
          <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium">Current Signature</h4>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => deleteSignatureMutation.mutate()}
                  disabled={deleteSignatureMutation.isPending}
                  className="text-red-600"
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete
                </Button>
              </div>
            </div>
            {signature.signedUrl && (
              <div className="border rounded-lg bg-white p-4">
                <img 
                  src={signature.signedUrl} 
                  alt="Current signature" 
                  className="max-h-24 max-w-full object-contain"
                />
              </div>
            )}
            <p className="text-sm text-gray-600 mt-2">
              Format: {signature.format.toUpperCase()} • Version: {signature.version} • 
              Updated: {new Date(signature.updatedAt).toLocaleDateString()}
            </p>
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="draw">Draw</TabsTrigger>
            <TabsTrigger value="upload">Upload</TabsTrigger>
          </TabsList>

          <TabsContent value="draw" className="space-y-4">
            <div className="space-y-2">
              <Label>Draw Your Signature</Label>
              <p className="text-sm text-gray-600">
                Draw with mouse or touch. Hint: Draw with mouse or touch
              </p>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-4">
                <canvas
                  ref={canvasRef}
                  width={500}
                  height={150}
                  className="border border-gray-200 rounded bg-white cursor-crosshair focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={handleTouchStart}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={handleTouchEnd}
                  tabIndex={0}
                  aria-label="Draw your signature"
                  style={{ touchAction: 'none' }}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={clearCanvas}
                  disabled={saveSignatureMutation.isPending}
                >
                  <RotateCcw className="h-4 w-4 mr-1" />
                  Clear
                </Button>
                <Button
                  onClick={saveDrawnSignature}
                  disabled={saveSignatureMutation.isPending}
                >
                  <Save className="h-4 w-4 mr-1" />
                  {saveSignatureMutation.isPending ? 'Saving...' : 'Save'}
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="upload" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="signature-upload">Upload Signature Image</Label>
              <p className="text-sm text-gray-600">
                PNG only, max 1MB, max dimensions 1000×300 pixels
              </p>
              <Input
                ref={fileInputRef}
                id="signature-upload"
                type="file"
                accept="image/png"
                onChange={handleFileUpload}
                disabled={saveSignatureMutation.isPending}
              />
              
              {uploadedPreview && (
                <div className="border rounded-lg bg-white p-4">
                  <img
                    src={uploadedPreview}
                    alt="Signature preview"
                    className="max-h-32 max-w-full object-contain"
                  />
                </div>
              )}
              
              {uploadedFile && (
                <Button
                  onClick={saveUploadedSignature}
                  disabled={saveSignatureMutation.isPending}
                  className="w-full"
                >
                  <Save className="h-4 w-4 mr-1" />
                  {saveSignatureMutation.isPending ? 'Saving...' : 'Save'}
                </Button>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {hasSignature && (
          <div className="mt-6 pt-4 border-t">
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  if (signature?.signedUrl) {
                    setUploadedPreview(signature.signedUrl);
                    setActiveTab('upload');
                  }
                }}
              >
                Replace
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}