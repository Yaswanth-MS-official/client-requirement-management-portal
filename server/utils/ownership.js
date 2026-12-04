const Project = require('../models/Project');
const { AppError } = require('../utils/apiResponse');

/**
 * Ensures the requesting user is authorized to access a given project.
 * Admin: all projects
 * Manager: projects they manage
 * Employee: projects where they are in teamMembers
 * Client: projects belonging to their clientProfile
 */
const assertProjectAccess = async (projectId, user) => {
  const project = await Project.findById(projectId).populate('client', 'companyName contactPerson email userAccount');
  if (!project) {
    throw new AppError('Project not found', 404);
  }

  if (user.role === 'admin') return project;

  if (user.role === 'manager') {
    if (project.manager?.toString() === user._id.toString()) return project;
    throw new AppError('You do not have access to this project', 403);
  }

  if (user.role === 'employee') {
    const isMember = project.teamMembers.some((m) => m.toString() === user._id.toString());
    if (isMember) return project;
    throw new AppError('You are not assigned to this project', 403);
  }

  if (user.role === 'client') {
    const clientProfileId = user.clientProfile?.toString();
    const projectClientId = project.client?._id?.toString() || project.client?.toString();
    if (clientProfileId && projectClientId === clientProfileId) return project;
    throw new AppError('You do not have access to another client’s project', 403);
  }

  throw new AppError('Unauthorized role', 403);
};

const buildProjectScopeFilter = (user) => {
  if (user.role === 'admin') return {};
  if (user.role === 'manager') return { manager: user._id };
  if (user.role === 'employee') return { teamMembers: user._id };
  if (user.role === 'client') return { client: user.clientProfile || null };
  return { _id: null };
};

module.exports = { assertProjectAccess, buildProjectScopeFilter };
