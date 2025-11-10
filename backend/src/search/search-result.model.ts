import { ObjectType, Field, Float } from '@nestjs/graphql';
import { Product } from '../products/product.model';

@ObjectType()
export class SearchResult {
  @Field(() => Product)
  product: Product;

  @Field(() => Float)
  similarity: number;
}
