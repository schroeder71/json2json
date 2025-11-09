import { NextResponse } from 'next/server';

export async function GET() {
  const clientSafeConfig = {
    sourceType: process.env.SOURCE_TYPE,
    sourceApiPagingEnabled: process.env.SOURCE_API_PAGING_ENABLED === 'true',
  };

  return NextResponse.json(clientSafeConfig);
}
