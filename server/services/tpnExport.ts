/**
 * TPN Export Service - Handles the complete TPN export workflow
 */

import fs from 'fs';
import path from 'path';
import { formatAIPFile } from '../utils/tpnFormatter';
import { tpnMailer } from './tpnMailer';
import { db } from '../db';
import { tpnExports } from '@shared/schema';

export interface TPNExportResult {
  filename: string;
  success: boolean;
  error?: string;
}

export async function exportAndEmailTPN(params: { schoolId: string }): Promise<TPNExportResult> {
  const { schoolId } = params;
  
  try {
    console.log(`Starting TPN export for school: ${schoolId}`);
    
    // 1. Generate the TSV file content
    const { filename, fileBody } = await formatAIPFile({ schoolId });
    
    // 2. Ensure exports directory exists
    const exportsDir = path.join(process.cwd(), 'exports');
    if (!fs.existsSync(exportsDir)) {
      fs.mkdirSync(exportsDir, { recursive: true });
    }
    
    // 3. Save file to disk
    const filePath = path.join(exportsDir, filename);
    fs.writeFileSync(filePath, fileBody, 'utf8');
    console.log(`TPN export file saved: ${filePath}`);
    
    // 4. Send email to TPN (if configured)
    const TPN_TO = process.env.TPN_TO;
    if (TPN_TO) {
      try {
        await tpnMailer.sendTPNEmail({
          to: TPN_TO,
          subject: `ChildCloud TPN Export - ${filename}`,
          filePath,
          filename,
        });
        console.log(`TPN export emailed to: ${TPN_TO}`);
      } catch (emailError) {
        console.error('Failed to send TPN export email:', emailError);
        // Don't fail the entire export if email fails
        await logTPNExport(schoolId, filename, 'partial', `Email failed: ${emailError}`);
        return {
          filename,
          success: true,
          error: `File created but email failed: ${emailError}`,
        };
      }
    } else {
      console.log('TPN_TO not configured, skipping email');
    }
    
    // 5. Log successful export
    await logTPNExport(schoolId, filename, 'success');
    
    return {
      filename,
      success: true,
    };
    
  } catch (error) {
    console.error('TPN export failed:', error);
    
    // Log failed export
    const errorMessage = error instanceof Error ? error.message : String(error);
    await logTPNExport(schoolId, `failed_${Date.now()}.tsv`, 'error', errorMessage);
    
    return {
      filename: '',
      success: false,
      error: errorMessage,
    };
  }
}

async function logTPNExport(schoolId: string, filename: string, status: string, error?: string) {
  try {
    await db.insert(tpnExports).values({
      schoolId,
      filename,
      status,
      error,
    });
  } catch (logError) {
    console.error('Failed to log TPN export:', logError);
  }
}