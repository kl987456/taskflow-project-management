const projectService = require('../services/projectService');

async function listProjects(req, res, next) {
  try {
    const result = await projectService.listProjects(req.user.id, req.user.role, req.query);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function getProject(req, res, next) {
  try {
    const project = await projectService.getProjectById(req.params.id);
    res.json({ project });
  } catch (err) {
    next(err);
  }
}

async function createProject(req, res, next) {
  try {
    const project = await projectService.createProject(req.body, req.user.id);
    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
}

async function updateProject(req, res, next) {
  try {
    const project = await projectService.updateProject(req.params.id, req.body, req.user.id);
    res.json({ project });
  } catch (err) {
    next(err);
  }
}

async function deleteProject(req, res, next) {
  try {
    await projectService.deleteProject(req.params.id, req.user.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

async function getMembers(req, res, next) {
  try {
    const members = await projectService.getMembers(req.params.id);
    res.json({ members });
  } catch (err) {
    next(err);
  }
}

async function addMember(req, res, next) {
  try {
    const { userId, role } = req.body;
    const member = await projectService.addMember(req.params.id, userId, role, req.user.id);
    res.status(201).json({ member });
  } catch (err) {
    next(err);
  }
}

async function removeMember(req, res, next) {
  try {
    await projectService.removeMember(req.params.id, req.params.userId, req.user.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  getMembers,
  addMember,
  removeMember,
};
