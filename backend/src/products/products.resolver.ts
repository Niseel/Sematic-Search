import { Resolver, Query, Args, Int } from '@nestjs/graphql';
import { ProductsService } from './products.service';
import { Product } from './product.model';

@Resolver(() => Product)
export class ProductsResolver {
  constructor(private productsService: ProductsService) {}

  @Query(() => [Product], { name: 'products' })
  async getProducts(
    @Args('category', { type: () => String, nullable: true }) category?: string,
    @Args('limit', { type: () => Int, nullable: true }) limit?: number,
  ): Promise<Product[]> {
    if (category) {
      return this.productsService.findByCategory(category, limit);
    }
    return this.productsService.findAll(limit);
  }

  @Query(() => Product, { name: 'product', nullable: true })
  async getProduct(@Args('id') id: string): Promise<Product | null> {
    return this.productsService.findById(id);
  }
}

