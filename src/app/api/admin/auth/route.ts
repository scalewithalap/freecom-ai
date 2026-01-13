import { NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/admin/auth';

export async function GET() {
  const adminContext = await verifyAdmin();

  if (!adminContext) {
    return NextResponse.json(
      { isAdmin: false, error: 'Not authenticated' },
      { status: 401 }
    );
  }

  return NextResponse.json({
    isAdmin: adminContext.isAdmin,
    email: adminContext.email,
    role: adminContext.role,
    permissions: adminContext.permissions,
  });
}
