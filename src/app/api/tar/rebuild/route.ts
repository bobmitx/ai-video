import { NextRequest, NextResponse } from 'next/server';
import { existsSync, readdirSync, cpSync, rmSync, statSync } from 'fs';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { uploadId } = body;

    if (!uploadId) {
      return NextResponse.json({ error: 'uploadId is required' }, { status: 400 });
    }

    const extractsDir = path.join(process.cwd(), 'extracts');
    const extractPath = path.join(extractsDir, uploadId);

    if (!existsSync(extractPath)) {
      return NextResponse.json({ error: 'Upload ID not found' }, { status: 404 });
    }

    // Find the source directory (might be nested in a subfolder)
    let sourceDir = extractPath;
    const items = readdirSync(extractPath);
    
    // If there's only one directory in the extract, use that as source
    if (items.length === 1) {
      const itemPath = path.join(extractPath, items[0]);
      const itemStat = statSync(itemPath);
      if (itemStat.isDirectory()) {
        sourceDir = itemPath;
      }
    }

    const projectRoot = process.cwd();
    
    // Files/directories to preserve
    const preserveList = [
      'node_modules',
      '.next',
      '.env',
      '.env.local',
      '.env.development',
      '.env.production',
      'uploads',
      'extracts',
      'dev.log',
      '.git',
    ];

    // Get list of items to remove (everything except preserved)
    const currentItems = readdirSync(projectRoot);
    const itemsToRemove = currentItems.filter(item => !preserveList.includes(item));

    // Remove current project files
    for (const item of itemsToRemove) {
      const itemPath = path.join(projectRoot, item);
      try {
        rmSync(itemPath, { recursive: true, force: true });
      } catch (e) {
        console.error(`Failed to remove ${item}:`, e);
      }
    }

    // Copy files from extracted tar to project root
    const sourceItems = readdirSync(sourceDir);
    for (const item of sourceItems) {
      const srcPath = path.join(sourceDir, item);
      const destPath = path.join(projectRoot, item);
      
      // Skip preserved items in source too
      if (preserveList.includes(item)) continue;
      
      try {
        cpSync(srcPath, destPath, { recursive: true });
      } catch (e) {
        console.error(`Failed to copy ${item}:`, e);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Project rebuilt successfully from tar file',
      sourceDir: sourceDir,
      copiedItems: sourceItems.filter(i => !preserveList.includes(i))
    });

  } catch (error) {
    console.error('Rebuild error:', error);
    return NextResponse.json({ 
      error: 'Failed to rebuild project',
      details: String(error)
    }, { status: 500 });
  }
}

export async function GET() {
  try {
    const extractsDir = path.join(process.cwd(), 'extracts');
    
    if (!existsSync(extractsDir)) {
      return NextResponse.json({ uploads: [] });
    }

    const uploads = readdirSync(extractsDir).map(id => {
      const extractPath = path.join(extractsDir, id);
      const stat = statSync(extractPath);
      return {
        id,
        createdAt: stat.birthtime,
        path: extractPath
      };
    });

    return NextResponse.json({ uploads });
  } catch (error) {
    return NextResponse.json({ uploads: [], error: String(error) });
  }
}
