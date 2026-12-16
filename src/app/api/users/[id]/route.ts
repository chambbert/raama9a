import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { requireAdmin, hashPassword } from '@/lib/auth'
import { updateUserSchema } from '@/lib/validation'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin()
    const { id } = await params

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        generatedPassword: true,
        createdAt: true,
        visits: {
          include: {
            apartment: true,
          },
          orderBy: { checkIn: 'desc' },
        },
        reviews: true,
      },
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const userWithStats = {
      ...user,
      totalVisits: user.visits.length,
      totalRevenue: user.visits.reduce((sum, v) => sum + v.revenue, 0),
      totalCosts: user.visits.reduce((sum, v) => sum + v.costs, 0),
      lastVisit: user.visits[0]?.checkIn || null,
    }

    return NextResponse.json({ user: userWithStats })
  } catch (error) {
    if (error instanceof Error && error.message === 'Forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Get user error:', error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 })
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin()
    const { id } = await params

    const body = await request.json()
    const validationResult = updateUserSchema.safeParse(body)

    if (!validationResult.success) {
      return NextResponse.json(
        { error: validationResult.error.errors[0].message },
        { status: 400 }
      )
    }

    const { password, ...otherData } = validationResult.data

    // Same lockout as self-deletion below: the last admin could demote themselves.
    if (id === admin.id && otherData.role && otherData.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'You cannot remove your own admin role' },
        { status: 400 }
      )
    }

    const updateData: Record<string, unknown> = { ...otherData }
    if (password) {
      updateData.password = await hashPassword(password)
      updateData.generatedPassword = password
    }

    const user = await prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        role: true,
        generatedPassword: true,
        createdAt: true,
      },
    })

    return NextResponse.json({ user })
  } catch (error) {
    if (error instanceof Error && error.message === 'Forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Update user error:', error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin()
    const { id } = await params

    // Only admins can delete, so refusing self-deletion leaves at least the caller as admin.
    // ponytail: two admins deleting each other at the same instant still slips through,
    // count admins in a transaction if that ever matters.
    if (id === admin.id) {
      return NextResponse.json(
        { error: 'You cannot delete your own account' },
        { status: 400 }
      )
    }

    await prisma.user.delete({ where: { id } })

    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof Error && error.message === 'Forbidden') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    if (error instanceof Error && error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    console.error('Delete user error:', error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 })
  }
}
