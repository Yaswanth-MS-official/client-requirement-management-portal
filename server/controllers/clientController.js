const Client = require('../models/Client');
const User = require('../models/User');
const Project = require('../models/Project');
const { sendResponse, AppError, asyncHandler } = require('../utils/apiResponse');
const { getPagination, buildPaginationMeta } = require('../utils/pagination');
const { logActivity } = require('../utils/auditLogger');

exports.getClients = asyncHandler(async (req, res) => {
  const { page, limit, skip, sort } = getPagination(req.query);
  const filter = {};

  if (req.user.role === 'manager') {
    filter.assignedManager = req.user._id;
  }
  if (req.query.status) filter.status = req.query.status;
  if (req.query.industryType) filter.industryType = req.query.industryType;
  if (req.query.search) {
    const regex = new RegExp(req.query.search, 'i');
    filter.$or = [{ companyName: regex }, { contactPerson: regex }, { email: regex }];
  }

  const [clients, total] = await Promise.all([
    Client.find(filter)
      .populate('assignedManager', 'name email avatar')
      .populate('userAccount', 'name email isActive')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Client.countDocuments(filter),
  ]);

  const clientIds = clients.map((c) => c._id);
  const projectCounts = await Project.aggregate([
    { $match: { client: { $in: clientIds } } },
    { $group: { _id: '$client', count: { $sum: 1 } } },
  ]);
  const countMap = Object.fromEntries(projectCounts.map((p) => [p._id.toString(), p.count]));

  const enriched = clients.map((c) => ({
    ...c.toObject(),
    projectCount: countMap[c._id.toString()] || 0,
  }));

  sendResponse(res, 200, {
    message: 'Clients retrieved',
    data: enriched,
    meta: buildPaginationMeta(total, page, limit),
  });
});

exports.getClientById = asyncHandler(async (req, res, next) => {
  const client = await Client.findById(req.params.id)
    .populate('assignedManager', 'name email phone avatar')
    .populate('userAccount', 'name email isActive lastLogin');
  if (!client) return next(new AppError('Client not found', 404));

  if (req.user.role === 'client' && req.user.clientProfile?.toString() !== client._id.toString()) {
    return next(new AppError('Access denied', 403));
  }

  const projects = await Project.find({ client: client._id })
    .populate('manager', 'name email')
    .sort({ createdAt: -1 });

  sendResponse(res, 200, {
    message: 'Client details retrieved',
    data: { client, projects },
  });
});

exports.createClient = asyncHandler(async (req, res, next) => {
  const {
    companyName,
    contactPerson,
    email,
    phone,
    address,
    industryType,
    status,
    assignedManager,
    notes,
    createPortalAccount,
    portalPassword,
  } = req.body;

  const client = await Client.create({
    companyName,
    contactPerson,
    email,
    phone,
    address,
    industryType,
    status: status || 'Active',
    assignedManager: assignedManager || null,
    notes,
  });

  if (createPortalAccount) {
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (!existingUser) {
      const portalUser = await User.create({
        name: contactPerson,
        email: email.toLowerCase(),
        password: portalPassword || 'Client@123',
        role: 'client',
        phone,
        jobTitle: 'Client Representative',
        clientProfile: client._id,
      });
      client.userAccount = portalUser._id;
      await client.save();
    }
  }

  const populated = await Client.findById(client._id)
    .populate('assignedManager', 'name email')
    .populate('userAccount', 'name email isActive');

  await logActivity({
    userId: req.user._id,
    action: 'Created Client',
    entityType: 'Client',
    entityId: client._id,
    details: `Added client ${client.companyName}`,
    ipAddress: req.ip,
  });

  sendResponse(res, 201, { message: 'Client created successfully', data: populated });
});

exports.updateClient = asyncHandler(async (req, res, next) => {
  const allowed = ['companyName', 'contactPerson', 'email', 'phone', 'address', 'industryType', 'status', 'assignedManager', 'notes'];
  const updates = {};
  allowed.forEach((f) => {
    if (req.body[f] !== undefined) updates[f] = req.body[f] === '' && f === 'assignedManager' ? null : req.body[f];
  });

  const client = await Client.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  })
    .populate('assignedManager', 'name email')
    .populate('userAccount', 'name email isActive');

  if (!client) return next(new AppError('Client not found', 404));

  await logActivity({
    userId: req.user._id,
    action: 'Updated Client',
    entityType: 'Client',
    entityId: client._id,
    details: `Updated client ${client.companyName}`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Client updated successfully', data: client });
});

exports.deleteClient = asyncHandler(async (req, res, next) => {
  const client = await Client.findByIdAndDelete(req.params.id);
  if (!client) return next(new AppError('Client not found', 404));

  if (client.userAccount) {
    await User.findByIdAndUpdate(client.userAccount, { isActive: false });
  }

  await logActivity({
    userId: req.user._id,
    action: 'Deleted Client',
    entityType: 'Client',
    entityId: client._id,
    details: `Deleted client ${client.companyName}`,
    ipAddress: req.ip,
  });

  sendResponse(res, 200, { message: 'Client deleted successfully' });
});
