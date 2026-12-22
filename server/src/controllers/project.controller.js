import mongoose from 'mongoose';
import { getProjectModel } from '../models/tenant/Project.model.js';

export const createProject = async (req, res, next) => {
    try {
        const { name, description, status } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Project name is required',
            });
        }

        const Project = getProjectModel(req.tenantDb);

        const project = await Project.create({
            name: name.trim(),
            description: description ? description.trim() : '',
            status: status || 'active',
            createdBy: req.user.id,
        });

        return res.status(201).json({
            success: true,
            data: project,
        });
    } catch (error) {
        return next(error);
    }
};

export const getProjects = async (req, res, next) => {
    try {
        const Project = getProjectModel(req.tenantDb);
        const filter = {};

        if (req.query.status) {
            filter.status = req.query.status;
        }

        const projects = await Project.find(filter).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: projects.length,
            data: projects,
        });
    } catch (error) {
        return next(error);
    }
};

export const getProjectById = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid project ID format',
            });
        }

        const Project = getProjectModel(req.tenantDb);
        const project = await Project.findById(id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found in this tenant',
            });
        }

        return res.status(200).json({
            success: true,
            data: project,
        });
    } catch (error) {
        return next(error);
    }
};

export const updateProject = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid project ID format',
            });
        }

        const { name, description, status } = req.body;
        const updates = {};
        if (name !== undefined) updates.name = name.trim();
        if (description !== undefined) updates.description = description.trim();
        if (status !== undefined) updates.status = status;

        const Project = getProjectModel(req.tenantDb);
        const project = await Project.findByIdAndUpdate(
            id,
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found in this tenant',
            });
        }

        return res.status(200).json({
            success: true,
            data: project,
        });
    } catch (error) {
        return next(error);
    }
};

export const deleteProject = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: 'Invalid project ID format',
            });
        }

        const Project = getProjectModel(req.tenantDb);
        const project = await Project.findByIdAndDelete(id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: 'Project not found in this tenant',
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Project deleted successfully',
        });
    } catch (error) {
        return next(error);
    }
};