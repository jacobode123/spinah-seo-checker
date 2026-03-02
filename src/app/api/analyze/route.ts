import { NextRequest, NextResponse } from 'next/server';
import { analyzeSEO } from '@/lib/analyzer';

export const maxDuration = 30; // Vercel function timeout

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { url } = body;

    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { error: 'Please provide a valid URL to analyze.' },
        { status: 400 }
      );
    }

    // Basic URL validation
    let normalizedUrl = url.trim();
    if (!normalizedUrl.startsWith('http://') && !normalizedUrl.startsWith('https://')) {
      normalizedUrl = 'https://' + normalizedUrl;
    }

    try {
      new URL(normalizedUrl);
    } catch {
      return NextResponse.json(
        { error: 'Invalid URL format. Please enter a valid website URL.' },
        { status: 400 }
      );
    }

    const result = await analyzeSEO(normalizedUrl);

    return NextResponse.json(result);
  } catch (err: any) {
    console.error('SEO Analysis Error:', err);
    return NextResponse.json(
      { error: err.message || 'An unexpected error occurred during analysis.' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    service: 'Spinah SEO Checker API',
    version: '1.0.0',
    status: 'operational',
  });
}
