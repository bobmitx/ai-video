import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    if (!file.name.endsWith('.tar') && !file.name.endsWith('.tar.gz') && !file.name.endsWith('.tgz')) {
      return NextResponse.json({ error: 'File must be a .tar, .tar.gz, or .tgz file' }, { status: 400 });
    }

    const uploadsDir = path.join(process.cwd(), 'uploads');
    const extractsDir = path.join(process.cwd(), 'extracts');
    
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true });
    }
    if (!existsSync(extractsDir)) {
      await mkdir(extractsDir, { recursive: true });
    }

    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const extractFolderName = `${timestamp}-${randomSuffix}`;
    const extractPath = path.join(extractsDir, extractFolderName);
    
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const filePath = path.join(uploadsDir, `${extractFolderName}-${file.name}`);
    await writeFile(filePath, buffer);

    await mkdir(extractPath, { recursive: true });

    const extractCommand = file.name.endsWith('.tar.gz') || file.name.endsWith('.tgz')
      ? `tar -xzf "${filePath}" -C "${extractPath}"`
      : `tar -xf "${filePath}" -C "${extractPath}"`;

    try {
      await execAsync(extractCommand);
    } catch (extractError) {
      console.error('Extract error:', extractError);
      return NextResponse.json({ 
        error: 'Failed to extract tar file',
        details: String(extractError)
      }, { status: 500 });
    }

    let contents: string[] = [];
    try {
      const { stdout } = await execAsync(`find "${extractPath}" -maxdepth 3 -type f | head -100`);
      contents = stdout.trim().split('\n').filter(Boolean);
    } catch {
      // Ignore listing errors
    }

    return NextResponse.json({
      success: true,
      message: 'File uploaded and extracted successfully',
      uploadId: extractFolderName,
      originalName: file.name,
      size: file.size,
      extractPath: extractPath,
      contents: contents.map(f => f.replace(extractPath, ''))
    });

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ 
      error: 'Failed to process upload',
      details: String(error)
    }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Tar upload endpoint. POST a .tar file to upload and extract.',
    acceptedFormats: ['.tar', '.tar.gz', '.tgz']
  });
}
