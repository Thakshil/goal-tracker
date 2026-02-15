import { sql } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { NextResponse } from 'next/server';

// POST toggle completion
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const { goalId, date } = await request.json();

    if (!goalId || !date) {
      return NextResponse.json(
        { error: 'Goal ID and date are required' },
        { status: 400 }
      );
    }

    // Verify goal belongs to user
    const goalCheck = await sql`
      SELECT * FROM goals WHERE id = ${goalId} AND user_id = ${userId}
    `;

    if (goalCheck.rows.length === 0) {
      return NextResponse.json(
        { error: 'Goal not found' },
        { status: 404 }
      );
    }

    // Check if completion exists
    const existingCompletion = await sql`
      SELECT * FROM completions 
      WHERE goal_id = ${goalId} AND completion_date = ${date}
    `;

    if (existingCompletion.rows.length > 0) {
      // Delete completion (toggle off)
      await sql`
        DELETE FROM completions 
        WHERE goal_id = ${goalId} AND completion_date = ${date}
      `;
      return NextResponse.json({ 
        message: 'Completion removed',
        completed: false
      });
    } else {
      // Add completion (toggle on)
      await sql`
        INSERT INTO completions (goal_id, completion_date)
        VALUES (${goalId}, ${date})
      `;
      return NextResponse.json({ 
        message: 'Completion added',
        completed: true
      });
    }
  } catch (error) {
    console.error('Toggle completion error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
