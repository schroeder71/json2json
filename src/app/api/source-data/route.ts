import { NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sourceType = process.env.SOURCE_TYPE;

  if (sourceType === 'FILE') {
    try {
      const filePath = path.resolve(process.cwd(), process.env.SOURCE_PATH || '');
      const data = await fs.readFile(filePath, 'utf-8');
      return NextResponse.json(JSON.parse(data));
    } catch (error) {
      console.error('Error reading source file:', error);
      return NextResponse.json({ error: 'Failed to load source data' }, { status: 500 });
    }
  } else if (sourceType === 'REST') {
    const apiUrl = process.env.SOURCE_API_URL;
    if (!apiUrl) {
      return NextResponse.json({ error: 'Source API URL is not configured' }, { status: 500 });
    }

    const url = new URL(apiUrl);
    if (process.env.SOURCE_API_PAGING_ENABLED === 'true') {
        const page = searchParams.get(process.env.SOURCE_API_PAGE_PARAM_NAME || 'page');
        const offset = searchParams.get(process.env.SOURCE_API_OFFSET_PARAM_NAME || 'offset');
        if(page) url.searchParams.append(process.env.SOURCE_API_PAGE_PARAM_NAME || 'page', page);
        if(offset) url.searchParams.append(process.env.SOURCE_API_OFFSET_PARAM_NAME || 'offset', offset);
    }

    try {
      const response = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${process.env.SOURCE_API_KEY}`,
        },
      });
      if (!response.ok) {
        throw new Error(`API request failed with status ${response.status}`);
      }
      const data = await response.json();
      return NextResponse.json(data);
    } catch (error) {
      console.error('Error fetching from source API:', error);
      return NextResponse.json({ error: 'Failed to fetch source data from API' }, { status: 500 });
    }
  }

  return NextResponse.json({ error: 'Source type not configured' }, { status: 500 });
}
