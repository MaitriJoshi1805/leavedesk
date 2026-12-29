const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { calculateBusinessDays } = require('../src/utils/dateUtils');

const prisma = new PrismaClient();

function addDaysUTC(base, offset) {
  const d = new Date(base.getTime());
  d.setUTCDate(d.getUTCDate() + offset);
  return d;
}

function nextWeekdayUTC(date, minOffset = 0) {
  const d = addDaysUTC(date, minOffset);
  while (d.getUTCDay() === 0 || d.getUTCDay() === 6) {
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return d;
}

function addBusinessDaysUTC(start, numDays) {
  const d = new Date(start.getTime());
  let remaining = Math.max(0, numDays - 1);
  while (remaining > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (d.getUTCDay() !== 0 && d.getUTCDay() !== 6) {
      remaining -= 1;
    }
  }
  return d;
}

async function main() {
  console.log('🌱 Seeding LeaveDesk PostgreSQL database...');

  const now = new Date();
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const currentYear = today.getUTCFullYear();

  // Demo password (for local testing/evaluation only — documented in README.md)
  const demoPassword = process.env.SEED_DEFAULT_PASSWORD || 'LeaveDesk@2026';
  const hrPassword = process.env.SEED_HR_PASSWORD || 'Maitri@1805';
  const passwordHash = await bcrypt.hash(demoPassword, 10);
  const hrPasswordHash = await bcrypt.hash(hrPassword, 10);

  // 1. Seed Departments
  const departmentDefs = [
    { name: 'Engineering', code: 'ENG', description: 'Product engineering, QA, and cloud infrastructure.' },
    { name: 'Human Resources', code: 'HR', description: 'Talent acquisition, people operations, and compliance.' },
    { name: 'Operations', code: 'OPS', description: 'Client delivery, project coordination, and business operations.' },
    { name: 'Finance & Accounts', code: 'FIN', description: 'Payroll, budgeting, billing, and statutory audits.' },
  ];

  const departments = {};
  for (const dept of departmentDefs) {
    const rec = await prisma.department.upsert({
      where: { code: dept.code },
      update: { name: dept.name, description: dept.description, isActive: true },
      create: dept,
    });
    departments[dept.code] = rec;
  }

  // 2. Seed Leave Categories
  const categoryDefs = [
    {
      name: 'Casual Leave',
      code: 'CL',
      description: 'Short-term leave for personal errands, family functions, or planned breaks.',
      annualAllowance: 12,
      isPaid: true,
      isActive: true,
    },
    {
      name: 'Sick Leave',
      code: 'SL',
      description: 'Medical leave for illness, recovery, or health appointments.',
      annualAllowance: 10,
      isPaid: true,
      isActive: true,
    },
    {
      name: 'Earned Leave',
      code: 'EL',
      description: 'Privilege leave accrued for vacations and extended time off.',
      annualAllowance: 15,
      isPaid: true,
      isActive: true,
    },
    {
      name: 'Leave Without Pay',
      code: 'LWP',
      description: 'Unpaid leave approved when paid leave allowances are exhausted.',
      annualAllowance: 30,
      isPaid: false,
      isActive: true,
    },
  ];

  const categories = {};
  for (const cat of categoryDefs) {
    const rec = await prisma.leaveCategory.upsert({
      where: { code: cat.code },
      update: {
        name: cat.name,
        description: cat.description,
        annualAllowance: cat.annualAllowance,
        isPaid: cat.isPaid,
        isActive: cat.isActive,
      },
      create: cat,
    });
    categories[cat.code] = rec;
  }

  // 3. Seed Users (1 HR Admin, 2 Managers, 8 Employees = 11 total)
  const userDefs = [
    {
      employeeCode: 'LD-1001',
      fullName: 'Maitri Joshi',
      email: 'maitri.joshi@leavedesk.com',
      passwordHash: hrPasswordHash,
      departmentCode: 'HR',
      designation: 'HR Administrator',
      role: 'HR_ADMIN',
      joiningDate: '2022-03-14',
    },
    {
      employeeCode: 'LD-1002',
      fullName: 'Rohan Mehta',
      email: 'rohan.mehta@leavedesk.com',
      departmentCode: 'ENG',
      designation: 'Engineering Manager',
      role: 'MANAGER',
      joiningDate: '2022-06-01',
    },
    {
      employeeCode: 'LD-1003',
      fullName: 'Priya Nair',
      email: 'priya.nair@leavedesk.com',
      departmentCode: 'OPS',
      designation: 'Operations Manager',
      role: 'MANAGER',
      joiningDate: '2022-09-12',
    },
    {
      employeeCode: 'LD-1004',
      fullName: 'Aarav Patel',
      email: 'aarav.patel@leavedesk.com',
      departmentCode: 'ENG',
      designation: 'Senior Full Stack Developer',
      role: 'EMPLOYEE',
      joiningDate: '2023-01-16',
    },
    {
      employeeCode: 'LD-1005',
      fullName: 'Neha Verma',
      email: 'neha.verma@leavedesk.com',
      departmentCode: 'ENG',
      designation: 'Frontend Engineer',
      role: 'EMPLOYEE',
      joiningDate: '2023-04-03',
    },
    {
      employeeCode: 'LD-1006',
      fullName: 'Vikram Singh',
      email: 'vikram.singh@leavedesk.com',
      departmentCode: 'ENG',
      designation: 'QA Automation Engineer',
      role: 'EMPLOYEE',
      joiningDate: '2023-08-21',
    },
    {
      employeeCode: 'LD-1007',
      fullName: 'Sneha Joshi',
      email: 'sneha.joshi@leavedesk.com',
      departmentCode: 'ENG',
      designation: 'Backend Engineer',
      role: 'EMPLOYEE',
      joiningDate: '2024-02-05',
    },
    {
      employeeCode: 'LD-1008',
      fullName: 'Karan Desai',
      email: 'karan.desai@leavedesk.com',
      departmentCode: 'OPS',
      designation: 'Project Coordinator',
      role: 'EMPLOYEE',
      joiningDate: '2023-11-06',
    },
    {
      employeeCode: 'LD-1009',
      fullName: 'Meera Iyer',
      email: 'meera.iyer@leavedesk.com',
      departmentCode: 'OPS',
      designation: 'Client Success Specialist',
      role: 'EMPLOYEE',
      joiningDate: '2024-05-13',
    },
    {
      employeeCode: 'LD-1010',
      fullName: 'Siddharth Rao',
      email: 'siddharth.rao@leavedesk.com',
      departmentCode: 'FIN',
      designation: 'Senior Accountant',
      role: 'EMPLOYEE',
      joiningDate: '2023-07-10',
    },
    {
      employeeCode: 'LD-1011',
      fullName: 'Divya Kulkarni',
      email: 'divya.kulkarni@leavedesk.com',
      departmentCode: 'HR',
      designation: 'Talent Acquisition Specialist',
      role: 'EMPLOYEE',
      joiningDate: '2024-09-02',
    },
  ];

  const users = {};
  for (const u of userDefs) {
    const userHash = u.passwordHash || passwordHash;
    const rec = await prisma.user.upsert({
      where: { employeeCode: u.employeeCode },
      update: {
        fullName: u.fullName,
        email: u.email,
        passwordHash: userHash,
        departmentId: departments[u.departmentCode].id,
        designation: u.designation,
        role: u.role,
        isActive: true,
      },
      create: {
        employeeCode: u.employeeCode,
        fullName: u.fullName,
        email: u.email,
        passwordHash: userHash,
        departmentId: departments[u.departmentCode].id,
        designation: u.designation,
        role: u.role,
        joiningDate: new Date(`${u.joiningDate}T00:00:00.000Z`),
        isActive: true,
      },
    });
    users[u.employeeCode] = rec;
  }

  // 4. Initialize Leave Balances for all users & categories
  for (const u of Object.values(users)) {
    for (const cat of Object.values(categories)) {
      await prisma.leaveBalance.upsert({
        where: {
          employeeId_leaveCategoryId_year: {
            employeeId: u.id,
            leaveCategoryId: cat.id,
            year: currentYear,
          },
        },
        update: {},
        create: {
          employeeId: u.id,
          leaveCategoryId: cat.id,
          totalAllocatedDays: cat.annualAllowance,
          usedDays: 0,
          remainingDays: cat.annualAllowance,
          year: currentYear,
        },
      });
    }
  }

  // Helper to seed requests idempotently by requestCode
  const sampleRequests = [
    // Approved requests (including active today!)
    {
      requestCode: `LR-${currentYear}-0001`,
      emp: 'LD-1005',
      cat: 'SL',
      start: addDaysUTC(today, -1),
      days: 3,
      reason: 'Recovering from seasonal flu as advised by doctor.',
      status: 'APPROVED',
      reviewer: 'LD-1002',
      remark: 'Approved. Wishing you a speedy recovery!',
    },
    {
      requestCode: `LR-${currentYear}-0002`,
      emp: 'LD-1004',
      cat: 'CL',
      start: nextWeekdayUTC(today, -45),
      days: 2,
      reason: 'Attending cousin wedding ceremony in Jaipur.',
      status: 'APPROVED',
      reviewer: 'LD-1002',
      remark: 'Approved, handoff confirmed with Sneha.',
    },
    {
      requestCode: `LR-${currentYear}-0003`,
      emp: 'LD-1006',
      cat: 'EL',
      start: nextWeekdayUTC(today, -30),
      days: 4,
      reason: 'Family vacation to Kerala backwaters.',
      status: 'APPROVED',
      reviewer: 'LD-1002',
      remark: 'Enjoy your vacation!',
    },
    {
      requestCode: `LR-${currentYear}-0004`,
      emp: 'LD-1008',
      cat: 'CL',
      start: nextWeekdayUTC(today, -20),
      days: 2,
      reason: 'Relocation and home shifting formalities.',
      status: 'APPROVED',
      reviewer: 'LD-1003',
      remark: 'Approved by Operations.',
    },
    {
      requestCode: `LR-${currentYear}-0005`,
      emp: 'LD-1010',
      cat: 'EL',
      start: nextWeekdayUTC(today, -15),
      days: 3,
      reason: 'Scheduled personal travel after quarterly closing.',
      status: 'APPROVED',
      reviewer: 'LD-1001',
      remark: 'Approved post Q-close signoff.',
    },
    // Rejected requests
    {
      requestCode: `LR-${currentYear}-0006`,
      emp: 'LD-1007',
      cat: 'CL',
      start: nextWeekdayUTC(today, -10),
      days: 3,
      reason: 'Personal trip with college friends.',
      status: 'REJECTED',
      reviewer: 'LD-1002',
      remark: 'Conflicts with production release freeze. Please reschedule.',
    },
    {
      requestCode: `LR-${currentYear}-0007`,
      emp: 'LD-1009',
      cat: 'EL',
      start: nextWeekdayUTC(today, -8),
      days: 5,
      reason: 'Extended road trip across Himachal.',
      status: 'REJECTED',
      reviewer: 'LD-1003',
      remark: 'Insufficient notice period for peak client onboarding week.',
    },
    // Pending requests (upcoming working days)
    {
      requestCode: `LR-${currentYear}-0008`,
      emp: 'LD-1004',
      cat: 'EL',
      start: nextWeekdayUTC(today, 5),
      days: 3,
      reason: 'Long weekend family trip to Udaipur.',
      status: 'PENDING',
    },
    {
      requestCode: `LR-${currentYear}-0009`,
      emp: 'LD-1006',
      cat: 'CL',
      start: nextWeekdayUTC(today, 8),
      days: 1,
      reason: 'Passport renewal appointment at regional office.',
      status: 'PENDING',
    },
    {
      requestCode: `LR-${currentYear}-0010`,
      emp: 'LD-1008',
      cat: 'SL',
      start: nextWeekdayUTC(today, 4),
      days: 2,
      reason: 'Scheduled dental procedure and follow-up rest.',
      status: 'PENDING',
    },
    {
      requestCode: `LR-${currentYear}-0011`,
      emp: 'LD-1011',
      cat: 'CL',
      start: nextWeekdayUTC(today, 10),
      days: 2,
      reason: 'Family function at hometown.',
      status: 'PENDING',
    },
    {
      requestCode: `LR-${currentYear}-0012`,
      emp: 'LD-1009',
      cat: 'CL',
      start: nextWeekdayUTC(today, 6),
      days: 2,
      reason: 'Attending sister graduation ceremony.',
      status: 'PENDING',
    },
  ];

  // Clamp dates inside currentYear so balances match the year properly
  const yearStart = new Date(Date.UTC(currentYear, 0, 2));
  const yearEnd = new Date(Date.UTC(currentYear, 11, 28));

  for (const r of sampleRequests) {
    const existing = await prisma.leaveRequest.findUnique({ where: { requestCode: r.requestCode } });
    if (existing) continue;

    let startDate = r.start;
    if (startDate.getUTCFullYear() < currentYear) startDate = nextWeekdayUTC(yearStart, 5);
    if (startDate.getUTCFullYear() > currentYear) startDate = addDaysUTC(yearEnd, -10);
    // For active-today request, ensure today is included
    if (r.requestCode.endsWith('0001')) {
      startDate = addDaysUTC(today, -1);
      if (startDate.getUTCFullYear() < currentYear) startDate = today;
    }
    let endDate = addBusinessDaysUTC(startDate, r.days);
    if (endDate.getUTCFullYear() > currentYear) endDate = yearEnd;
    if (r.requestCode.endsWith('0001') && endDate < today) endDate = addDaysUTC(today, 1);

    const actualDays = Math.max(1, calculateBusinessDays(startDate, endDate));
    const employee = users[r.emp];
    const category = categories[r.cat];
    const reviewer = r.reviewer ? users[r.reviewer] : null;

    await prisma.leaveRequest.create({
      data: {
        requestCode: r.requestCode,
        employeeId: employee.id,
        leaveCategoryId: category.id,
        startDate,
        endDate,
        numberOfDays: actualDays,
        reason: r.reason,
        status: r.status,
        managerRemark: r.remark || null,
        reviewedById: reviewer ? reviewer.id : null,
        reviewedAt: reviewer ? new Date() : null,
      },
    });
  }

  // Recompute leave_balances accurately from APPROVED leave requests in currentYear
  const approvedRequests = await prisma.leaveRequest.findMany({
    where: {
      status: 'APPROVED',
      startDate: {
        gte: new Date(Date.UTC(currentYear, 0, 1)),
        lte: new Date(Date.UTC(currentYear, 11, 31)),
      },
    },
  });

  const usedMap = new Map();
  for (const ar of approvedRequests) {
    const key = `${ar.employeeId}__${ar.leaveCategoryId}`;
    usedMap.set(key, (usedMap.get(key) || 0) + ar.numberOfDays);
  }

  const allBalances = await prisma.leaveBalance.findMany({ where: { year: currentYear } });
  for (const bal of allBalances) {
    const cat = Object.values(categories).find((c) => c.id === bal.leaveCategoryId);
    const key = `${bal.employeeId}__${bal.leaveCategoryId}`;
    const used = usedMap.get(key) || 0;
    const allocated = Number(bal.totalAllocatedDays || cat.annualAllowance);
    const remaining = Math.max(0, allocated - used);
    await prisma.leaveBalance.update({
      where: { id: bal.id },
      data: {
        usedDays: used,
        remainingDays: remaining,
      },
    });
  }

  // Seed Notifications & Activity Logs only if empty
  const existingNotifs = await prisma.notification.count();
  if (existingNotifs === 0) {
    await prisma.notification.createMany({
      data: [
        {
          userId: users['LD-1002'].id,
          title: 'Pending Leave Approvals',
          message: 'Aarav Patel and Vikram Singh have pending leave requests awaiting your review.',
          type: 'REQUEST_SUBMITTED',
          isRead: false,
        },
        {
          userId: users['LD-1003'].id,
          title: 'Pending Leave Approvals',
          message: 'Karan Desai and Meera Iyer have pending leave requests awaiting your review.',
          type: 'REQUEST_SUBMITTED',
          isRead: false,
        },
        {
          userId: users['LD-1004'].id,
          title: 'Leave Request Approved',
          message: `Your Casual Leave request (LR-${currentYear}-0002) was approved by Rohan Mehta.`,
          type: 'REQUEST_APPROVED',
          isRead: false,
        },
        {
          userId: users['LD-1007'].id,
          title: 'Leave Request Rejected',
          message: `Your Casual Leave request (LR-${currentYear}-0006) was rejected: Conflicts with production release freeze.`,
          type: 'REQUEST_REJECTED',
          isRead: false,
        },
        {
          userId: users['LD-1001'].id,
          title: 'System Ready',
          message: 'LeaveDesk has been initialized with 4 departments, 11 team members, and active leave policies.',
          type: 'SYSTEM',
          isRead: false,
        },
      ],
    });
  }

  const existingLogs = await prisma.activityLog.count();
  if (existingLogs === 0) {
    await prisma.activityLog.createMany({
      data: [
        {
          actorId: users['LD-1001'].id,
          action: 'SYSTEM_SEEDED',
          entityType: 'SYSTEM',
          description: 'Initialized LeaveDesk workspace with departments, employees, and leave categories.',
        },
        {
          actorId: users['LD-1002'].id,
          action: 'LEAVE_APPROVED',
          entityType: 'LEAVE_REQUEST',
          description: `Rohan Mehta approved Neha Verma's SL request LR-${currentYear}-0001.`,
        },
        {
          actorId: users['LD-1004'].id,
          action: 'LEAVE_SUBMITTED',
          entityType: 'LEAVE_REQUEST',
          description: `Aarav Patel submitted Earned Leave request LR-${currentYear}-0008.`,
        },
        {
          actorId: users['LD-1003'].id,
          action: 'LEAVE_REJECTED',
          entityType: 'LEAVE_REQUEST',
          description: `Priya Nair rejected Meera Iyer's EL request LR-${currentYear}-0007.`,
        },
      ],
    });
  }

  console.log('✅ LeaveDesk database seeded successfully!');
  console.log('   Sample accounts:');
  console.log('   - HR Admin : maitri.joshi@leavedesk.com (password: ' + hrPassword + ')');
  console.log('   - Manager  : rohan.mehta@leavedesk.com (Engineering, password: ' + demoPassword + ')');
  console.log('   - Manager  : priya.nair@leavedesk.com (Operations, password: ' + demoPassword + ')');
  console.log('   - Employee : aarav.patel@leavedesk.com (Engineering, password: ' + demoPassword + ')');
}

main()
  .catch((err) => {
    console.error('❌ Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
