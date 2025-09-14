import { PDFService } from "./pdfService";
import { ProgressReportData } from "./progressReportsService";

export class ProgressReportsPDFService {
  
  /**
   * Generate PDF from progress report data
   */
  async generateProgressReportPDF(data: ProgressReportData): Promise<{
    buffer: Buffer;
    fileName: string;
  }> {
    const html = this.generateHTML(data);
    
    const result = await PDFService.generateStatementPDF({
      html,
      fileName: `progress-report-${data.student.firstName}-${data.student.lastName}`,
      schoolId: data.school.id, // Correct school ID for tenant isolation
      format: 'A4',
      margin: { top: '20mm', right: '15mm', bottom: '20mm', left: '15mm' }
    });

    const fileName = `progress-report-${data.student.firstName}-${data.student.lastName}-${data.dateRange.from.toISOString().split('T')[0]}.pdf`;

    return {
      buffer: result.buffer,
      fileName
    };
  }

  private generateHTML(data: ProgressReportData): string {
    const studentName = `${data.student.firstName} ${data.student.lastName}`.trim();
    const dateRange = `${data.dateRange.from.toLocaleDateString()} - ${data.dateRange.to.toLocaleDateString()}`;
    
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Learning Progress Report - ${studentName}</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            font-size: 14px;
            line-height: 1.5;
            color: #111827;
            background: white;
            padding: 0;
        }

        .report-container {
            max-width: 210mm;
            margin: 0 auto;
            padding: 0;
        }

        /* Header Section */
        .header {
            background: linear-gradient(135deg, #3B82F6 0%, #1E40AF 100%);
            color: white;
            padding: 30px;
            text-align: center;
            margin-bottom: 30px;
        }

        .header h1 {
            font-size: 28px;
            font-weight: 700;
            margin-bottom: 10px;
        }

        .header .subtitle {
            font-size: 16px;
            opacity: 0.9;
            margin-bottom: 5px;
        }

        .school-info {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 15px;
            margin-top: 20px;
            flex-wrap: wrap;
        }

        .school-logo {
            width: 50px;
            height: 50px;
            object-fit: contain;
            border-radius: 8px;
            background: white;
            padding: 5px;
        }

        .school-name {
            font-size: 18px;
            font-weight: 600;
        }

        /* Student Info Section */
        .student-info {
            background: #f8fafc;
            border-radius: 12px;
            padding: 25px;
            margin-bottom: 30px;
            display: flex;
            align-items: center;
            gap: 20px;
        }

        .student-photo {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            object-fit: cover;
            border: 4px solid #3B82F6;
        }

        .student-details h2 {
            font-size: 24px;
            color: #1f2937;
            margin-bottom: 5px;
        }

        .student-meta {
            color: #6b7280;
            font-size: 14px;
        }

        /* Overall Summary */
        .summary-section {
            margin-bottom: 30px;
        }

        .section-title {
            font-size: 20px;
            font-weight: 600;
            color: #1f2937;
            margin-bottom: 15px;
            padding-bottom: 5px;
            border-bottom: 2px solid #e5e7eb;
        }

        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
            gap: 15px;
            margin-bottom: 20px;
        }

        .stat-card {
            background: white;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            padding: 15px;
            text-align: center;
        }

        .stat-number {
            font-size: 24px;
            font-weight: 700;
            margin-bottom: 5px;
        }

