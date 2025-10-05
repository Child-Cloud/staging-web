import { parseJsonSafe } from "@/lib/http";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Download, FileText, Printer, Eye, Share2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

interface CardTemplate {
  id: string;
  name: string;
  primaryColor: string;
}

interface CustomizationSettings {
  selectedFields: string[];
  nameFont: { size: number; family: string; };
  typeFont: { size: number; family: string; };
  textColor: string;
  backgroundColor: string;
}

interface SelectedStudent {
  id: string;
  name: string;
  className: string;
  admissionNo?: string;
  bloodGroup?: string;
  dateOfBirth?: string;
  photoUrl?: string;
  emergencyContact?: string;
  [key: string]: any;
}

interface PreviewDownloadProps {
  template: CardTemplate;
  customization: CustomizationSettings;
  selectedStudents: SelectedStudent[];
  onPrevious: () => void;
  onComplete: () => void;
}

export default function PreviewDownload({ 
  template, 
  customization, 
  selectedStudents, 
  onPrevious, 
  onComplete 
}: PreviewDownloadProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedPreview, setSelectedPreview] = useState<string | null>(null);

  const handleDownloadAll = async () => {
    setIsGenerating(true);
    try {
      // Create a temporary container for generating the PDF
      const tempContainer = document.createElement('div');
      tempContainer.style.position = 'absolute';
      tempContainer.style.left = '-9999px';
      tempContainer.style.top = '0';
      tempContainer.style.background = 'white';
      tempContainer.style.padding = '20px';
      tempContainer.style.width = '800px';
      document.body.appendChild(tempContainer);

      // Create PDF
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      
      let yPosition = 20;
      let currentPage = 1;
      const cardsPerRow = 2;
      const cardWidth = 80;
      const cardHeight = 100;
      const margin = 10;

      for (let i = 0; i < selectedStudents.length; i += cardsPerRow) {
        // Check if we need a new page
        if (yPosition + cardHeight > pageHeight - 20) {
          pdf.addPage();
          yPosition = 20;
          currentPage++;
        }

        // Create row of cards
        const rowStudents = selectedStudents.slice(i, i + cardsPerRow);
        
        for (let j = 0; j < rowStudents.length; j++) {
          const student = rowStudents[j];
          const xPosition = margin + (j * (cardWidth + margin));
          
          // Create card element
          const cardElement = document.createElement('div');
          cardElement.style.width = '240px';
          cardElement.style.height = '300px';
          cardElement.style.backgroundColor = 'white';
          cardElement.style.borderRadius = '12px';
          cardElement.style.overflow = 'hidden';
          cardElement.style.boxShadow = '0 4px 8px rgba(0,0,0,0.1)';
          cardElement.style.fontFamily = 'Arial, sans-serif';
          
          // Generate card HTML based on template
          cardElement.innerHTML = generateCardHTML(student, template, customization);
          tempContainer.appendChild(cardElement);

          // Convert to canvas and add to PDF
          const canvas = await html2canvas(cardElement, {
            scale: 2,
            backgroundColor: 'white',
            allowTaint: true,
            useCORS: true
          });

          const imgData = canvas.toDataURL('image/png');
          pdf.addImage(imgData, 'PNG', xPosition, yPosition, cardWidth, cardHeight);
          
          tempContainer.removeChild(cardElement);
        }
        
        yPosition += cardHeight + margin;
      }

      // Download PDF
      pdf.save(`student-cards-${new Date().toISOString().split('T')[0]}.pdf`);
      
      // Clean up
      document.body.removeChild(tempContainer);
      onComplete();
    } catch (error) {
      console.error('Failed to generate cards:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const generateCardHTML = (student: SelectedStudent, template: CardTemplate, customization: CustomizationSettings): string => {
    switch (template.id) {
      case 'template2':
        return `
          <div style="position: relative; height: 100%; background: white; border: 2px solid #e5e7eb;">
            <!-- Blue gradient header -->
            <div style="background: linear-gradient(135deg, #3B82F6 0%, #1E40AF 100%); height: 60px; display: flex; align-items: center; justify-content: center; color: white;">
              <div style="text-align: center;">
                <div style="font-size: 14px; font-weight: bold;">Little People Montessori</div>
                <div style="font-size: 10px; opacity: 0.9;">Student ID</div>
              </div>
            </div>
            
            <!-- Main content -->
            <div style="padding: 16px; text-align: center;">
              <!-- Photo -->
              <div style="width: 80px; height: 80px; margin: 0 auto 12px auto; border-radius: 50%; border: 3px solid #3B82F6; overflow: hidden; background: #f3f4f6; display: flex; align-items: center; justify-content: center;">
                ${student.photoUrl ? 
                  `<img src="${student.photoUrl}" alt="${student.name}" style="width: 100%; height: 100%; object-fit: cover;">` :
                  `<div style="font-size: 18px; font-weight: bold; color: #6b7280;">${student.name.split(' ').map(n => n[0]).join('')}</div>`
                }
              </div>
              
              <!-- Student name and class -->
              <div style="margin-bottom: 12px;">
                <div style="font-size: 16px; font-weight: bold; color: #1e40af; margin-bottom: 2px;">${student.name}</div>
                <div style="font-size: 12px; color: #6b7280;">${student.className ? `Grade ${student.className}` : 'Student'}</div>
              </div>
              
              <!-- Student details -->
              <div style="text-align: left; font-size: 10px; line-height: 1.4;">
                ${customization.selectedFields.includes("admissionNo") && student.admissionNo ? 
                  `<div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
                    <span style="color: #6b7280;">Student ID:</span>
                    <span style="color: #111827; font-weight: 500;">${student.admissionNo}</span>
                  </div>` : ''
                }
                ${customization.selectedFields.includes("dateOfBirth") && student.dateOfBirth ? 
                  `<div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
                    <span style="color: #6b7280;">DOB:</span>
                    <span style="color: #111827; font-weight: 500;">${new Date(student.dateOfBirth).toLocaleDateString()}</span>
                  </div>` : ''
                }
                ${customization.selectedFields.includes("bloodGroup") && student.bloodGroup ? 
                  `<div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
                    <span style="color: #6b7280;">Blood:</span>
                    <span style="color: #111827; font-weight: 500;">${student.bloodGroup}</span>
                  </div>` : ''
                }
              </div>
              
              <!-- Website footer -->
              <div style="text-align: center; margin-top: 12px; font-size: 10px; color: #3B82F6; font-weight: 500;">
                www.school.edu
              </div>
            </div>
          </div>
        `;
      
      case 'playful':
        return `
          <div style="background: linear-gradient(135deg, #FFF5F5 0%, #FFE8E8 100%); position: relative; height: 100%;">
            <!-- Decorative bunting - Full width and bigger -->
            <div style="position: absolute; top: 8px; left: 0; right: 0; width: 100%;">
              <svg width="100%" height="40" viewBox="0 0 320 40">
                <polygon points="0,4 20,4 10,24" fill="#FF6B6B"/>
                <polygon points="20,4 40,4 30,24" fill="#4ECDC4"/>
                <polygon points="40,4 60,4 50,24" fill="#45B7D1"/>
                <polygon points="60,4 80,4 70,24" fill="#96CEB4"/>
                <polygon points="80,4 100,4 90,24" fill="#FECA57"/>
                <polygon points="100,4 120,4 110,24" fill="#FF9FF3"/>
                <polygon points="120,4 140,4 130,24" fill="#54A0FF"/>
                <polygon points="140,4 160,4 150,24" fill="#9B59B6"/>
                <polygon points="160,4 180,4 170,24" fill="#FF6B6B"/>
                <polygon points="180,4 200,4 190,24" fill="#4ECDC4"/>
                <polygon points="200,4 220,4 210,24" fill="#45B7D1"/>
                <polygon points="220,4 240,4 230,24" fill="#96CEB4"/>
                <polygon points="240,4 260,4 250,24" fill="#FECA57"/>
                <polygon points="260,4 280,4 270,24" fill="#FF9FF3"/>
                <polygon points="280,4 300,4 290,24" fill="#54A0FF"/>
                <polygon points="300,4 320,4 310,24" fill="#9B59B6"/>
              </svg>
            </div>
            
            <!-- School name -->
            <div style="text-align: center; margin-top: 50px; margin-bottom: 16px;">
              <div style="font-size: 14px; font-weight: bold; color: #4b5563;">Little People Montessori</div>
            </div>
            
            <!-- Photo -->
            <div style="width: 60px; height: 60px; margin: 0 auto 16px auto; border-radius: 12px; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.1); overflow: hidden; background: #f3f4f6; display: flex; align-items: center; justify-content: center;">
              ${student.photoUrl ? 
                `<img src="${student.photoUrl}" alt="${student.name}" style="width: 100%; height: 100%; object-fit: cover;">` :
                `<div style="font-size: 14px; font-weight: bold; color: #6b7280;">${student.name.split(' ').map(n => n[0]).join('')}</div>`
              }
            </div>
            
            <!-- Student info -->
            <div style="text-align: center; padding: 0 16px;">
              <div style="font-size: 14px; font-weight: bold; color: #111827; margin-bottom: 6px;">${student.name}</div>
              <div style="font-size: 12px; color: #6b7280; font-weight: 500; margin-bottom: 12px;">STUDENT</div>
              <div style="font-size: 10px; color: #ea580c; font-weight: 500; line-height: 1.4;">
                ${customization.selectedFields.includes("admissionNo") && student.admissionNo ? `Admission No. : ${student.admissionNo}<br>` : ''}
                ${customization.selectedFields.includes("bloodGroup") && student.bloodGroup ? `Blood Group : ${student.bloodGroup}<br>` : ''}
                ${customization.selectedFields.includes("dateOfBirth") && student.dateOfBirth ? `Date of Birth : ${new Date(student.dateOfBirth).toLocaleDateString()}` : ''}
              </div>
            </div>
          </div>
        `;
      
      default:
        return `
          <div style="background: white; border: 1px solid #e5e7eb; height: 100%;">
            <div style="padding: 16px; text-align: center;">
              <div style="font-size: 14px; font-weight: bold; color: #111827; margin-bottom: 12px;">Little People Montessori</div>
              <div style="width: 60px; height: 60px; margin: 0 auto 12px auto; border-radius: 50%; background: #f3f4f6; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: bold; color: #6b7280;">
                ${student.photoUrl ? 
                  `<img src="${student.photoUrl}" alt="${student.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">` :
                  student.name.split(' ').map(n => n[0]).join('')
                }
              </div>
              <div style="font-size: 14px; font-weight: bold; color: #111827; margin-bottom: 4px;">${student.name}</div>
              <div style="font-size: 12px; color: #6b7280;">STUDENT</div>
            </div>
          </div>
        `;
    }
  };

  const handlePrintCards = () => {
    // In a real implementation, this would open a print dialog
    // with the properly formatted cards
    window.print();
  };

  const renderStudentCard = (student: SelectedStudent, isPreview = false) => {
    const scale = isPreview ? 1 : 0.8;
    const cardClass = isPreview ? 'w-full h-full' : 'w-64 h-80';
    
    switch (template.id) {
      case 'playful':
        return (
          <div className={`${cardClass} p-5 relative shadow-lg rounded-lg`} style={{ background: 'linear-gradient(135deg, #FFF5F5 0%, #FFE8E8 100%)' }}>
            {/* Decorative bunting - Full width and bigger */}
            <div className="absolute top-0 left-0 right-0">
              <svg width="100%" height={48 * scale} viewBox="0 0 320 48" className="absolute" style={{ top: `${8 * scale}px` }}>
                <polygon points="0,6 20,6 10,28" fill="#FF6B6B"/>
                <polygon points="20,6 40,6 30,28" fill="#4ECDC4"/>
                <polygon points="40,6 60,6 50,28" fill="#45B7D1"/>
                <polygon points="60,6 80,6 70,28" fill="#96CEB4"/>
                <polygon points="80,6 100,6 90,28" fill="#FECA57"/>
                <polygon points="100,6 120,6 110,28" fill="#FF9FF3"/>
                <polygon points="120,6 140,6 130,28" fill="#54A0FF"/>
                <polygon points="140,6 160,6 150,28" fill="#9B59B6"/>
                <polygon points="160,6 180,6 170,28" fill="#FF6B6B"/>
                <polygon points="180,6 200,6 190,28" fill="#4ECDC4"/>
                <polygon points="200,6 220,6 210,28" fill="#45B7D1"/>
                <polygon points="220,6 240,6 230,28" fill="#96CEB4"/>
                <polygon points="240,6 260,6 250,28" fill="#FECA57"/>
                <polygon points="260,6 280,6 270,28" fill="#FF9FF3"/>
                <polygon points="280,6 300,6 290,28" fill="#54A0FF"/>
                <polygon points="300,6 320,6 310,28" fill="#9B59B6"/>
              </svg>
            </div>
            {/* School name */}
            <div className="text-center" style={{ marginTop: `${40 * scale}px`, marginBottom: `${16 * scale}px` }}>
              <div className="font-bold" style={{ fontSize: `${16 * scale}px`, color: customization.textColor }}>Little People Montessori</div>
            </div>
            {/* Photo */}
            <div className="mx-auto mb-5 overflow-hidden rounded-2xl bg-gray-200 border-3 border-white shadow-lg" style={{ width: `${88 * scale}px`, height: `${88 * scale}px` }}>
              {student.photoUrl ? (
                <img src={student.photoUrl} alt={student.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gray-300 flex items-center justify-center font-bold text-gray-600" style={{ fontSize: `${12 * scale}px` }}>
                  {student.name.split(' ').map(n => n[0]).join('')}
                </div>
              )}
            </div>
            {/* Student info */}
            <div className="text-center space-y-3">
              <div className="font-bold" style={{ fontSize: `${Math.max(customization.nameFont.size * scale / 2, 16)}px`, color: customization.textColor }}>
                {student.name}
              </div>
              <div className="font-medium" style={{ fontSize: `${Math.max(customization.typeFont.size * scale / 2, 14)}px`, color: customization.textColor }}>
                STUDENT
              </div>
              {/* Dynamic Fields */}
              <div className="space-y-2 mt-4">
                {customization.selectedFields.includes("admissionNo") && student.admissionNo && (
                  <div className="text-orange-600 font-medium" style={{ fontSize: `${12 * scale}px` }}>Admission No. : {student.admissionNo}</div>
                )}
                {customization.selectedFields.includes("bloodGroup") && student.bloodGroup && (
                  <div className="text-orange-600 font-medium" style={{ fontSize: `${12 * scale}px` }}>Blood Group : {student.bloodGroup}</div>
                )}
                {customization.selectedFields.includes("dateOfBirth") && student.dateOfBirth && (
                  <div className="text-orange-600 font-medium" style={{ fontSize: `${12 * scale}px` }}>Date of Birth : {new Date(student.dateOfBirth).toLocaleDateString()}</div>
                )}
              </div>
            </div>
            {/* Decorative elements */}
            <div className="absolute bg-green-400 rounded-full opacity-70" style={{ bottom: `${16 * scale}px`, left: `${12 * scale}px`, width: `${16 * scale}px`, height: `${16 * scale}px` }}></div>
            <div className="absolute bg-pink-400 rounded-full opacity-70" style={{ bottom: `${40 * scale}px`, left: `${8 * scale}px`, width: `${12 * scale}px`, height: `${12 * scale}px` }}></div>
            <div className="absolute bg-blue-400 rounded-full opacity-70" style={{ top: `${60 * scale}px`, right: `${12 * scale}px`, width: `${12 * scale}px`, height: `${12 * scale}px` }}></div>
          </div>
        );
        
      case 'template2':
        return (
          <div className={`${cardClass} bg-white relative shadow-lg rounded-lg overflow-hidden`}>
            {/* Blue gradient header */}
            <div className="relative" style={{ background: 'linear-gradient(135deg, #3B82F6 0%, #1E40AF 100%)', height: `${80 * scale}px` }}>
              <div className="flex items-center justify-center h-full text-white">
                {/* School logo placeholder */}
                <div className="rounded-full border-2 border-white mr-2 flex items-center justify-center" style={{ width: `${24 * scale}px`, height: `${24 * scale}px` }}>
                  <div style={{ fontSize: `${12 * scale}px` }}>🎓</div>
                </div>
                <div className="text-center">
                  <div className="font-bold" style={{ fontSize: `${14 * scale}px` }}>Bright Future Academy</div>
                  <div className="opacity-90" style={{ fontSize: `${10 * scale}px` }}>Student ID</div>
                </div>
              </div>
            </div>
            
            {/* Main content */}
            <div style={{ padding: `${16 * scale}px` }}>
              {/* Large circular photo */}
              <div className="mx-auto mb-4 overflow-hidden rounded-full bg-gray-200 border-4 border-blue-200" style={{ width: `${120 * scale}px`, height: `${120 * scale}px` }}>
                {student.photoUrl ? (
                  <img src={student.photoUrl} alt={student.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gray-300 flex items-center justify-center font-bold text-gray-600" style={{ fontSize: `${24 * scale}px` }}>
                    {student.name.split(' ').map(n => n[0]).join('')}
                  </div>
                )}
              </div>
              
              {/* Student name and grade */}
              <div className="text-center" style={{ marginBottom: `${24 * scale}px` }}>
                <div 
                  className="font-bold text-blue-900"
                  style={{ 
                    fontSize: `${customization.nameFont.size * scale / 2}px`,
                    color: customization.textColor 
                  }}
                >
                  {student.name}
                </div>
                <div 
                  className="text-gray-600"
                  style={{ 
                    fontSize: `${customization.typeFont.size * scale / 3}px`
                  }}
                >
                  {student.className ? `Grade ${student.className}` : 'Student'}
                </div>
              </div>
              
              {/* Student details with proper spacing */}
              <div className="space-y-2" style={{ fontSize: `${14 * scale}px` }}>
                {customization.selectedFields.includes("admissionNo") && student.admissionNo && (
                  <div className="flex justify-between">
                    <span className="text-gray-700">Student ID</span>
                    <span className="text-gray-900 font-medium">: {student.admissionNo}</span>
                  </div>
                )}
                {customization.selectedFields.includes("dateOfBirth") && student.dateOfBirth && (
                  <div className="flex justify-between">
                    <span className="text-gray-700">Date of Birth</span>
                    <span className="text-gray-900 font-medium">: {new Date(student.dateOfBirth).toLocaleDateString()}</span>
                  </div>
                )}
                {customization.selectedFields.includes("bloodGroup") && student.bloodGroup && (
                  <div className="flex justify-between">
                    <span className="text-gray-700">Blood Group</span>
                    <span className="text-gray-900 font-medium">: {student.bloodGroup}</span>
                  </div>
                )}
                {customization.selectedFields.includes("emergencyContact") && student.emergencyContact && (
                  <div className="flex justify-between">
                    <span className="text-gray-700">Emergency</span>
                    <span className="text-gray-900 font-medium">: {student.emergencyContact}</span>
                  </div>
                )}
              </div>
              
              {/* Website footer */}
              <div className="text-center text-blue-600 font-medium" style={{ marginTop: `${24 * scale}px`, fontSize: `${14 * scale}px` }}>
                www.brightfuture.ac.za
              </div>
            </div>
          </div>
        );
        
      case 'professional':
        return (
          <div className={`${cardClass} relative shadow-lg rounded-lg`} style={{ background: 'linear-gradient(135deg, #2E5A87 0%, #1A365D 100%)' }}>
            {/* Header */}
            <div className="text-center text-white" style={{ paddingTop: `${16 * scale}px`, paddingBottom: `${12 * scale}px` }}>
              <div className="font-bold" style={{ fontSize: `${14 * scale}px` }}>Little People Montessori</div>
            </div>
            
            {/* Wave decoration */}
            <div className="absolute left-0 right-0" style={{ top: `${48 * scale}px` }}>
              <svg width="100%" height={50 * scale} viewBox="0 0 200 50" className="text-white opacity-30">
                <path d="M0,25 Q50,15 100,25 T200,25 L200,50 L0,50 Z" fill="currentColor"/>
              </svg>
            </div>
            
            {/* Main content */}
            <div className="bg-white rounded-lg relative" style={{ marginTop: `${32 * scale}px`, marginLeft: `${12 * scale}px`, marginRight: `${12 * scale}px`, padding: `${16 * scale}px` }}>
              {/* Photo */}
              <div className="mx-auto mb-4 overflow-hidden rounded-full bg-gray-200 border-3 border-blue-100" style={{ width: `${72 * scale}px`, height: `${72 * scale}px` }}>
                {student.photoUrl ? (
                  <img src={student.photoUrl} alt={student.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gray-300 flex items-center justify-center text-xs font-bold text-gray-600">
                    {student.name.split(' ').map(n => n[0]).join('')}
                  </div>
                )}
              </div>
              
              {/* Student info */}
              <div className="text-center space-y-2">
                <div className="font-bold" style={{ fontSize: `${customization.nameFont.size * scale / 3}px`, color: customization.textColor }}>
                  {student.name}
                </div>
                <div className="opacity-90 mb-3" style={{ fontSize: `${customization.typeFont.size * scale / 3}px`, color: customization.textColor }}>
                  STUDENT
                </div>
                
                {/* Dynamic Fields */}
                <div className="space-y-1">
                  {customization.selectedFields.includes("admissionNo") && student.admissionNo && (
                    <div className="text-blue-600" style={{ fontSize: `${11 * scale}px` }}>Admission No. : {student.admissionNo}</div>
                  )}
                  {customization.selectedFields.includes("bloodGroup") && student.bloodGroup && (
                    <div className="text-blue-600" style={{ fontSize: `${11 * scale}px` }}>Blood Group : {student.bloodGroup}</div>
                  )}
                  {customization.selectedFields.includes("dateOfBirth") && student.dateOfBirth && (
                    <div className="text-blue-600" style={{ fontSize: `${11 * scale}px` }}>Date of Birth : {new Date(student.dateOfBirth).toLocaleDateString()}</div>
                  )}
                  {customization.selectedFields.includes("emergencyContact") && student.emergencyContact && (
                    <div className="text-blue-600" style={{ fontSize: `${11 * scale}px` }}>Emergency No. : {student.emergencyContact}</div>
                  )}
                </div>
              </div>
            </div>
            
            {/* Bottom wave */}
            <div className="absolute bottom-0 left-0 right-0">
              <svg width="100%" height={35 * scale} viewBox="0 0 200 35" className="text-white opacity-30">
                <path d="M0,15 Q50,25 100,15 T200,15 L200,0 L0,0 Z" fill="currentColor"/>
              </svg>
            </div>
          </div>
        );
        
      case 'modern':
        return (
          <div className={`${cardClass} bg-white relative shadow-lg rounded-lg`}>
            {/* Orange geometric header */}
            <div className="absolute top-0 left-0 bg-orange-400 rounded-br-3xl" style={{ width: `${40 * scale}px`, height: `${40 * scale}px` }}></div>
            <div className="absolute top-0 right-0 bg-orange-300 rounded-bl-2xl" style={{ width: `${32 * scale}px`, height: `${32 * scale}px` }}></div>
            
            {/* School name */}
            <div className="text-center" style={{ paddingTop: `${32 * scale}px`, paddingBottom: `${12 * scale}px` }}>
              <div className="font-bold" style={{ fontSize: `${14 * scale}px`, color: customization.textColor }}>SCHOOL NAME</div>
            </div>
            
            {/* Photo */}
            <div className="mx-auto mb-4 overflow-hidden rounded-full bg-gray-200 border-2 border-orange-200" style={{ width: `${72 * scale}px`, height: `${72 * scale}px` }}>
              {student.photoUrl ? (
                <img src={student.photoUrl} alt={student.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-gray-300 flex items-center justify-center text-xs font-bold text-gray-600">
                  {student.name.split(' ').map(n => n[0]).join('')}
                </div>
              )}
            </div>
            
            {/* Name and role */}
            <div className="text-center mb-4">
              <div className="font-bold" style={{ fontSize: `${customization.nameFont.size * scale / 3}px`, color: customization.textColor }}>
                {student.name}
              </div>
              <div className="border-b border-orange-300 inline-block pb-1 mb-3" style={{ fontSize: `${customization.typeFont.size * scale / 3}px`, color: customization.textColor }}>
                STUDENT
              </div>
            </div>
            
            {/* Info fields */}
            <div className="space-y-1" style={{ paddingLeft: `${16 * scale}px`, paddingRight: `${16 * scale}px` }}>
              {customization.selectedFields.includes("admissionNo") && student.admissionNo && (
                <div style={{ fontSize: `${11 * scale}px` }}><span className="text-orange-500 font-medium">Admission No :</span> <span className="text-gray-700">{student.admissionNo}</span></div>
              )}
              {customization.selectedFields.includes("bloodGroup") && student.bloodGroup && (
                <div style={{ fontSize: `${11 * scale}px` }}><span className="text-orange-500 font-medium">Blood Group :</span> <span className="text-gray-700">{student.bloodGroup}</span></div>
              )}
              {customization.selectedFields.includes("dateOfBirth") && student.dateOfBirth && (
                <div style={{ fontSize: `${11 * scale}px` }}><span className="text-orange-500 font-medium">Date of Birth :</span> <span className="text-gray-700">{new Date(student.dateOfBirth).toLocaleDateString()}</span></div>
              )}
            </div>
            
            {/* Geometric decorations */}
            <div className="absolute bg-orange-200 rounded-full opacity-60" style={{ bottom: `${12 * scale}px`, left: `${12 * scale}px`, width: `${20 * scale}px`, height: `${20 * scale}px` }}></div>
            <div className="absolute bg-orange-300 rounded opacity-60" style={{ bottom: `${32 * scale}px`, left: `${8 * scale}px`, width: `${12 * scale}px`, height: `${12 * scale}px` }}></div>
            <div className="absolute bg-yellow-300 rounded opacity-60" style={{ bottom: `${16 * scale}px`, right: `${40 * scale}px`, width: `${16 * scale}px`, height: `${16 * scale}px` }}></div>
            
            {/* Bottom geometric elements */}
            <div className="absolute bottom-0 right-0 bg-orange-400 rounded-tl-2xl" style={{ width: `${32 * scale}px`, height: `${32 * scale}px` }}></div>
          </div>
        );
        
      default:
        return <div>Template not supported</div>;
    }
  }

  return (
    <div className="space-y-6" data-testid="step-preview-download">
      {/* Header */}
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
          Preview ID Cards
        </h2>
        <p className="text-gray-600 dark:text-gray-400">
          Review your cards before downloading
        </p>
        <p className="text-sm text-blue-600 mt-1">
          <FileText className="w-4 h-4 inline mr-1" />
          Learn how to print
        </p>
      </div>

      {/* Summary */}
      <Card>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{selectedStudents.length}</div>
              <div className="text-sm text-muted-foreground">Students Selected</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{template.name}</div>
              <div className="text-sm text-muted-foreground">Template Used</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">{customization.selectedFields.length}</div>
              <div className="text-sm text-muted-foreground">Custom Fields</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Preview Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {selectedStudents.map((student) => (
          <Card 
            key={student.id} 
            className="cursor-pointer hover:shadow-lg transition-shadow"
            onClick={() => setSelectedPreview(student.id)}
            data-testid={`preview-card-${student.id}`}
          >
            <CardContent className="p-4">
              {renderStudentCard(student)}
              <div className="mt-3 text-center">
                <h3 className="font-medium text-sm truncate">{student.name}</h3>
                <Badge variant="outline" className="text-xs mt-1">
                  {student.className}
                </Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Button
          variant="outline"
          onClick={handlePrintCards}
          className="flex-1 max-w-xs"
          data-testid="button-print"
        >
          <Printer className="w-4 h-4 mr-2" />
          Print Cards
        </Button>
        
        <Button
          onClick={handleDownloadAll}
          disabled={isGenerating}
          className="flex-1 max-w-xs bg-blue-600 hover:bg-blue-700"
          data-testid="button-download-all"
        >
          {isGenerating ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Generating...
            </>
          ) : (
            <>
              <Download className="w-4 h-4 mr-2" />
              Download All Cards
            </>
          )}
        </Button>
      </div>

      {/* Navigation */}
      <div className="flex justify-between pt-4">
        <Button variant="outline" onClick={onPrevious} data-testid="button-previous">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Previous
        </Button>
      </div>

      {/* Full Preview Modal */}
      {selectedPreview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <Card className="max-w-md w-full">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Card Preview</span>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setSelectedPreview(null)}
                >
                  ✕
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="aspect-[3/4] mb-4">
                {renderStudentCard(
                  selectedStudents.find(s => s.id === selectedPreview)!,
                  true
                )}
              </div>
              <div className="flex space-x-2">
                <Button 
                  variant="outline" 
                  className="flex-1"
                  onClick={() => setSelectedPreview(null)}
                >
                  Close
                </Button>
                <Button className="flex-1">
                  <Download className="w-4 h-4 mr-2" />
                  Download This Card
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}