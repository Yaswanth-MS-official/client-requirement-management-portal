const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Department = require('./models/Department');
const Client = require('./models/Client');
const Project = require('./models/Project');
const Requirement = require('./models/Requirement');
const RequirementVersion = require('./models/RequirementVersion');
const Task = require('./models/Task');
const Subtask = require('./models/Subtask');
const Milestone = require('./models/Milestone');
const ProjectTeam = require('./models/ProjectTeam');
const Notification = require('./models/Notification');
const ActivityLog = require('./models/ActivityLog');
const Setting = require('./models/Setting');

const seedDatabase = async () => {
  try {
    await connectDB();

    await Promise.all([
      User.deleteMany({}),
      Department.deleteMany({}),
      Client.deleteMany({}),
      Project.deleteMany({}),
      Requirement.deleteMany({}),
      RequirementVersion.deleteMany({}),
      Task.deleteMany({}),
      Subtask.deleteMany({}),
      Milestone.deleteMany({}),
      ProjectTeam.deleteMany({}),
      Notification.deleteMany({}),
      ActivityLog.deleteMany({}),
      Setting.deleteMany({}),
    ]);

    const engDept = await Department.create({ name: 'Engineering', description: 'Core software development and architecture' });
    const designDept = await Department.create({ name: 'Product Design', description: 'UI/UX design and prototyping' });
    const qaDept = await Department.create({ name: 'Quality Assurance', description: 'Automated and manual testing' });

    const admin = await User.create({
      name: 'Elena Vance',
      email: 'admin@reqflow.io',
      password: 'Password@123',
      role: 'admin',
      jobTitle: 'VP of Engineering',
      department: engDept._id,
      phone: '+1-555-0101',
    });

    const pm1 = await User.create({
      name: 'Marcus Chen',
      email: 'manager@reqflow.io',
      password: 'Password@123',
      role: 'manager',
      jobTitle: 'Senior Project Manager',
      department: engDept._id,
      phone: '+1-555-0102',
    });

    const emp1 = await User.create({
      name: 'Priya Sharma',
      email: 'employee@reqflow.io',
      password: 'Password@123',
      role: 'employee',
      jobTitle: 'Full-Stack Developer',
      department: engDept._id,
      phone: '+1-555-0103',
    });

    const emp2 = await User.create({
      name: 'Liam OConnor',
      email: 'liam@reqflow.io',
      password: 'Password@123',
      role: 'employee',
      jobTitle: 'UI/UX Designer',
      department: designDept._id,
      phone: '+1-555-0104',
    });

    const emp3 = await User.create({
      name: 'Sofia Martinez',
      email: 'sofia@reqflow.io',
      password: 'Password@123',
      role: 'employee',
      jobTitle: 'QA Lead',
      department: qaDept._id,
      phone: '+1-555-0105',
    });

    await Department.findByIdAndUpdate(engDept._id, { head: admin._id });
    await Department.findByIdAndUpdate(designDept._id, { head: emp2._id });
    await Department.findByIdAndUpdate(qaDept._id, { head: emp3._id });

    const client1 = await Client.create({
      companyName: 'FinTrust Global Corp',
      contactPerson: 'David Sterling',
      email: 'client@reqflow.io',
      phone: '+1-555-0201',
      address: '350 Fifth Avenue, New York, NY',
      industryType: 'FinTech',
      status: 'Active',
      assignedManager: pm1._id,
    });

    const clientUser = await User.create({
      name: 'David Sterling',
      email: 'client@reqflow.io',
      password: 'Password@123',
      role: 'client',
      jobTitle: 'Product Director',
      clientProfile: client1._id,
      phone: '+1-555-0201',
    });

    client1.userAccount = clientUser._id;
    await client1.save();

    const client2 = await Client.create({
      companyName: 'MedCore Health Systems',
      contactPerson: 'Dr. Hannah Brooks',
      email: 'hannah@medcore.io',
      phone: '+1-555-0202',
      address: '1200 Boylston St, Boston, MA',
      industryType: 'Healthcare',
      status: 'Active',
      assignedManager: pm1._id,
    });

    const proj1 = await Project.create({
      name: 'FinTrust Wealth Portal v2',
      code: 'PRJ-0101',
      description: 'Next-generation enterprise wealth management dashboard with real-time portfolio analytics.',
      client: client1._id,
      manager: pm1._id,
      teamMembers: [emp1._id, emp2._id, emp3._id],
      department: engDept._id,
      startDate: new Date(Date.now() - 20 * 86400000),
      expectedCompletionDate: new Date(Date.now() + 45 * 86400000),
      budget: 145000,
      priority: 'High',
      status: 'Active',
      completionPercentage: 50,
      createdBy: admin._id,
    });

    const proj2 = await Project.create({
      name: 'MedCore Telehealth Mobile App',
      code: 'PRJ-0102',
      description: 'HIPAA-compliant video consultation and patient intake platform.',
      client: client2._id,
      manager: pm1._id,
      teamMembers: [emp1._id, emp3._id],
      department: engDept._id,
      startDate: new Date(Date.now() - 10 * 86400000),
      expectedCompletionDate: new Date(Date.now() + 60 * 86400000),
      budget: 95000,
      priority: 'Critical',
      status: 'Active',
      completionPercentage: 25,
      createdBy: admin._id,
    });

    await ProjectTeam.insertMany([
      { project: proj1._id, user: emp1._id, roleInProject: 'Developer', allocationPercentage: 60, assignedBy: pm1._id },
      { project: proj1._id, user: emp2._id, roleInProject: 'Designer', allocationPercentage: 50, assignedBy: pm1._id },
      { project: proj1._id, user: emp3._id, roleInProject: 'QA Engineer', allocationPercentage: 40, assignedBy: pm1._id },
      { project: proj2._id, user: emp1._id, roleInProject: 'Tech Lead', allocationPercentage: 40, assignedBy: pm1._id },
    ]);

    await Milestone.insertMany([
      { project: proj1._id, title: 'Architecture & Auth Setup', dueDate: new Date(Date.now() - 5 * 86400000), status: 'Completed', completionPercentage: 100, completedAt: new Date() },
      { project: proj1._id, title: 'Portfolio Analytics Module', dueDate: new Date(Date.now() + 14 * 86400000), status: 'In Progress', completionPercentage: 60 },
      { project: proj1._id, title: 'UAT & Production Launch', dueDate: new Date(Date.now() + 40 * 86400000), status: 'Pending', completionPercentage: 0 },
      { project: proj2._id, title: 'Patient Onboarding Flow', dueDate: new Date(Date.now() + 20 * 86400000), status: 'In Progress', completionPercentage: 35 },
    ]);

    const req1 = await Requirement.create({
      title: 'Multi-Factor Authentication & SSO',
      reqCode: 'REQ-1001',
      description: 'Implement SAML 2.0 SSO and TOTP-based MFA for all institutional client logins.',
      category: 'Security',
      businessObjectives: 'Meet SOC2 Type II compliance for enterprise banking clients.',
      functionalRequirements: 'Support Okta, Azure AD, and authenticator app MFA.',
      nonFunctionalRequirements: 'Login latency < 400ms at p95.',
      priority: 'Critical',
      status: 'Approved',
      expectedDeliveryDate: new Date(Date.now() + 15 * 86400000),
      project: proj1._id,
      client: client1._id,
      submittedBy: clientUser._id,
      assignedManager: pm1._id,
      approvalHistory: [
        { action: 'Submitted', performedBy: clientUser._id, comment: 'Initial submission by client' },
        { action: 'Approved', performedBy: pm1._id, comment: 'Approved and scheduled for Sprint 2' },
      ],
    });

    await RequirementVersion.create({
      requirement: req1._id,
      versionNumber: 1,
      title: req1.title,
      description: req1.description,
      category: req1.category,
      priority: req1.priority,
      status: req1.status,
      changeSummary: 'Initial version',
      editedBy: clientUser._id,
    });

    const req2 = await Requirement.create({
      title: 'Automated PDF Portfolio Statements',
      reqCode: 'REQ-1002',
      description: 'Allow wealth advisors and clients to export branded monthly PDF statements.',
      category: 'Feature',
      businessObjectives: 'Reduce manual reporting overhead by 70%.',
      functionalRequirements: 'Generate PDF with holdings table, asset allocation chart, and disclaimers.',
      nonFunctionalRequirements: 'PDF generation under 3 seconds.',
      priority: 'High',
      status: 'Under Review',
      expectedDeliveryDate: new Date(Date.now() + 25 * 86400000),
      project: proj1._id,
      client: client1._id,
      submittedBy: clientUser._id,
      assignedManager: pm1._id,
      approvalHistory: [
        { action: 'Submitted', performedBy: clientUser._id, comment: 'Submitted for review' },
        { action: 'Under Review', performedBy: pm1._id, comment: 'Reviewing PDF template specs' },
      ],
    });

    const t1 = await Task.create({
      title: 'Implement OAuth2 & SAML Callback API',
      taskCode: 'TSK-1001',
      description: 'Build backend callback endpoints and JWT session issuance for SSO.',
      project: proj1._id,
      requirement: req1._id,
      assignedTo: emp1._id,
      createdBy: pm1._id,
      priority: 'Critical',
      status: 'Completed',
      dueDate: new Date(Date.now() - 2 * 86400000),
      progress: 100,
      completedAt: new Date(),
    });

    const t2 = await Task.create({
      title: 'Design Portfolio Holdings Dashboard UI',
      taskCode: 'TSK-1002',
      description: 'Create responsive Figma specs and Tailwind components for holdings breakdown.',
      project: proj1._id,
      requirement: req2._id,
      assignedTo: emp2._id,
      createdBy: pm1._id,
      priority: 'High',
      status: 'In Progress',
      dueDate: new Date(Date.now() + 4 * 86400000),
      progress: 50,
    });

    await Task.create({
      title: 'End-to-End MFA Security Regression Suite',
      taskCode: 'TSK-1003',
      description: 'Write automated tests covering invalid TOTP codes, expired tokens, and rate limits.',
      project: proj1._id,
      requirement: req1._id,
      assignedTo: emp3._id,
      createdBy: pm1._id,
      priority: 'High',
      status: 'In Review',
      dueDate: new Date(Date.now() + 2 * 86400000),
      progress: 90,
    });

    await Task.create({
      title: 'Configure WebRTC Signaling Server',
      taskCode: 'TSK-1004',
      description: 'Set up Socket.IO signaling rooms for encrypted telehealth calls.',
      project: proj2._id,
      assignedTo: emp1._id,
      createdBy: pm1._id,
      priority: 'Medium',
      status: 'To Do',
      dueDate: new Date(Date.now() + 10 * 86400000),
      progress: 0,
    });

    await Subtask.insertMany([
      { task: t2._id, title: 'Create responsive card grid', isCompleted: true, completedAt: new Date() },
      { task: t2._id, title: 'Add dark mode chart palette', isCompleted: false },
    ]);

    await Setting.create({
      companyName: 'ReqFlow Enterprise Technologies',
      companyEmail: 'support@reqflow.io',
      updatedBy: admin._id,
    });

    await Notification.create({
      recipient: emp1._id,
      sender: pm1._id,
      type: 'task_assigned',
      title: 'New Task Assigned',
      message: 'Marcus Chen assigned you "Configure WebRTC Signaling Server"',
      link: '/tasks',
    });

    await ActivityLog.create({
      user: admin._id,
      action: 'Seeded Enterprise Workspace',
      entityType: 'Settings',
      details: 'Initialized ReqFlow Enterprise Portal with sample data',
    });

    console.log('Seed completed successfully!');
    console.log('Demo Accounts (Password for all: Password@123):');
    console.log('  Admin:    admin@reqflow.io');
    console.log('  Manager:  manager@reqflow.io');
    console.log('  Employee: employee@reqflow.io');
    console.log('  Client:   client@reqflow.io');
    await mongoose.connection.close();
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seedDatabase();