        .stat-label {
            font-size: 12px;
            color: #6b7280;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        /* Level-specific colors */
        .mastered { color: #059669; }
        .practising { color: #d97706; }
        .introduced { color: #2563eb; }
        .needs-support { color: #dc2626; }

        /* Recent Achievements */
        .achievements {
            background: #ecfdf5;
            border: 1px solid #a7f3d0;
            border-radius: 8px;
            padding: 15px;
            margin-bottom: 20px;
        }

        .achievements h4 {
            color: #065f46;
            margin-bottom: 10px;
        }

        .achievement-item {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 5px;
            font-size: 13px;
        }

        .achievement-icon {
            color: #059669;
            font-weight: bold;
        }

        /* Subject Sections */
        .subject-section {
            margin-bottom: 30px;
            page-break-inside: avoid;
        }

        .subject-header {
            background: #f3f4f6;
            padding: 15px;
            border-radius: 8px 8px 0 0;
            border-left: 4px solid #3B82F6;
        }

        .subject-title {
            font-size: 18px;
            font-weight: 600;
            color: #1f2937;
        }

        .subject-summary {
            font-size: 12px;
            color: #6b7280;
            margin-top: 5px;
        }

        .lessons-table {
            width: 100%;
            border-collapse: collapse;
            background: white;
            border-radius: 0 0 8px 8px;
            overflow: hidden;
        }

        .lessons-table th {
            background: #f9fafb;
            padding: 12px;
            text-align: left;
            font-weight: 600;
            font-size: 12px;
            color: #374151;
            border-bottom: 1px solid #e5e7eb;
        }

        .lessons-table td {
            padding: 12px;
            border-bottom: 1px solid #f3f4f6;
            font-size: 13px;
        }

        .lessons-table tr:last-child td {
            border-bottom: none;
        }

        .level-badge {
            display: inline-block;
            padding: 4px 8px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: 600;
            text-align: center;
            min-width: 80px;
        }

        .level-mastered { background: #d1fae5; color: #065f46; }
        .level-practising { background: #fef3c7; color: #92400e; }
        .level-introduced { background: #dbeafe; color: #1e40af; }
        .level-needs-support { background: #fee2e2; color: #991b1b; }

        /* Footer */
        .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
            text-align: center;
            font-size: 12px;
            color: #6b7280;
        }

        /* Print Styles */
        @media print {
            body { margin: 0; }
            .report-container { padding: 0; }
            .subject-section { page-break-inside: avoid; }
        }

        /* Accessibility - Icons for levels */
        .level-badge::before {
            margin-right: 4px;
        }
        .level-mastered::before { content: "✓ "; }
        .level-practising::before { content: "◐ "; } 
        .level-introduced::before { content: "○ "; }
        .level-needs-support::before { content: "△ "; }
    </style>
</head>
<body>
    <div class="report-container">
        <!-- Header -->
        <div class="header">
            <h1>Learning Progress Report</h1>
            <div class="subtitle">${data.framework.name}</div>
            <div class="subtitle">${dateRange}</div>
            
            <div class="school-info">
                ${data.school.logoUrl ? `<img src="${data.school.logoUrl}" alt="${data.school.name} Logo" class="school-logo">` : ''}
                <div class="school-name">${data.school.name}</div>
            </div>
        </div>

        <!-- Student Info -->
        <div class="student-info">
            ${data.student.photoUrl ? 
              `<img src="${data.student.photoUrl}" alt="${studentName}" class="student-photo">` :
              `<div class="student-photo" style="background: #f3f4f6; display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: bold; color: #6b7280;">${data.student.firstName.charAt(0)}${data.student.lastName.charAt(0)}</div>`
            }
            <div class="student-details">
                <h2>${studentName}</h2>
                <div class="student-meta">
                    ${data.student.className ? `Class: ${data.student.className}` : 'Student'}
                    <br>Generated: ${data.generatedAt.toLocaleDateString()}
                </div>
            </div>
        </div>

        <!-- Overall Summary -->
        <div class="summary-section">
            <h3 class="section-title">Overall Progress Summary</h3>
            
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-number">${data.overall.totalLessons}</div>
                    <div class="stat-label">Total Activities</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number mastered">${data.overall.levelCounts.mastered || 0}</div>
                    <div class="stat-label">Mastered</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number practising">${data.overall.levelCounts.practising || 0}</div>
                    <div class="stat-label">Practising</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number introduced">${data.overall.levelCounts.introduced || 0}</div>
                    <div class="stat-label">Introduced</div>
                </div>
            </div>

            ${data.overall.recentMastered.length > 0 ? `
            <div class="achievements">
                <h4>🎉 Recent Learning Progress</h4>
                ${data.overall.recentMastered.map(achievement => `
                    <div class="achievement-item">
                        <span class="achievement-icon ${achievement.level}">
                            ${achievement.level === 'mastered' ? '✓' : 
                              achievement.level === 'practising' ? '◐' : 
                              achievement.level === 'introduced' ? '○' : '△'}
                        </span>
                        <strong>${achievement.lessonTitle}</strong> 
                        <span>(${achievement.subject})</span>
                        <span class="level-badge level-${achievement.level.replace('_', '-')}" style="margin-left: 8px; font-size: 10px;">
                            ${achievement.levelLabel}
                        </span>
                        <span style="margin-left: auto; font-size: 12px; color: #6b7280;">
                            ${new Date(achievement.recordedAt).toLocaleDateString()}
                        </span>
                    </div>
                `).join('')}
            </div>
            ` : ''}
        </div>

        <!-- Subject Details -->
        ${data.subjects.map(subject => `
        <div class="subject-section">
            <div class="subject-header">
                <div class="subject-title">${subject.name}</div>
                <div class="subject-summary">
                    ${subject.summary.total} activities • 
                    ${subject.summary.levelCounts.mastered || 0} mastered • 
                    ${subject.summary.levelCounts.practising || 0} practising
                </div>
            </div>
            
            <table class="lessons-table">
                <thead>
                    <tr>
                        <th style="width: 40%;">Learning Objective</th>
                        <th style="width: 20%;">Category</th>
                        <th style="width: 20%;">Progress</th>
                        <th style="width: 20%;">Date</th>
                    </tr>
                </thead>
                <tbody>
                    ${subject.lessons.map(lesson => `
                    <tr>
                        <td>
                            <strong>${lesson.title}</strong>
                            ${lesson.description ? `<br><small style="color: #6b7280;">${lesson.description}</small>` : ''}
                            ${lesson.notes ? `<br><small style="color: #059669; font-style: italic;">Note: ${lesson.notes}</small>` : ''}
                        </td>
                        <td>${lesson.category || '-'}</td>
                        <td>
                            <span class="level-badge level-${lesson.level.replace('_', '-')}">${lesson.levelLabel}</span>
                        </td>
                        <td>${new Date(lesson.recordedAt).toLocaleDateString()}</td>
                    </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
        `).join('')}

        <!-- Footer -->
        <div class="footer">
            <p>This report was generated on ${data.generatedAt.toLocaleDateString()} at ${data.generatedAt.toLocaleTimeString()}</p>
            <p>${data.school.name} • Learning Progress Report</p>
        </div>
    </div>
</body>
</html>
    `;
  }
}

export const progressReportsPDFService = new ProgressReportsPDFService();