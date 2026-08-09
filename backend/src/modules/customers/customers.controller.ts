import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../../types';
import { CustomerService } from './customers.service';

export class CustomerController {
  public static async getCustomers(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { search, status, page, limit } = req.query;
      const result = await CustomerService.getCustomers({
        search: search ? String(search) : undefined,
        status: status ? String(status) : undefined,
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

  public static async getCustomerById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const customer = await CustomerService.getCustomerById(parseInt(id, 10));

      res.status(200).json({
        success: true,
        data: customer,
      });
    } catch (error) {
      next(error);
    }
  }

  public static async createCustomer(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const customer = await CustomerService.createCustomer(req.body);

      res.status(201).json({
        success: true,
        data: customer,
      });
    } catch (error) {
      next(error);
    }
  }

  public static async updateCustomer(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const customer = await CustomerService.updateCustomer(parseInt(id, 10), req.body);

      res.status(200).json({
        success: true,
        data: customer,
      });
    } catch (error) {
      next(error);
    }
  }

  public static async addFollowUpNote(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { note } = req.body;
      const userId = req.user!.id; // guaranteed by requireAuth
      
      const newNote = await CustomerService.addFollowUpNote(parseInt(id, 10), note, userId);

      res.status(201).json({
        success: true,
        data: newNote,
      });
    } catch (error) {
      next(error);
    }
  }
}
