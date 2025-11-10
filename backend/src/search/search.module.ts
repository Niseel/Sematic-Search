import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SearchService } from './search.service';
import { SearchResolver } from './search.resolver';
import { EmbeddingsService } from './embeddings.service';
import { Product as ProductEntity } from '../products/products.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ProductEntity])],
  providers: [SearchService, SearchResolver, EmbeddingsService],
  exports: [SearchService, EmbeddingsService],
})
export class SearchModule {}


