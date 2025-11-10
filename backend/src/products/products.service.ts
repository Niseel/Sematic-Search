import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './products.entity';

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private productsRepository: Repository<Product>,
  ) {}

  async findAll(limit?: number): Promise<Product[]> {
    const queryBuilder = this.productsRepository.createQueryBuilder('product');
    
    if (limit) {
      queryBuilder.limit(limit);
    }
    
    return queryBuilder.getMany();
  }

  async findById(id: string): Promise<Product | null> {
    return this.productsRepository.findOne({ where: { id } });
  }

  async findByCategory(category: string, limit?: number): Promise<Product[]> {
    const queryBuilder = this.productsRepository
      .createQueryBuilder('product')
      .where('product.category = :category', { category });
    
    if (limit) {
      queryBuilder.limit(limit);
    }
    
    return queryBuilder.getMany();
  }

  async create(productData: Partial<Product>): Promise<Product> {
    const product = this.productsRepository.create(productData);
    return this.productsRepository.save(product);
  }
}

