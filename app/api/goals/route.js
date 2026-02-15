import { sql } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { NextResponse } from 'next/server';

// GET all goals for user
export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const userId = session.user.id;

    // Get all goals with their completions
    const goalsResult = await sql`
      SELECT g.*, 
        COALESCE(
          json_agg(
            c.completion_date ORDER BY c.completion_date
          ) FILTER (WHERE c.completion_date IS NOT NULL),
          '[]'
        ) as completions
      FROM goals g
      LEFT JOIN completions c ON g.id = c.goal_id
      WHERE g.user_id = ${userId}
      GROUP BY g.id
      ORDER BY g.created_at DESC
    `;

    const goals = goalsResult.rows.map(goal => ({
      id: goal.id.toString(),
      name: goal.name,
      priority: goal.priority,
      deadline: goal.deadline,
      startDate: goal.start_date,
      completions: goal.completions || []
    }));

    return NextResponse.json({ goals });
  } catch (error) {
    console.error('Get goals error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// POST create new goal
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
    const { name, priority, deadline, startDate } = await request.json();

    if (!name || !startDate) {
      return NextResponse.json(
        { error: 'Name and start date are required' },
        { status: 400 }
      );
    }

    const result = await sql`
      INSERT INTO goals (user_id, name, priority, deadline, start_date)
      VALUES (
        ${userId},
        ${name},
        ${priority || 'medium'},
        ${deadline || null},
        ${startDate}
      )
      RETURNING *
    `;

    const goal = {
      id: result.rows[0].id.toString(),
      name: result.rows[0].name,
      priority: result.rows[0].priority,
      deadline: result.rows[0].deadline,
      startDate: result.rows[0].start_date,
      completions: []
    };

    return NextResponse.json({ goal }, { status: 201 });
  } catch (error) {
    console.error('Create goal error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// DELETE goal
export async function DELETE(request) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session || !session.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const { searchParams } = new URL(request.url);
    const goalId = searchParams.get('id');

    if (!goalId) {
      return NextResponse.json(
        { error: 'Goal ID is required' },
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

    await sql`DELETE FROM goals WHERE id = ${goalId}`;

    return NextResponse.json({ message: 'Goal deleted successfully' });
  } catch (error) {
    console.error('Delete goal error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
