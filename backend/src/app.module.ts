import { Module } from "@nestjs/common";
import { GraphQLModule } from "@nestjs/graphql";
import { ApolloDriver, ApolloDriverConfig } from "@nestjs/apollo";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigModule } from "./config/config.module";
import { ProductsModule } from "./products/products.module";
import { SearchModule } from "./search/search.module";
import { DatabaseModule } from "./database/database.module";

@Module({
  imports: [
    ConfigModule, // Load environment variables first
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      playground:
        process.env.GRAPHQL_PLAYGROUND === "true" ||
        process.env.NODE_ENV !== "production",
      introspection: true,
    }),
    TypeOrmModule.forRoot({
      type: "postgres",
      url:
        process.env.DATABASE_URL ||
        "postgresql://postgres:postgres@localhost:5432/semantic_search",
      autoLoadEntities: true,
      synchronize: process.env.NODE_ENV === "development", // Only in development
      logging: process.env.NODE_ENV === "development",
    }),
    DatabaseModule,
    ProductsModule,
    SearchModule,
  ],
})
export class AppModule {}
