import { NextRequest, NextResponse } from 'next/server';
import { verifyAdmin } from '@/lib/admin/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';

// GET /api/admin/blog - List all blog posts (admin view)
export async function GET(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const supabase = createServerSupabaseClient();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status'); // 'published', 'draft', or null for all

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any)
      .from('blog_posts')
      .select('*')
      .order('created_at', { ascending: false });

    if (status === 'published') {
      query = query.eq('is_published', true);
    } else if (status === 'draft') {
      query = query.eq('is_published', false);
    }

    const { data: posts, error } = await query;

    if (error) {
      console.error('Error fetching blog posts:', error);
      return NextResponse.json({ posts: [] });
    }

    return NextResponse.json({ posts: posts || [] });
  } catch (error) {
    console.error('Error fetching blog posts:', error);
    return NextResponse.json({ posts: [] });
  }
}

// POST /api/admin/blog - Create a new blog post
export async function POST(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
  }

  try {
    const supabase = createServerSupabaseClient();
    const body = await req.json();

    const {
      slug,
      title,
      excerpt,
      content,
      featured_image,
      category,
      author,
      is_published,
      is_featured,
    } = body;

    if (!title || !slug) {
      return NextResponse.json(
        { error: 'Missing required fields: title, slug' },
        { status: 400 }
      );
    }

    const postData = {
      slug,
      title,
      excerpt: excerpt || '',
      content: content || '',
      featured_image: featured_image || null,
      category: category || 'General',
      author: author || 'Zero Headache',
      is_published: is_published || false,
      is_featured: is_featured || false,
      published_at: is_published ? new Date().toISOString() : null,
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: post, error } = await (supabase as any)
      .from('blog_posts')
      .insert(postData)
      .select()
      .single();

    if (error) {
      console.error('Error creating blog post:', error);
      return NextResponse.json({ error: 'Failed to create blog post' }, { status: 500 });
    }

    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    console.error('Error creating blog post:', error);
    return NextResponse.json({ error: 'Failed to create blog post' }, { status: 500 });
  }
}
