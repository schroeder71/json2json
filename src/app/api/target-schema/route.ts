import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

export async function GET() {
  try {
    const filePath = path.resolve(process.cwd(), process.env.TARGET_SCHEMA_PATH || '');
    const data = await fs.readFile(filePath, 'utf-8');
    return NextResponse.json(JSON.parse(data));
  } catch (error) {
    console.error('Error reading target schema file:', error);
    return NextResponse.json({ error: 'Failed to load target schema' }, { status: 500 });
  }
}
