import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../types';
import { ChallanService } from './challans.service';

export class ChallanController {
  public static async getChallans(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status, customerId, page, limit } = req.query;
      const result = await ChallanService.getChallans({
        status: status ? (status as any) : undefined,
        customerId: customerId ? parseInt(String(customerId), 10) : undefined,
        page: page ? parseInt(String(page), 10) : undefined,
        limit: limit ? parseInt(String(limit), 10) : undefined,
      });

      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  public static async getChallanById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const challan = await ChallanService.getChallanById(parseInt(id, 10));

      res.status(200).json({
        success: true,
        data: challan,
      });
    } catch (error) {
      next(error);
    }
  }

  public static async createChallan(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!.id;
      const challan = await ChallanService.createChallan(req.body, userId);

      res.status(201).json({
        success: true,
        data: challan,
      });
    } catch (error) {
      next(error);
    }
  }

  public static async confirmChallan(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const userId = req.user!.id;

      const challan = await ChallanService.confirmChallan(parseInt(id, 10), userId);

      res.status(200).json({
        success: true,
        data: challan,
      });
    } catch (error) {
      next(error);
    }
  }

  public static async cancelChallan(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const challan = await ChallanService.cancelChallan(parseInt(id, 10));

      res.status(200).json({
        success: true,
        data: challan,
      });
    } catch (error) {
      next(error);
    }
  }
}
