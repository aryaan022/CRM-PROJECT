import { Op } from 'sequelize';
import { Customer, FollowUpNote, User } from '../../models';
import { AppError } from '../../utils/AppError';

export class CustomerService {
  public static async getCustomers(options: {
    search?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) {
    const page = options.page || 1;
    const limit = options.limit || 10;
    const offset = (page - 1) * limit;

    const whereClause: any = {};

    if (options.status) {
      whereClause.status = options.status;
    }

    if (options.search) {
      whereClause[Op.or] = [
        { name: { [Op.like]: `%${options.search}%` } },
        { mobile: { [Op.like]: `%${options.search}%` } },
        { email: { [Op.like]: `%${options.search}%` } },
        { businessName: { [Op.like]: `%${options.search}%` } },
      ];
    }

    const { rows, count } = await Customer.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
    });

    return {
      customers: rows,
      total: count,
      page,
      totalPages: Math.ceil(count / limit),
    };
  }

  public static async getCustomerById(id: number) {
    const customer = await Customer.findByPk(id, {
      include: [
        {
          model: FollowUpNote,
          as: 'followUpNotes',
          include: [
            {
              model: User,
              as: 'creator',
              attributes: ['id', 'username', 'role'],
            },
          ],
        },
      ],
      order: [[{ model: FollowUpNote, as: 'followUpNotes' }, 'createdAt', 'DESC']],
    });

    if (!customer) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
    }

    return customer;
  }

  public static async createCustomer(data: any) {
    // Basic server-side validation
    const { name, mobile, email, businessName, customerType, address, status, followUpDate, notes, gstNumber } = data;
    if (!name || !mobile || !email || !businessName || !customerType || !address) {
      throw new AppError(400, 'BAD_REQUEST', 'Required fields are missing.');
    }

    const customer = await Customer.create({
      name,
      mobile,
      email,
      businessName,
      gstNumber: gstNumber || null,
      customerType,
      address,
      status: status || 'Lead',
      followUpDate: followUpDate || null,
      notes: notes || null,
    });

    return customer;
  }

  public static async updateCustomer(id: number, data: any) {
    const customer = await Customer.findByPk(id);
    if (!customer) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
    }

    const { name, mobile, email, businessName, gstNumber, customerType, address, status, followUpDate, notes } = data;

    await customer.update({
      name: name !== undefined ? name : customer.name,
      mobile: mobile !== undefined ? mobile : customer.mobile,
      email: email !== undefined ? email : customer.email,
      businessName: businessName !== undefined ? businessName : customer.businessName,
      gstNumber: gstNumber !== undefined ? (gstNumber || null) : customer.gstNumber,
      customerType: customerType !== undefined ? customerType : customer.customerType,
      address: address !== undefined ? address : customer.address,
      status: status !== undefined ? status : customer.status,
      followUpDate: followUpDate !== undefined ? (followUpDate || null) : customer.followUpDate,
      notes: notes !== undefined ? (notes || null) : customer.notes,
    });

    return customer;
  }

  public static async addFollowUpNote(customerId: number, noteText: string, userId: number) {
    if (!noteText) {
      throw new AppError(400, 'BAD_REQUEST', 'Note content cannot be empty.');
    }

    const customer = await Customer.findByPk(customerId);
    if (!customer) {
      throw new AppError(404, 'CUSTOMER_NOT_FOUND', 'Customer not found.');
    }

    const note = await FollowUpNote.create({
      customerId,
      note: noteText,
      createdBy: userId,
    });

    // Fetch note with creator details populated
    const noteWithCreator = await FollowUpNote.findByPk(note.id, {
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'username', 'role'],
        },
      ],
    });

    return noteWithCreator;
  }
}
