import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { CategoryService } from '../services/category.service.js';

export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  list = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const categories = await this.categoryService.listCategories(req.userId!);
      res.status(200).json({ categories });
    } catch (err) {
      next(err);
    }
  };

  create = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const category = await this.categoryService.createCategory(req.userId!, req.body);
      res.status(201).json({ category });
    } catch (err) {
      next(err);
    }
  };

  update = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const category = await this.categoryService.updateCategory(
        req.userId!,
        String(req.params.id),
        req.body,
      );
      res.status(200).json({ category });
    } catch (err) {
      next(err);
    }
  };

  remove = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const query = (req.validatedQuery as { reassignTo?: string }) ?? {};
      await this.categoryService.deleteCategory(
        req.userId!,
        String(req.params.id),
        query.reassignTo,
      );
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  };
}
