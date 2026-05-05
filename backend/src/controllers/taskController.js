const taskService = require('../services/taskService');

async function listTasks(req, res, next) {
  try {
    const result = await taskService.listTasks(
      req.params.projectId,
      req.user.id,
      req.user.role,
      req.query
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function getTask(req, res, next) {
  try {
    const task = await taskService.getTaskById(req.params.id);
    res.json({ task });
  } catch (err) {
    next(err);
  }
}

async function createTask(req, res, next) {
  try {
    const task = await taskService.createTask(req.params.projectId, req.body, req.user.id);
    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
}

async function updateTask(req, res, next) {
  try {
    const task = await taskService.updateTask(req.params.id, req.body, req.user.id);
    res.json({ task });
  } catch (err) {
    next(err);
  }
}

async function deleteTask(req, res, next) {
  try {
    await taskService.deleteTask(req.params.id, req.user.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}

async function getMyTasks(req, res, next) {
  try {
    const result = await taskService.getMyTasks(req.user.id, req.query);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = { listTasks, getTask, createTask, updateTask, deleteTask, getMyTasks };
