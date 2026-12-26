"use strict";

const ApiError = require("./ApiError");
const asyncHandler = require("./asyncHandler");
const { ok, created, noContent } = require("./ApiResponse");
const { paginatedList } = require("./query");
const activity = require("../services/activity.service");

/**
 * Factory for the standard owner-scoped CRUD service every resource needs.
 * Feature modules spread it and add their own methods:
 *
 *   const base = crudService(Project, {
 *     searchFields: ["name", "description"],
 *     allowedFilters: { status: {}, priority: {} },
 *     activity: { create: "project.created", update: "project.updated" },
 *   });
 *   module.exports = { ...base, async board(userId, id) { ... } };
 */
function crudService(Model, config = {}) {
  const {
    searchFields = [],
    allowedFilters = {},
    defaultSort = "-createdAt",
    populate,
    activity: activityMap = {},
    titleField = "name",
  } = config;

  const scope = (userId, extra = {}) => ({ user: userId, ...extra });

  async function list(userId, query = {}, extraFilter = {}) {
    return paginatedList(Model, {
      baseFilter: scope(userId, extraFilter),
      query,
      searchFields,
      allowedFilters,
      defaultSort,
      populate,
    });
  }

  async function getById(userId, id) {
    const doc = await (populate
      ? Model.findOne(scope(userId, { _id: id })).populate(populate)
      : Model.findOne(scope(userId, { _id: id })));
    if (!doc) throw ApiError.notFound(`${Model.modelName} not found`);
    return doc;
  }

  async function create(userId, data) {
    const doc = await Model.create({ ...data, user: userId });
    if (activityMap.create) {
      await activity.record({
        user: userId,
        type: activityMap.create,
        entityType: Model.modelName,
        entityId: doc._id,
        title: doc[titleField] || "",
      });
    }
    return doc;
  }

  async function update(userId, id, data) {
    const doc = await getById(userId, id);
    Object.assign(doc, data);
    await doc.save();
    if (activityMap.update) {
      await activity.record({
        user: userId,
        type: activityMap.update,
        entityType: Model.modelName,
        entityId: doc._id,
        title: doc[titleField] || "",
      });
    }
    return doc;
  }

  async function remove(userId, id) {
    const doc = await getById(userId, id);
    await doc.deleteOne();
    if (activityMap.delete) {
      await activity.record({
        user: userId,
        type: activityMap.delete,
        entityType: Model.modelName,
        entityId: id,
        title: doc[titleField] || "",
      });
    }
    return true;
  }

  return { Model, list, getById, create, update, remove };
}

/**
 * Factory for the matching controller. `service` is a crudService result.
 *   const ctrl = crudController(projectService, { key: "project" });
 */
function crudController(service, opts = {}) {
  const { key = "item" } = opts;
  const cap = key.charAt(0).toUpperCase() + key.slice(1);

  return {
    list: asyncHandler(async (req, res) => {
      const { items, meta } = await service.list(req.user.id, req.validatedQuery || req.query);
      return ok(res, { [`${key}s`]: items }, `${cap} list`, { meta });
    }),
    getOne: asyncHandler(async (req, res) => {
      const doc = await service.getById(req.user.id, req.params.id);
      return ok(res, { [key]: doc }, cap);
    }),
    create: asyncHandler(async (req, res) => {
      const doc = await service.create(req.user.id, req.body);
      return created(res, { [key]: doc }, `${cap} created`);
    }),
    update: asyncHandler(async (req, res) => {
      const doc = await service.update(req.user.id, req.params.id, req.body);
      return ok(res, { [key]: doc }, `${cap} updated`);
    }),
    remove: asyncHandler(async (req, res) => {
      await service.remove(req.user.id, req.params.id);
      return noContent(res);
    }),
  };
}

module.exports = { crudService, crudController };
